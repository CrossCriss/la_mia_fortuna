import { createProduct } from "@/lib/admin/create-product";
import { uploadProductImage } from "@/lib/admin/product-image-storage";
import { productFormSchema } from "@/lib/admin/product-schema";
import { getSiteUrl } from "@/lib/site-config";
import { downloadTelegramFile } from "@/lib/telegram/bot-api";
import { say, stepView } from "./messages";
import { emptyState, type Catalog, type DialogState, type Reply } from "./state";
import { withDialog } from "./store";

// Публікація товару: фото в сховище, товар у БД. Product.id = draftId,
// тому повторна спроба не створює другий товар.

function isJpeg(bytes: Uint8Array): boolean {
  return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

async function create(draft: DialogState, catalog: Catalog): Promise<string | null> {
  const { draftId, name } = draft;
  if (!draftId || !name || !draft.photos.length) return null;
  try {
    const urls = await Promise.all(
      draft.photos.map(async (photo, index) => {
        const bytes = await downloadTelegramFile(photo.fileId);
        if (!bytes || !isJpeg(bytes)) return null;
        const uploaded = await uploadProductImage({
          body: bytes,
          contentType: "image/jpeg",
          // Шлях будує лише сервер.
          path: `tg-${draftId}-${index + 1}.jpg`,
          upsert: true,
        });
        return uploaded.ok ? uploaded.url : null;
      })
    );
    if (urls.some((url) => url === null)) return null;

    const values = productFormSchema.safeParse({
      name,
      categoryId: draft.categoryId,
      price: draft.price,
      discountPrice: null,
      description: draft.description || undefined,
      isNew: false,
      isPromo: false,
      isPublished: true,
      isFeatured: false,
      showOnHomepage: false,
      images: urls.map((url) => ({ url, alt: name })),
      variants: draft.colorIds.flatMap((colorId) =>
        catalog.sizes.map((size) => ({
          colorId,
          sizeId: size.id,
          stock: draft.sizesByColor[colorId]?.includes(size.id) ? 1 : 0,
        }))
      ),
    });
    if (!values.success) return null;

    const created = await createProduct(values.data, { id: draftId });
    return created.ok ? created.product.slug : null;
  } catch (error) {
    const kind = error instanceof Error ? error.name : "UnknownError";
    console.error(`Telegram: не вдалося опублікувати товар: ${kind}`);
    return null;
  }
}

export async function publishDraft(
  chatId: string,
  userId: string,
  draft: DialogState,
  catalog: Catalog
): Promise<Reply[]> {
  const slug = await create(draft, catalog);

  const change = await withDialog<Reply[]>(chatId, userId, null, (state) => {
    const same = state.draftId === draft.draftId;
    if (slug) {
      return {
        state: same ? emptyState(state) : state,
        result: [
          say(`Готово! Товар на сайті\n${getSiteUrl()}/product/${slug}`, {
            inline_keyboard: [[{ text: "Додати ще товар", callback_data: "p::add:" }]],
          }),
        ],
      };
    }
    // Чернетку вже замінила інша спроба: її не чіпаємо.
    if (!same || state.publishStartedAt !== draft.publishStartedAt) return { state, result: [] };
    const review: DialogState = { ...state, step: "review", publishStartedAt: undefined };
    return {
      state: review,
      result: [
        say("Не вдалося опублікувати. Натисніть «Опублікувати» ще раз"),
        ...stepView(review, catalog),
      ],
    };
  });
  return change.duplicate ? [] : change.result;
}

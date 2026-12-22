import { z } from "zod";
import { askCancel, askContinue, say, stepView, subcategoryKeyboard } from "./messages";
import type { InlineKeyboard } from "@/lib/telegram/types";

// Чиста логіка діалогу додавання товару: без БД і без мережі.

export const MAX_PHOTOS = 6;
export const MAX_BUTTONS = 90;
export const PUBLISH_TIMEOUT_MS = 90_000;
const MAX_PRICE = 100_000;
const MAX_DESCRIPTION = 2000;
const MAX_ALBUM_IDS = 10;

const STEPS = [
  "idle",
  "photos",
  "name",
  "category",
  "price",
  "colors",
  "sizes",
  "description",
  "review",
  "publishing",
] as const;

export const dialogStateSchema = z.object({
  step: z.enum(STEPS),
  draftId: z.string().regex(/^[a-z0-9]{32}$/).optional(),
  photos: z.array(z.object({ fileId: z.string(), messageId: z.number().int() })),
  albumIds: z.array(z.string()),
  extraWarned: z.boolean().optional(),
  name: z.string().optional(),
  categoryId: z.string().optional(),
  price: z.number().optional(),
  colorIds: z.array(z.string()),
  sizesByColor: z.record(z.string(), z.array(z.string())),
  colorIndex: z.number().int().min(0),
  description: z.string().optional(),
  publishStartedAt: z.number().optional(),
  recentUpdateIds: z.array(z.number()),
});

export type DialogState = z.infer<typeof dialogStateSchema>;

export interface Catalog {
  categories: { id: string; name: string; parentId: string | null }[];
  colors: { id: string; name: string }[];
  sizes: { id: string; value: string }[];
}

export type DialogEvent = { at: number } & (
  | { type: "start" }
  | { type: "photo"; fileId: string; messageId: number; albumId?: string }
  | { type: "document" }
  | { type: "text"; text: string }
  | { type: "button"; draft: string; action: string; id: string; messageId: number }
  | { type: "other" }
);

export type ReplyMarkup =
  | InlineKeyboard
  | { keyboard: { text: string }[][]; resize_keyboard: boolean; is_persistent: boolean };

export type Reply =
  | { type: "send"; text: string; markup?: ReplyMarkup }
  | { type: "editKeyboard"; messageId: number; markup: InlineKeyboard }
  | { type: "preview"; fileIds: string[] }
  | { type: "publish" };

export interface Outcome {
  state: DialogState;
  replies: Reply[];
}

export function emptyState(keep: Partial<DialogState> = {}): DialogState {
  return {
    step: "idle",
    photos: [],
    albumIds: keep.albumIds ?? [],
    colorIds: [],
    sizesByColor: {},
    colorIndex: 0,
    recentUpdateIds: keep.recentUpdateIds ?? [],
  };
}

// Прочитане з БД: биті дані дорівнюють порожньому стану.
export function parseState(data: unknown): DialogState {
  const parsed = dialogStateSchema.safeParse(data);
  if (!parsed.success) return emptyState();
  if (parsed.data.step !== "idle" && !parsed.data.draftId) return emptyState();
  return parsed.data;
}

// Без дефісів: ID_RE у product-card-data приймає лише [a-z0-9]{10,40}.
function newDraft(state: DialogState): DialogState {
  return { ...emptyState(state), step: "photos", draftId: crypto.randomUUID().replace(/-/g, "") };
}

// Мітка кроку в callback_data: кнопки іншого кроку вважаються застарілими.
export function stepTag(state: DialogState): string {
  return state.step === "sizes" ? `sizes${state.colorIndex}` : state.step;
}

export function parsePrice(text: string): number | null {
  const cleaned = text
    .toLowerCase()
    .replace(/грн\.?|₴/g, "")
    .replace(/\s/g, "")
    .replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const price = Number(cleaned);
  return price > 0 && price <= MAX_PRICE ? price : null;
}

export function sortedColors(catalog: Catalog): Catalog["colors"] {
  return [...catalog.colors].sort((a, b) => a.name.localeCompare(b.name, "uk")).slice(0, MAX_BUTTONS);
}

function toggle(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function reduce(current: DialogState, event: DialogEvent, catalog: Catalog): Outcome {
  let state = current;
  if (state.step === "publishing") {
    // Процес міг обірватися: після паузи дозволяємо нову спробу з тим самим draftId.
    if (event.at - (state.publishStartedAt ?? 0) <= PUBLISH_TIMEOUT_MS) {
      return { state, replies: [say("Публікую, зачекайте хвилинку")] };
    }
    state = { ...state, step: "review", publishStartedAt: undefined };
  }

  const show = (next: DialogState, ...before: Reply[]): Outcome => ({
    state: next,
    replies: [...before, ...stepView(next, catalog)],
  });
  const wrong = (text: string) => show(state, say(text));

  switch (event.type) {
    case "start":
      return state.step === "idle"
        ? show(newDraft(state))
        : { state, replies: [askContinue(state)] };

    case "photo":
      return addPhoto(state, event, catalog);

    case "document":
      return { state, replies: [say("Надішліть, будь ласка, як фото, а не як файл")] };

    case "text": {
      const text = event.text.trim();
      if (state.step === "idle") return show(state);
      if (text.startsWith("/")) return wrong("Команди тут не потрібні.");
      if (state.step === "name") {
        if (text.length < 2 || text.length > 120) {
          return wrong("Назва має бути від 2 до 120 символів. Наприклад: Туфлі Аврора");
        }
        return show({ ...state, name: text, step: "category" });
      }
      if (state.step === "price") {
        const price = parsePrice(text);
        if (price === null) {
          return wrong("Напишіть ціну числом, більше 0 і не більше 100000. Наприклад: 1500");
        }
        return show({ ...state, price, step: "colors" });
      }
      if (state.step === "description") {
        if (text === "Пропустити") return preview({ ...state, description: "", step: "review" }, catalog);
        if (text.length > MAX_DESCRIPTION) {
          return wrong("Опис задовгий: можна до 2000 символів. Напишіть коротше.");
        }
        return preview({ ...state, description: text, step: "review" }, catalog);
      }
      if (state.step === "photos") return wrong("Зараз потрібне фото. Надішліть фото товару.");
      return wrong("Скористайтеся кнопками під повідомленням.");
    }

    case "button":
      return pressButton(state, event, catalog);

    default:
      return state.step === "idle" ? show(state) : wrong("Таке повідомлення я не розумію.");
  }
}

function preview(state: DialogState, catalog: Catalog, ...before: Reply[]): Outcome {
  return {
    state,
    replies: [
      ...before,
      { type: "preview", fileIds: state.photos.map((photo) => photo.fileId) },
      ...stepView(state, catalog),
    ],
  };
}

// Поки чернетка відкрита, категорію, колір чи розмір могли прибрати в адмінці.
// Повертає null, якщо все на місці; інакше чернетку без зайвого і крок, де це виправити.
function reconcile(state: DialogState, catalog: Catalog): { state: DialogState; text: string } | null {
  const categoryGone = !catalog.categories.some((item) => item.id === state.categoryId);
  const colorIds = state.colorIds.filter((id) => catalog.colors.some((color) => color.id === id));
  const colorsGone = colorIds.length < state.colorIds.length;
  let sizesGone = false;
  const sizesByColor = Object.fromEntries(
    colorIds.map((colorId) => {
      const selected = state.sizesByColor[colorId] ?? [];
      const kept = selected.filter((id) => catalog.sizes.some((size) => size.id === id));
      if (kept.length < selected.length) sizesGone = true;
      return [colorId, kept];
    })
  );
  const emptyColor = colorIds.findIndex((colorId) => !sizesByColor[colorId].length);
  if (!categoryGone && !colorsGone && !sizesGone && colorIds.length && emptyColor < 0) return null;

  const gone = [
    ...(categoryGone ? ["обраної категорії"] : []),
    ...(colorsGone ? ["одного з обраних кольорів"] : []),
    ...(sizesGone ? ["одного з обраних розмірів"] : []),
  ];
  let step: DialogState["step"] = "sizes";
  let todo = "Перевірте розміри";
  if (categoryGone) {
    step = "category";
    todo = "Оберіть категорію ще раз";
  } else if (colorsGone || !colorIds.length) {
    step = "colors";
    todo = "Перевірте кольори";
  }
  const reason = gone.length ? `На сайті вже немає ${gone.join(" та ")}. ` : "";
  return {
    state: {
      ...state,
      step,
      categoryId: categoryGone ? undefined : state.categoryId,
      colorIds,
      sizesByColor,
      colorIndex: Math.max(emptyColor, 0),
    },
    text: `${reason}${todo} і натискайте «Далі», поки не побачите кнопку «Опублікувати».`,
  };
}

function addPhoto(
  current: DialogState,
  event: Extract<DialogEvent, { type: "photo" }>,
  catalog: Catalog
): Outcome {
  const { albumId, fileId, messageId } = event;
  const knownAlbum = albumId !== undefined && current.albumIds.includes(albumId);
  // Запізніле фото вже скасованого чи опублікованого альбому не починає новий товар.
  if (current.step === "idle" && knownAlbum) return { state: current, replies: [] };

  let state = current.step === "idle" ? newDraft(current) : current;
  if (state.step !== "photos" && albumId === undefined) {
    return {
      state,
      replies: [say("Зараз фото не потрібне."), ...stepView(state, catalog)],
    };
  }
  if (state.photos.some((photo) => photo.messageId === messageId)) return { state, replies: [] };

  const all = [...state.photos, { fileId, messageId }].sort((a, b) => a.messageId - b.messageId);
  const replies: Reply[] = [];
  const tooMany = all.length > MAX_PHOTOS;
  state = {
    ...state,
    photos: all.slice(0, MAX_PHOTOS),
    albumIds:
      albumId && !knownAlbum ? [...state.albumIds, albumId].slice(-MAX_ALBUM_IDS) : state.albumIds,
  };

  // Новий альбом на іншому кроці: фото додаємо, відповідаємо один раз на весь альбом.
  if (state.step !== "photos" && !knownAlbum) {
    if (current.photos.length < MAX_PHOTOS) {
      replies.push(say("Додаю ці фото до товару."));
    } else {
      state = { ...state, extraWarned: true };
      replies.push(say(`Можна не більше ${MAX_PHOTOS} фото, зайві я не додав.`));
    }
    replies.push(...stepView(state, catalog));
  }

  const markup = stepView({ ...state, step: "photos" }, catalog)[0];
  const buttons = markup.type === "send" ? markup.markup : undefined;
  if (state.step === "photos" && !knownAlbum) {
    if (albumId) {
      replies.push(say("Отримую фото. Коли всі завантажаться, натисніть «Далі»", buttons));
    } else if (!tooMany) {
      replies.push(say(`Додано фото: ${state.photos.length} з ${MAX_PHOTOS}`, buttons));
    }
  }
  if (tooMany && !state.extraWarned) {
    state = { ...state, extraWarned: true };
    replies.push(say(`Можна не більше ${MAX_PHOTOS} фото, зайві я не додав.`));
  }
  return { state, replies };
}

function pressButton(
  state: DialogState,
  event: Extract<DialogEvent, { type: "button" }>,
  catalog: Catalog
): Outcome {
  const { action, id, messageId } = event;
  const show = (next: DialogState, ...before: Reply[]): Outcome => ({
    state: next,
    replies: [...before, ...stepView(next, catalog)],
  });
  const stale = () => show(state, say("Ця кнопка вже не діє"));
  const hint = (text: string) => show(state, say(text));

  // "Додати ще товар" лишається під повідомленням і після очищення чернетки.
  if (action === "add") {
    return state.step === "idle" ? show(newDraft(state)) : { state, replies: [askContinue(state)] };
  }
  if (state.step === "idle" || !state.draftId?.startsWith(event.draft)) return stale();

  switch (action) {
    case "cont":
      return state.step === "review" ? preview(state, catalog) : show(state);
    case "new":
      return show(newDraft(state));
    case "cancel":
      return { state, replies: [askCancel(state)] };
    case "yes":
      return { state: emptyState(state), replies: [say("Скасовано. Товар не створено.")] };
    case "no":
      return state.step === "review" ? preview(state, catalog) : show(state);
  }

  const tag = stepTag(state);
  const editKeyboard = (next: DialogState): Outcome => {
    const view = stepView(next, catalog)[0];
    return view.type === "send" && view.markup && "inline_keyboard" in view.markup
      ? { state: next, replies: [{ type: "editKeyboard", messageId, markup: view.markup }] }
      : { state: next, replies: [] };
  };

  if (action === "next" && id === tag) {
    switch (state.step) {
      case "photos":
        return state.photos.length
          ? show({ ...state, step: "name" })
          : hint("Спершу надішліть хоча б одне фото.");
      case "name":
        return state.name ? show({ ...state, step: "category" }) : hint("Спершу напишіть назву.");
      case "category":
        return state.categoryId ? show({ ...state, step: "price" }) : hint("Оберіть категорію.");
      case "price":
        return state.price ? show({ ...state, step: "colors" }) : hint("Спершу напишіть ціну.");
      case "colors": {
        const colorIds = sortedColors(catalog)
          .map((color) => color.id)
          .filter((colorId) => state.colorIds.includes(colorId));
        return colorIds.length
          ? show({ ...state, colorIds, colorIndex: 0, step: "sizes" })
          : hint("Оберіть хоча б один колір.");
      }
      case "sizes": {
        if (!state.sizesByColor[state.colorIds[state.colorIndex]]?.length) {
          return hint("Оберіть хоча б один розмір.");
        }
        return state.colorIndex + 1 < state.colorIds.length
          ? show({ ...state, colorIndex: state.colorIndex + 1 })
          : show({ ...state, step: "description" });
      }
      case "description":
        return preview({ ...state, step: "review" }, catalog);
      default:
        return stale();
    }
  }

  if (action === "back" && id === tag) {
    switch (state.step) {
      case "name":
        return show({ ...state, step: "photos" });
      case "category":
        return show({ ...state, step: "name" });
      case "price":
        return show({ ...state, step: "category" });
      case "colors":
        return show({ ...state, step: "price" });
      case "sizes":
        return state.colorIndex > 0
          ? show({ ...state, colorIndex: state.colorIndex - 1 })
          : show({ ...state, step: "colors" });
      case "description":
        return show({ ...state, step: "sizes", colorIndex: Math.max(state.colorIds.length - 1, 0) });
      case "review":
        return show({ ...state, step: "description" });
      default:
        return stale();
    }
  }

  if (state.step === "category") {
    if (action === "top") return editKeyboard({ ...state });
    const category = catalog.categories.find((item) => item.id === id);
    if (action === "cat" && category) {
      const children = catalog.categories.filter((item) => item.parentId === category.id);
      if (!children.length) return show({ ...state, categoryId: category.id, step: "price" });
      return {
        state,
        replies: [
          { type: "editKeyboard", messageId, markup: subcategoryKeyboard(state, children) },
        ],
      };
    }
  }
  if (state.step === "colors" && action === "col" && catalog.colors.some((c) => c.id === id)) {
    return editKeyboard({ ...state, colorIds: toggle(state.colorIds, id) });
  }
  if (action === `s${state.colorIndex}` && state.step === "sizes") {
    const colorId = state.colorIds[state.colorIndex];
    if (catalog.sizes.some((size) => size.id === id)) {
      const sizes = toggle(state.sizesByColor[colorId] ?? [], id);
      return editKeyboard({ ...state, sizesByColor: { ...state.sizesByColor, [colorId]: sizes } });
    }
  }
  if (action === "skip" && id === tag && state.step === "description") {
    return preview({ ...state, description: "", step: "review" }, catalog);
  }
  if (action === "pub" && state.step === "review") {
    const fix = reconcile(state, catalog);
    if (fix) return show(fix.state, say(fix.text));
    return {
      state: { ...state, step: "publishing", publishStartedAt: event.at },
      replies: [say("Публікую, зачекайте хвилинку"), { type: "publish" }],
    };
  }
  return stale();
}

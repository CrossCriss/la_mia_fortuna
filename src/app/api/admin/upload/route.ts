import { NextResponse } from "next/server";
import {
  isProductImageStorageConfigured,
  uploadProductImage,
} from "@/lib/admin/product-image-storage";

export const dynamic = "force-dynamic";

const ERRORS = {
  not_configured: "Завантаження фото не налаштовано: відсутні SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY",
  unsupported_type: "Підтримуються фото у форматі JPG, PNG або WebP",
  too_large: "Файл більший за 5 МБ",
};

// POST /api/admin/upload - завантажує фото товару в Supabase Storage,
// повертає публічний URL, який далі зберігається в ProductImage.url.
export async function POST(request: Request) {
  // Перевіряємо до читання тіла запиту: без ключів відповідь завжди 500.
  if (!isProductImageStorageConfigured()) {
    return NextResponse.json({ error: ERRORS.not_configured }, { status: 500 });
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Файл не знайдено" }, { status: 400 });
  }

  const result = await uploadProductImage({ body: file, contentType: file.type });

  if (!result.ok) {
    if (result.reason === "storage") {
      return NextResponse.json({ error: result.message }, { status: 500 });
    }
    const status = result.reason === "not_configured" ? 500 : 400;
    return NextResponse.json({ error: ERRORS[result.reason] }, { status });
  }

  return NextResponse.json({ url: result.url });
}

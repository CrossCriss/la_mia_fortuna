import { createClient } from "@supabase/supabase-js";

// Спільне завантаження фото товару в Supabase Storage для адмінки і бота.

const BUCKET = "product-images";
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 МБ

// Дозволені формати і відповідні розширення. Розширення беремо з MIME-типу,
// а не з імені файлу (ім'я може бути будь-яким).
const EXTENSION_BY_MIME = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

export type UploadProductImageResult =
  | { ok: true; url: string }
  | {
      ok: false;
      reason: "not_configured" | "unsupported_type" | "too_large" | "storage";
      message?: string;
    };

function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

export function isProductImageStorageConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export async function uploadProductImage({
  body,
  contentType,
  path,
  upsert = false,
}: {
  body: Blob | ArrayBuffer | Uint8Array;
  contentType: string;
  path?: string;
  upsert?: boolean;
}): Promise<UploadProductImageResult> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return { ok: false, reason: "not_configured" };

  const extension = EXTENSION_BY_MIME.get(contentType);
  if (!extension) return { ok: false, reason: "unsupported_type" };

  const size = body instanceof Blob ? body.size : body.byteLength;
  if (size > MAX_FILE_SIZE) return { ok: false, reason: "too_large" };

  const objectPath = path ?? `${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage.from(BUCKET).upload(objectPath, body, {
    contentType,
    upsert,
  });

  if (error) return { ok: false, reason: "storage", message: error.message };

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(objectPath);
  return { ok: true, url: data.publicUrl };
}

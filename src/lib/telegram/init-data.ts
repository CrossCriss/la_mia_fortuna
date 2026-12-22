// Перевірка initData від Telegram Mini App (лише Node, не Edge).
import { createHmac, timingSafeEqual } from "node:crypto";

const MAX_INIT_DATA_LENGTH = 4096;
const MAX_AGE_SECONDS = 10 * 60;
const MAX_FUTURE_SECONDS = 60;

export function verifyInitData(
  initData: string,
  botToken: string,
  now: number = Date.now()
): { userId: string } | null {
  if (!botToken || !initData || initData.length > MAX_INIT_DATA_LENGTH) return null;

  const fields = new Map<string, string>();
  for (const [key, value] of new URLSearchParams(initData)) {
    if (fields.has(key)) return null;
    fields.set(key, value);
  }

  const hash = fields.get("hash");
  if (!hash || !/^[0-9a-f]{64}$/i.test(hash)) return null;
  fields.delete("hash");

  const checkString = [...fields.keys()]
    .sort()
    .map((key) => `${key}=${fields.get(key)}`)
    .join("\n");
  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const expected = createHmac("sha256", secret).update(checkString).digest();
  if (!timingSafeEqual(expected, Buffer.from(hash, "hex"))) return null;

  const authDate = fields.get("auth_date");
  if (!authDate || !/^\d+$/.test(authDate)) return null;
  const age = now / 1000 - Number(authDate);
  if (age > MAX_AGE_SECONDS || age < -MAX_FUTURE_SECONDS) return null;

  try {
    const user = JSON.parse(fields.get("user") ?? "");
    const id: unknown = user?.id;
    if (typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0) return null;
    return { userId: String(id) };
  } catch {
    return null;
  }
}

// TELEGRAM_ADMIN_IDS: id через кому. Порожній список означає, що вхід вимкнено.
export function parseAdminIds(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter((part) => /^\d+$/.test(part));
}

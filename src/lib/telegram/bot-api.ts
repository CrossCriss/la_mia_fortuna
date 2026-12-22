// Клієнт Telegram Bot API. Функції ніколи не кидають виняток.
// Токен і URL з токеном не потрапляють ні в логи, ні в тексти помилок.

const API_URL = "https://api.telegram.org";
const DEFAULT_TIMEOUT_MS = 5000;
const DOWNLOAD_TIMEOUT_MS = 15000;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

export type TelegramResult<T> =
  | { ok: true; result: T }
  | { ok: false; status?: number; description?: string };

function hideToken(text: string, token: string): string {
  return token ? text.split(token).join("***") : text;
}

function errorText(error: unknown, token: string): string {
  return hideToken(error instanceof Error ? error.message : "невідома помилка", token);
}

export async function callTelegram<T>(
  method: string,
  params: Record<string, unknown> = {},
  { timeoutMs = DEFAULT_TIMEOUT_MS }: { timeoutMs?: number } = {}
): Promise<TelegramResult<T>> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return { ok: false, description: "Не задано TELEGRAM_BOT_TOKEN" };

  try {
    const response = await fetch(`${API_URL}/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const body = await response.json().catch(() => null);

    if (response.ok && body?.ok === true) return { ok: true, result: body.result as T };

    const description =
      typeof body?.description === "string" ? hideToken(body.description, token) : undefined;
    console.error(`Telegram: ${method}, статус ${response.status}: ${description ?? "без опису"}`);
    return { ok: false, status: response.status, description };
  } catch (error) {
    const description = errorText(error, token);
    console.error(`Telegram: ${method}: ${description}`);
    return { ok: false, description };
  }
}

export async function downloadTelegramFile(fileId: string): Promise<Uint8Array | null> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;

  const file = await callTelegram<{ file_path?: string; file_size?: number }>("getFile", {
    file_id: fileId,
  });
  if (!file.ok || !file.result?.file_path) return null;
  if ((file.result.file_size ?? 0) > MAX_FILE_BYTES) return null;

  try {
    const response = await fetch(`${API_URL}/file/bot${token}/${file.result.file_path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error(`Telegram: не вдалося завантажити файл, статус ${response.status}`);
      return null;
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    return bytes.byteLength > MAX_FILE_BYTES ? null : bytes;
  } catch (error) {
    console.error(`Telegram: помилка завантаження файлу: ${errorText(error, token)}`);
    return null;
  }
}

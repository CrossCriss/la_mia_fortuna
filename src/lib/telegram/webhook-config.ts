// Секрет і адреса webhook (лише Node, не Edge).
import { createHmac, timingSafeEqual } from "node:crypto";
import { getSiteUrl } from "@/lib/site-config";
import { callTelegram } from "@/lib/telegram/bot-api";

export function getWebhookSecret(token: string): string {
  return createHmac("sha256", token).update("lmf-telegram-webhook-v1").digest("hex");
}

export function isValidWebhookSecret(header: string | null | undefined, token: string): boolean {
  if (!header || !token) return false;
  const received = Buffer.from(header);
  const expected = Buffer.from(getWebhookSecret(token));
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export function getWebhookUrl(): string {
  return `${getSiteUrl()}/api/telegram/webhook`;
}

export async function isWebhookEnabled({ timeoutMs }: { timeoutMs?: number } = {}): Promise<boolean> {
  const info = await callTelegram<{ url?: string }>("getWebhookInfo", {}, { timeoutMs });
  return info.ok && info.result?.url === getWebhookUrl();
}

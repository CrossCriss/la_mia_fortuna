import type { TelegramUpdate } from "@/lib/telegram/types";

// Заглушка: діалог додавання товару (TG-06).
// Повертає true, якщо апдейт оброблено.
export async function handleProductUpdate(update: TelegramUpdate): Promise<boolean> {
  return false;
}

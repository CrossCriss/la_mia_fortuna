import type { Metadata } from "next";
import { TelegramAuth } from "@/components/admin/TelegramAuth";

// Сторінка навмисно поза (public): тут не має бути GA4 і Meta Pixel.
export const metadata: Metadata = {
  title: "Вхід через Telegram",
  robots: { index: false, follow: false },
};

export default function TelegramEntryPage() {
  return <TelegramAuth />;
}

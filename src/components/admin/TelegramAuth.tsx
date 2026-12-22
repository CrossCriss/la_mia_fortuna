"use client";

import { useRef, useState } from "react";
import Script from "next/script";

type TelegramWebApp = { initData: string; ready: () => void; expand: () => void };

const RETRY_HINT = "Закрийте це вікно й відкрийте його знову.";

export function TelegramAuth() {
  const [error, setError] = useState<string | null>(null);
  const sent = useRef(false);

  async function signIn() {
    if (sent.current) return;
    sent.current = true;

    const webApp = (window as Window & { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
    webApp?.ready();
    webApp?.expand();

    if (!webApp?.initData) {
      setError("Відкрийте цю сторінку кнопкою в Telegram-боті");
      return;
    }

    try {
      const response = await fetch("/api/telegram/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData: webApp.initData }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setError(`${data?.error ?? "Не вдалося увійти"}. ${RETRY_HINT}`.replace("..", "."));
        return;
      }

      // Повний перехід: hash з даними Telegram не переноситься.
      window.location.replace("/admin");
    } catch {
      setError(`Немає зв'язку з сервером. ${RETRY_HINT}`);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-100 px-4">
      <Script
        src="https://telegram.org/js/telegram-web-app.js"
        onReady={() => void signIn()}
        onError={() => setError(`Не вдалося завантажити Telegram. ${RETRY_HINT}`)}
      />
      <div className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-6 text-center shadow-sm">
        {error ? (
          <>
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
            <a href="/admin/login" className="mt-4 inline-block text-sm text-neutral-900 underline">
              Увійти з паролем
            </a>
          </>
        ) : (
          <p role="status" className="text-sm text-neutral-700">
            Входимо...
          </p>
        )}
      </div>
    </div>
  );
}

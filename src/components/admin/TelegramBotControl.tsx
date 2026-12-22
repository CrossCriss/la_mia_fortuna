"use client";

import { useEffect, useState } from "react";

const URL = "/api/admin/telegram-bot";

interface BotState {
  configured: boolean;
  enabled: boolean;
  hasError: boolean;
}

async function requestState(method: "GET" | "POST" | "DELETE"): Promise<BotState> {
  const response = await fetch(URL, { method, cache: "no-store" }).catch(() => null);
  if (response?.status === 401) throw new Error("Увійдіть в адмінку ще раз");
  const data = await response?.json().catch(() => null);
  if (!response?.ok || !data) throw new Error(data?.error ?? "Немає зв'язку. Спробуйте ще раз");
  return data as BotState;
}

export function TelegramBotControl() {
  const [state, setState] = useState<BotState | null>(null);
  const [isBusy, setIsBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function run(method: "GET" | "POST" | "DELETE") {
    setIsBusy(true);
    setError(null);
    try {
      setState(await requestState(method));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Сталася помилка");
    } finally {
      setIsBusy(false);
    }
  }

  // Стан вантажиться з браузера, щоб Telegram не гальмував сторінку "Огляд".
  useEffect(() => {
    void run("GET");
  }, []);

  function handleClick() {
    if (!state?.enabled) return void run("POST");
    if (window.confirm("Вимкнути бота?")) void run("DELETE");
  }

  let status = isBusy ? "Завантаження..." : "Невідомо";
  if (state) status = !state.configured ? "Не налаштовано" : state.enabled ? "Увімкнено" : "Вимкнено";

  return (
    <section className="mt-6 rounded-lg border border-neutral-200 bg-white p-4">
      <h2 className="text-lg font-semibold">Бот у Telegram</h2>
      <p className="mt-1 text-sm text-neutral-500">{status}</p>
      {state?.enabled && state.hasError && (
        <p className="mt-1 text-sm text-amber-700">Нещодавно бот не отримав повідомлення. Спробуйте ще раз</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {state && (state.configured || state.enabled) && (
          <button
            type="button"
            onClick={handleClick}
            disabled={isBusy}
            className="rounded-md border border-neutral-300 px-4 py-2 text-sm hover:border-neutral-400 disabled:opacity-50"
          >
            {state.enabled ? "Вимкнути" : "Увімкнути"}
          </button>
        )}
        {error && <span className="text-sm text-red-600">{error}</span>}
      </div>
    </section>
  );
}

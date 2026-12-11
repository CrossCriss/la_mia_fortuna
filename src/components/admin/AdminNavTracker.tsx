"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const PREV_KEY = "admin:prevUrl";
const CUR_KEY = "admin:curUrl";

// Запам'ятовує попередню сторінку адмінки в sessionStorage, щоб кнопка "назад" на сторінці
// деталей могла повернути до списку з фільтрами. Нічого не рендерить.
export function AdminNavTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    const search = searchParams.toString();
    const curUrl = search ? `${pathname}?${search}` : pathname;
    try {
      const stored = window.sessionStorage.getItem(CUR_KEY);
      if (stored === curUrl) return;
      if (stored !== null) {
        window.sessionStorage.setItem(PREV_KEY, stored);
      }
      window.sessionStorage.setItem(CUR_KEY, curUrl);
    } catch {
      // sessionStorage недоступний (приватний режим тощо): просто пропускаємо.
    }
  }, [pathname, searchParams]);

  return null;
}

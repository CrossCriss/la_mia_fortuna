"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  finalColorConfirm,
  unusedColorConfirm,
  usedColorConfirm,
  type ColorUsage,
} from "@/lib/admin/color-delete-messages";

export function DeleteColorButton({ colorId }: { colorId: string }) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setIsDeleting(true);
    setError(null);
    const url = `/api/admin/colors/${colorId}`;

    try {
      const usageResponse = await fetch(url, { cache: "no-store" });
      const usageData = await usageResponse.json().catch(() => null);
      if (!usageResponse.ok || !usageData) {
        throw new Error(usageData?.error ?? "Не вдалося видалити");
      }
      const usage = usageData as ColorUsage;

      let deleteUrl = url;
      if (usage.variantCount === 0) {
        if (!window.confirm(unusedColorConfirm(usage.name))) return;
      } else {
        if (!window.confirm(usedColorConfirm(usage))) return;
        if (!window.confirm(finalColorConfirm(usage.name))) return;
        deleteUrl = `${url}?confirmVariants=${usage.variantCount}`;
      }

      const response = await fetch(deleteUrl, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? "Не вдалося видалити");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Сталася помилка");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={handleDelete}
        disabled={isDeleting}
        className="text-sm text-red-600 hover:underline disabled:opacity-50"
      >
        {isDeleting ? "…" : "Видалити"}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </span>
  );
}

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { parseState, type DialogState } from "./state";

// Стан діалогу: кожна зміна в короткій транзакції з блокуванням рядка.

const MAX_UPDATE_IDS = 50;

export type DialogChange<T> = { duplicate: true } | { duplicate: false; result: T };

// updateId = null: внутрішня зміна (підсумок публікації), без перевірки повтору.
export async function withDialog<T>(
  chatId: string,
  userId: string,
  updateId: number | null,
  fn: (state: DialogState) => { state: DialogState; result: T }
): Promise<DialogChange<T>> {
  // Усередині лише tx: на проді connection_limit=1.
  return prisma.$transaction(
    async (tx): Promise<DialogChange<T>> => {
      await tx.telegramDialog.createMany({ data: [{ chatId, userId }], skipDuplicates: true });
      const rows = await tx.$queryRaw<{ data: unknown }[]>`
        SELECT "data" FROM "TelegramDialog"
        WHERE "chatId" = ${chatId} AND "userId" = ${userId}
        FOR UPDATE`;
      const current = parseState(rows[0]?.data);
      if (updateId !== null && current.recentUpdateIds.includes(updateId)) {
        return { duplicate: true };
      }

      const { state, result } = fn(current);
      const recentUpdateIds =
        updateId === null
          ? current.recentUpdateIds
          : [...current.recentUpdateIds, updateId].slice(-MAX_UPDATE_IDS);
      await tx.telegramDialog.update({
        where: { chatId_userId: { chatId, userId } },
        data: { data: { ...state, recentUpdateIds } as Prisma.InputJsonObject },
      });
      return { duplicate: false, result };
    },
    { maxWait: 10000, timeout: 10000 }
  );
}

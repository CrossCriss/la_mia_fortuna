import type { InlineKeyboard } from "@/lib/telegram/types";

// callback_data: o:<дія>:<orderId> (Telegram дозволяє до 64 байт).
export const ORDER_ACTIONS = {
  confirm: "c",
  ship: "s",
  deliver: "d",
  cancel: "x",
  cancelYes: "y",
  cancelNo: "n",
} as const;

export type OrderAction = (typeof ORDER_ACTIONS)[keyof typeof ORDER_ACTIONS];

function button(text: string, action: OrderAction, orderId: string) {
  return { text, callback_data: `o:${action}:${orderId}` };
}

export function buildOrderKeyboard(orderId: string, status: string): InlineKeyboard {
  const confirm = button("Підтвердити", ORDER_ACTIONS.confirm, orderId);
  const ship = button("Відправлено", ORDER_ACTIONS.ship, orderId);
  const deliver = button("Доставлено", ORDER_ACTIONS.deliver, orderId);
  const cancel = button("Скасувати", ORDER_ACTIONS.cancel, orderId);

  const rows: Record<string, InlineKeyboard["inline_keyboard"]> = {
    NEW: [[confirm, ship, cancel]],
    CONFIRMED: [[ship, cancel]],
    SHIPPED: [[deliver, cancel]],
  };
  return { inline_keyboard: rows[status] ?? [] };
}

export function buildCancelConfirmKeyboard(orderId: string): InlineKeyboard {
  return {
    inline_keyboard: [
      [button("Так, скасувати", ORDER_ACTIONS.cancelYes, orderId), button("Ні", ORDER_ACTIONS.cancelNo, orderId)],
    ],
  };
}

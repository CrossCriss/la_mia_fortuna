import { describe, expect, it } from "vitest";
import { buildCancelConfirmKeyboard, buildOrderKeyboard } from "./order-keyboard";

const id = "c".repeat(25);
const texts = (status: string) => buildOrderKeyboard(id, status).inline_keyboard.flat().map((b) => b.text);

describe("buildOrderKeyboard", () => {
  it("кнопки за статусом", () => {
    expect(texts("NEW")).toEqual(["Підтвердити", "Відправлено", "Скасувати"]);
    expect(texts("CONFIRMED")).toEqual(["Відправлено", "Скасувати"]);
    expect(texts("SHIPPED")).toEqual(["Доставлено", "Скасувати"]);
    expect(texts("DELIVERED")).toEqual([]);
    expect(texts("CANCELED")).toEqual([]);
  });

  it("callback_data у форматі o:<дія>:<id> і не довше 64 байт", () => {
    const buttons = [
      ...["NEW", "CONFIRMED", "SHIPPED"].flatMap((s) => buildOrderKeyboard(id, s).inline_keyboard.flat()),
      ...buildCancelConfirmKeyboard(id).inline_keyboard.flat(),
    ];
    for (const b of buttons) {
      expect(b.callback_data).toMatch(new RegExp(`^o:[a-z]:${id}$`));
      expect(Buffer.byteLength(b.callback_data!)).toBeLessThanOrEqual(64);
    }
  });
});

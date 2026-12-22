import { describe, expect, it } from "vitest";
import {
  finalColorConfirm,
  inProducts,
  unusedColorConfirm,
  usedColorConfirm,
} from "./color-delete-messages";

const products = (count: number, losesAllVariants = false) =>
  Array.from({ length: count }, (_, i) => ({
    id: `p${i}`,
    name: `Модель ${i + 1}`,
    losesAllVariants,
  }));

describe("тексти видалення кольору", () => {
  it.each([
    [1, "1 товарі"],
    [2, "2 товарах"],
    [5, "5 товарах"],
    [11, "11 товарах"],
    [21, "21 товарі"],
    [111, "111 товарах"],
  ])("відмінює %i", (count, expected) => {
    expect(inProducts(count)).toBe(expected);
  });

  it("перелічує не більше 10 товарів", () => {
    const text = usedColorConfirm({ name: "Чорний", variantCount: 12, products: products(12) });
    expect(text).toContain('Колір "Чорний" є у 12 товарах');
    expect(text).toContain("- Модель 10");
    expect(text).not.toContain("- Модель 11");
    expect(text).toContain("і ще 2");
    expect(text).not.toContain("єдиний колір");
  });

  it("окремо перелічує товари, де колір єдиний", () => {
    const [first] = products(1, true);
    const second = { id: "x", name: "Інша", losesAllVariants: false };
    const text = usedColorConfirm({ name: "Білий", variantCount: 3, products: [first, second] });
    const warning = text.slice(text.indexOf("Увага!"));
    expect(warning).toContain("- Модель 1");
    expect(warning).not.toContain("- Інша");
  });

  it("короткі підтвердження", () => {
    expect(unusedColorConfirm("Білий")).toBe('Видалити колір "Білий"?');
    expect(finalColorConfirm("Білий")).toBe(
      'Точно видалити колір "Білий" з усіх товарів? Повернути його не вийде.'
    );
  });
});

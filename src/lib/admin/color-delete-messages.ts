// Тексти підтверджень видалення кольору в адмінці.

export type ColorUsage = {
  name: string;
  variantCount: number;
  products: { id: string; name: string; losesAllVariants: boolean }[];
};

const LIST_LIMIT = 10;

// Місцевий відмінок: у 1 товарі, у 21 товарі, у 2, 5, 11 товарах.
export function inProducts(count: number): string {
  const isSingular = count % 10 === 1 && count % 100 !== 11;
  return `${count} ${isSingular ? "товарі" : "товарах"}`;
}

function productList(products: ColorUsage["products"]): string {
  const lines = products.slice(0, LIST_LIMIT).map((product) => `- ${product.name}`);
  const rest = products.length - LIST_LIMIT;
  if (rest > 0) lines.push(`і ще ${rest}`);
  return lines.join("\n");
}

export function unusedColorConfirm(name: string): string {
  return `Видалити колір "${name}"?`;
}

export function usedColorConfirm({ name, products }: ColorUsage): string {
  const parts = [
    `Колір "${name}" є у ${inProducts(products.length)}:\n${productList(products)}`,
    "Якщо видалити колір, він зникне і з цих товарів разом з його розмірами та залишками.",
  ];
  const losing = products.filter((product) => product.losesAllVariants);
  if (losing.length > 0) {
    parts.push(
      "Увага! У цих товарах це єдиний колір. Вони залишаться на сайті без розмірів, " +
        `і купити їх не можна буде, поки ви не додасте інший колір:\n${productList(losing)}`
    );
  }
  return parts.join("\n\n");
}

export function finalColorConfirm(name: string): string {
  return `Точно видалити колір "${name}" з усіх товарів? Повернути його не вийде.`;
}

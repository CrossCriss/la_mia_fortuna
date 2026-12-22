import { formatPrice } from "@/lib/format-price";
import type { InlineKeyboard, InlineKeyboardButton } from "@/lib/telegram/types";
import {
  MAX_BUTTONS,
  MAX_PHOTOS,
  sortedColors,
  stepTag,
  type Catalog,
  type DialogState,
  type Reply,
  type ReplyMarkup,
} from "./state";

// Тексти і клавіатури бота.

export const ADD_BUTTON = "Додати товар";
const MAX_MESSAGE = 4096;

export const MAIN_KEYBOARD: ReplyMarkup = {
  keyboard: [[{ text: ADD_BUTTON }]],
  resize_keyboard: true,
  is_persistent: true,
};

export function say(text: string, markup?: ReplyMarkup): Reply {
  return markup ? { type: "send", text, markup } : { type: "send", text };
}

function button(state: DialogState, text: string, action: string, id = ""): InlineKeyboardButton {
  return { text, callback_data: `p:${(state.draftId ?? "").slice(0, 8)}:${action}:${id}` };
}

function rows<T>(items: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size) result.push(items.slice(i, i + size));
  return result;
}

function keyboard(state: DialogState, top: InlineKeyboardButton[][], next: boolean): InlineKeyboard {
  const tag = stepTag(state);
  const nav = [];
  if (state.step !== "photos") nav.push(button(state, "Назад", "back", tag));
  if (next) nav.push(button(state, "Далі", "next", tag));
  return {
    inline_keyboard: [...top, ...(nav.length ? [nav] : []), [button(state, "Скасувати", "cancel")]],
  };
}

export function subcategoryKeyboard(
  state: DialogState,
  children: Catalog["categories"]
): InlineKeyboard {
  const items = children.slice(0, MAX_BUTTONS).map((c) => [button(state, c.name, "cat", c.id)]);
  return keyboard(state, [...items, [button(state, "До розділів", "top")]], Boolean(state.categoryId));
}

export function askContinue(state: DialogState): Reply {
  return say("У вас є незавершений товар. Продовжити його?", {
    inline_keyboard: [
      [button(state, "Продовжити", "cont")],
      [button(state, "Почати спочатку", "new")],
    ],
  });
}

export function askCancel(state: DialogState): Reply {
  return say("Скасувати додавання товару?", {
    inline_keyboard: [
      [button(state, "Так, скасувати", "yes")],
      [button(state, "Ні, продовжити", "no")],
    ],
  });
}

function categoryName(categoryId: string | undefined, catalog: Catalog): string {
  const category = catalog.categories.find((c) => c.id === categoryId);
  if (!category) return "не обрано";
  const parent = catalog.categories.find((c) => c.id === category.parentId);
  return parent ? `${parent.name}, ${category.name}` : category.name;
}

function reviewText(state: DialogState, catalog: Catalog): string {
  const colors = state.colorIds.map((colorId) => {
    const name = catalog.colors.find((c) => c.id === colorId)?.name ?? "";
    const sizes = catalog.sizes
      .filter((size) => state.sizesByColor[colorId]?.includes(size.id))
      .map((size) => size.value);
    return `${name}: ${sizes.join(", ")}`;
  });
  const head = [
    "Перевірте товар.",
    "",
    `Назва: ${state.name ?? ""}`,
    `Категорія: ${categoryName(state.categoryId, catalog)}`,
    `Ціна: ${formatPrice(state.price ?? 0)}`,
    "Кольори та розміри:",
    ...colors,
    "Опис: ",
  ].join("\n");
  const description = state.description || "без опису";
  const room = Math.max(MAX_MESSAGE - head.length, 0);
  const shown =
    description.length > room ? `${description.slice(0, Math.max(room - 3, 0))}...` : description;
  return (head + shown).slice(0, MAX_MESSAGE);
}

// Повідомлення поточного кроку з кнопками.
export function stepView(state: DialogState, catalog: Catalog): Reply[] {
  switch (state.step) {
    case "idle":
      return [say(`Щоб додати товар, натисніть «${ADD_BUTTON}» або надішліть фото.`, MAIN_KEYBOARD)];
    case "photos": {
      const count = state.photos.length ? ` Зараз фото: ${state.photos.length}.` : "";
      return [
        say(
          `Надішліть фото товару (від 1 до ${MAX_PHOTOS}). Коли все, натисніть «Далі».${count}`,
          keyboard(state, [], true)
        ),
      ];
    }
    case "name": {
      const saved = state.name ? `\nЗараз: ${state.name}` : "";
      return [
        say(
          `Напишіть назву товару. Наприклад: Туфлі Аврора${saved}`,
          keyboard(state, [], Boolean(state.name))
        ),
      ];
    }
    case "category": {
      const sections = catalog.categories
        .filter((c) => !c.parentId)
        .slice(0, MAX_BUTTONS)
        .map((c) => [button(state, c.name, "cat", c.id)]);
      const saved = state.categoryId ? `\nЗараз: ${categoryName(state.categoryId, catalog)}` : "";
      return [
        say(`Оберіть категорію.${saved}`, keyboard(state, sections, Boolean(state.categoryId))),
      ];
    }
    case "price": {
      const saved = state.price ? `\nЗараз: ${formatPrice(state.price)}` : "";
      return [
        say(
          `Напишіть ціну в гривнях. Наприклад: 1500${saved}`,
          keyboard(state, [], Boolean(state.price))
        ),
      ];
    }
    case "colors": {
      const buttons = sortedColors(catalog).map((color) =>
        button(state, `${state.colorIds.includes(color.id) ? "✅ " : ""}${color.name}`, "col", color.id)
      );
      return [
        say(
          "Оберіть кольори (можна кілька), потім натисніть «Далі».",
          keyboard(state, rows(buttons, 2), true)
        ),
      ];
    }
    case "sizes": {
      const colorId = state.colorIds[state.colorIndex];
      const name = catalog.colors.find((c) => c.id === colorId)?.name ?? "";
      const selected = state.sizesByColor[colorId] ?? [];
      const buttons = catalog.sizes
        .slice(0, MAX_BUTTONS)
        .map((size) =>
          button(
            state,
            `${selected.includes(size.id) ? "✅ " : ""}${size.value}`,
            `s${state.colorIndex}`,
            size.id
          )
        );
      return [
        say(
          `Колір: ${name}. Відмітьте розміри, які є, потім натисніть «Далі».`,
          keyboard(state, rows(buttons, 3), true)
        ),
      ];
    }
    case "description":
      return [
        say(
          "Напишіть опис товару або натисніть «Пропустити».",
          keyboard(
            state,
            [[button(state, "Пропустити", "skip", stepTag(state))]],
            Boolean(state.description)
          )
        ),
      ];
    case "review":
      return [
        say(
          reviewText(state, catalog),
          keyboard(state, [[button(state, "Опублікувати", "pub")]], false)
        ),
      ];
    case "publishing":
      return [say("Публікую, зачекайте хвилинку")];
  }
}

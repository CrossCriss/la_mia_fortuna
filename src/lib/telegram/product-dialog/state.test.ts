import { describe, expect, it } from "vitest";
import {
  emptyState,
  parsePrice,
  parseState,
  reduce,
  stepTag,
  type Catalog,
  type DialogEvent,
  type DialogState,
  type Reply,
} from "./state";

const catalog: Catalog = {
  categories: [
    { id: "shoes", name: "Туфлі", parentId: null },
    { id: "heels", name: "На підборах", parentId: "shoes" },
    { id: "bags", name: "Сумки", parentId: null },
  ],
  colors: [
    { id: "white", name: "Білий" },
    { id: "black", name: "Чорний" },
  ],
  sizes: [
    { id: "s36", value: "36" },
    { id: "s37", value: "37" },
  ],
};

let state: DialogState;
let replies: Reply[];
let messageId = 0;

type Input = DialogEvent extends infer E ? (E extends DialogEvent ? Omit<E, "at"> : never) : never;

function run(event: Input, at = 1000) {
  ({ state, replies } = reduce(state, { ...event, at } as DialogEvent, catalog));
}
const text = (value: string) => run({ type: "text", text: value });
const press = (action: string, id = "", draft = state.draftId!.slice(0, 8)) =>
  run({ type: "button", action, id, draft, messageId: 1 });
const next = () => press("next", stepTag(state));
const back = () => press("back", stepTag(state));
const photo = (id = ++messageId, albumId?: string) =>
  run({ type: "photo", fileId: `file${id}`, messageId: id, albumId });
const said = () => replies.map((r) => (r.type === "send" ? r.text : r.type)).join("\n");

// Проходить діалог до вказаного кроку.
function reach(step: DialogState["step"]) {
  state = emptyState();
  run({ type: "start" });
  const actions: [DialogState["step"], () => void][] = [
    ["photos", () => (photo(), next())],
    ["name", () => text("Туфлі Аврора")],
    ["category", () => (press("cat", "shoes"), press("cat", "heels"))],
    ["price", () => text("1 500 грн")],
    ["colors", () => (press("col", "black"), press("col", "white"), next())],
    ["sizes", () => (press("s0", "s36"), next(), press("s1", "s37"), next())],
    ["description", () => text("Шкіра")],
  ];
  for (const [name, act] of actions) {
    if (name === step) return;
    act();
  }
}

describe("повний шлях", () => {
  it("доходить до публікації з двома кольорами і різними розмірами", () => {
    reach("review");
    expect(state).toMatchObject({
      step: "review",
      name: "Туфлі Аврора",
      categoryId: "heels",
      price: 1500,
      colorIds: ["white", "black"],
      sizesByColor: { white: ["s36"], black: ["s37"] },
      description: "Шкіра",
    });
    expect(state.draftId).toMatch(/^[a-z0-9]{32}$/);
    press("pub");
    expect(state.step).toBe("publishing");
    expect(replies.at(-1)).toEqual({ type: "publish" });
    press("pub");
    expect(said()).toBe("Публікую, зачекайте хвилинку");
  });

  it("після 90 секунд дозволяє нову спробу з тим самим draftId", () => {
    reach("review");
    press("pub");
    const draftId = state.draftId;
    run({ type: "button", action: "pub", id: "", draft: draftId!.slice(0, 8), messageId: 1 }, 92_000);
    expect(replies.at(-1)).toEqual({ type: "publish" });
    expect(state.draftId).toBe(draftId);
    expect(state.publishStartedAt).toBe(92_000);
  });

  it("розділ без підкатегорій обирається одразу, опис можна пропустити", () => {
    reach("category");
    press("cat", "bags");
    expect(state).toMatchObject({ step: "price", categoryId: "bags" });
    reach("description");
    press("skip", "description");
    expect(state).toMatchObject({ step: "review", description: "" });
    expect(replies[0]).toMatchObject({ type: "preview" });
  });
});

describe("неправильне введення", () => {
  it.each([
    ["photos", "привіт"],
    ["name", "А"],
    ["name", "я".repeat(121)],
    ["name", "/help"],
    ["category", "Туфлі"],
    ["price", "дорого"],
    ["price", "0"],
    ["price", "100001"],
    ["colors", "чорний"],
    ["sizes", "36"],
    ["description", "а".repeat(2001)],
    ["review", "ок"],
  ] as const)("крок %s не приймає %s", (step, value) => {
    reach(step);
    const before = state;
    text(value);
    expect(state).toEqual(before);
    expect(replies.length).toBeGreaterThan(1);
  });

  it("не пускає далі без фото, кольорів і розмірів", () => {
    reach("photos");
    next();
    expect(state.step).toBe("photos");
    reach("colors");
    next();
    expect(state.step).toBe("colors");
    reach("sizes");
    next();
    expect(state).toMatchObject({ step: "sizes", colorIndex: 0 });
  });

  it("файл замість фото і стікер пояснюються", () => {
    reach("photos");
    run({ type: "document" });
    expect(said()).toContain("як фото, а не як файл");
    run({ type: "other" });
    expect(said()).toContain("не розумію");
  });

  it.each(["1500", "1 500", "1500 грн", "1500,50"])("розуміє ціну %s", (value) => {
    expect(parsePrice(value)).toBeCloseTo(value.includes(",") ? 1500.5 : 1500);
  });
});

describe("назад, скасування, старі кнопки", () => {
  it.each([
    ["name", "photos"],
    ["category", "name"],
    ["price", "category"],
    ["colors", "price"],
    ["sizes", "colors"],
    ["description", "sizes"],
    ["review", "description"],
  ] as const)("назад з %s веде на %s і зберігає введене", (from, to) => {
    reach(from);
    const { name, price, photos } = state;
    back();
    expect(state.step).toBe(to);
    expect(state).toMatchObject({ photos, ...(name ? { name } : {}), ...(price ? { price } : {}) });
  });

  it("у розмірах назад веде до попереднього кольору", () => {
    reach("sizes");
    press("s0", "s36");
    next();
    back();
    expect(state).toMatchObject({ step: "sizes", colorIndex: 0 });
    expect(state.sizesByColor.white).toEqual(["s36"]);
  });

  it("скасування перепитує", () => {
    reach("price");
    press("cancel");
    expect(said()).toContain("Скасувати");
    press("no");
    expect(state.step).toBe("price");
    press("cancel");
    press("yes");
    expect(state.step).toBe("idle");
    expect(state.draftId).toBeUndefined();
  });

  it("start з чернеткою пропонує продовжити або почати спочатку", () => {
    reach("price");
    const draftId = state.draftId;
    run({ type: "start" });
    expect(said()).toContain("Продовжити");
    press("new");
    expect(state.step).toBe("photos");
    expect(state.draftId).not.toBe(draftId);
  });

  it("кнопка старої чернетки або іншого кроку не діє", () => {
    reach("colors");
    press("col", "black", "00000000");
    expect(said()).toContain("Ця кнопка вже не діє");
    expect(state.colorIds).toEqual([]);
    press("next", "photos");
    expect(said()).toContain("Ця кнопка вже не діє");
    reach("sizes");
    press("s1", "s36");
    expect(state.sizesByColor).toEqual({});
  });

  it("відмітки змінюють клавіатуру без нового повідомлення", () => {
    reach("colors");
    press("col", "black");
    expect(replies).toHaveLength(1);
    expect(replies[0].type).toBe("editKeyboard");
    press("col", "black");
    expect(state.colorIds).toEqual([]);
  });
});

describe("фото", () => {
  it("альбом з 8 фото у випадковому порядку: 6 перших і одна відповідь на альбом", () => {
    state = emptyState();
    const all: string[] = [];
    for (const id of [15, 12, 18, 11, 17, 13, 16, 14]) {
      photo(id, "album");
      all.push(...replies.map((r) => (r.type === "send" ? r.text : r.type)));
    }
    expect(state.photos.map((p) => p.messageId)).toEqual([11, 12, 13, 14, 15, 16]);
    expect(all.filter((t) => t.startsWith("Отримую фото"))).toHaveLength(1);
    expect(all.filter((t) => t.startsWith("Можна не більше"))).toHaveLength(1);
  });

  it("одиночне фото рахується, повтор не додається", () => {
    state = emptyState();
    photo(1);
    photo(2);
    expect(said()).toBe("Додано фото: 2 з 6");
    photo(2);
    expect(replies).toEqual([]);
    expect(state.photos).toHaveLength(2);
  });

  it("запізніле фото відомого альбому приймається на іншому кроці", () => {
    state = emptyState();
    photo(5, "a");
    next();
    photo(6, "a");
    expect(state.step).toBe("name");
    expect(state.photos).toHaveLength(2);
    photo(7);
    expect(said()).toContain("фото не потрібне");
    expect(state.photos).toHaveLength(2);
  });
});

describe("каталог змінився під час заповнення", () => {
  const publish = (changed: Partial<Catalog>) => {
    ({ state, replies } = reduce(
      state,
      { type: "button", action: "pub", id: "", draft: state.draftId!.slice(0, 8), messageId: 1, at: 1 },
      { ...catalog, ...changed }
    ));
  };

  it("зникла категорія: крок категорії, решта збережена", () => {
    reach("review");
    publish({ categories: [{ id: "bags", name: "Сумки", parentId: null }] });
    expect(state).toMatchObject({ step: "category", price: 1500, colorIds: ["white", "black"] });
    expect(state.categoryId).toBeUndefined();
    expect(said()).toContain("немає обраної категорії");
    expect(replies).not.toContainEqual({ type: "publish" });
  });

  it("зник колір: крок кольорів без нього", () => {
    reach("review");
    publish({ colors: [{ id: "black", name: "Чорний" }] });
    expect(state).toMatchObject({ step: "colors", colorIds: ["black"] });
    expect(state.sizesByColor).toEqual({ black: ["s37"] });
    expect(said()).toContain("одного з обраних кольорів");
  });

  it("зник розмір: крок розмірів того кольору", () => {
    reach("review");
    publish({ sizes: [{ id: "s36", value: "36" }] });
    expect(state).toMatchObject({ step: "sizes", colorIndex: 1 });
    expect(said()).toContain("одного з обраних розмірів");
  });
});

it("новий альбом не на кроці фото: фото додаються, одна відповідь на альбом", () => {
  reach("price");
  const all: string[] = [];
  for (const id of [101, 102, 103]) {
    photo(id, "late");
    all.push(...replies.map((r) => (r.type === "send" ? r.text : r.type)));
  }
  expect(state.step).toBe("price");
  expect(state.photos).toHaveLength(4);
  expect(all).toHaveLength(2);
  expect(all[0]).toBe("Додаю ці фото до товару.");
});

it("новий альбом при повній чернетці: лише одне попередження з кроком", () => {
  state = emptyState();
  for (const id of [1, 2, 3, 4, 5, 6]) photo(id, "first");
  next();
  const all: Reply[] = [];
  for (const id of [101, 102, 103]) {
    photo(id, "late");
    all.push(...replies);
  }
  expect(all).toHaveLength(2);
  expect(state.photos).toHaveLength(6);
});

it("битий стан дорівнює порожньому", () => {
  expect(parseState({ step: "nope" })).toEqual(emptyState());
  expect(parseState({ ...emptyState(), step: "name" })).toEqual(emptyState());
});

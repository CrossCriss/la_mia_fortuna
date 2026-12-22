import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { parseAdminIds, verifyInitData } from "./init-data";

const TOKEN = "123456:fake-test-token";
const NOW = 1_800_000_000_000;
const NOW_S = NOW / 1000;

function sign(fields: Record<string, string>, token = TOKEN): string {
  const checkString = Object.keys(fields)
    .sort()
    .map((key) => `${key}=${fields[key]}`)
    .join("\n");
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const hash = createHmac("sha256", secret).update(checkString).digest("hex");
  return new URLSearchParams({ ...fields, hash }).toString();
}

const base = {
  auth_date: String(NOW_S),
  query_id: "AAA",
  user: JSON.stringify({ id: 42, first_name: "Оля" }),
};
const verify = (data: string) => verifyInitData(data, TOKEN, NOW);

describe("verifyInitData", () => {
  it("приймає вірний підпис", () => {
    expect(verify(sign(base))).toEqual({ userId: "42" });
  });

  it("приймає дані з полем signature", () => {
    expect(verify(sign({ ...base, signature: "abc_-" }))).toEqual({ userId: "42" });
  });

  it("відхиляє змінені дані", () => {
    const data = new URLSearchParams(sign(base));
    data.set("user", JSON.stringify({ id: 43 }));
    expect(verify(data.toString())).toBeNull();
  });

  it("відхиляє чужий токен і порожній токен", () => {
    expect(verify(sign(base, "999:other"))).toBeNull();
    expect(verifyInitData(sign(base), "", NOW)).toBeNull();
  });

  it.each(["", "abc", "z".repeat(64), "0".repeat(64), "0".repeat(66)])(
    "відхиляє битий hash %j",
    (hash) => {
      const data = new URLSearchParams(sign(base));
      data.set("hash", hash);
      expect(verify(data.toString())).toBeNull();
    }
  );

  it("перевіряє межі auth_date", () => {
    const at = (offset: number) => verify(sign({ ...base, auth_date: String(NOW_S + offset) }));
    expect(at(-600)).not.toBeNull();
    expect(at(-601)).toBeNull();
    expect(at(60)).not.toBeNull();
    expect(at(61)).toBeNull();
    expect(verify(sign({ ...base, auth_date: "abc" }))).toBeNull();
    expect(verify(sign({ user: base.user }))).toBeNull();
  });

  it("відхиляє повтор ключа і задовгий рядок", () => {
    expect(verify(`${sign(base)}&query_id=AAA`)).toBeNull();
    expect(verify(sign({ ...base, query_id: "a".repeat(4096) }))).toBeNull();
  });

  it.each(["{", "null", "{}", '{"id":"42"}', '{"id":-1}', '{"id":1.5}', '{"id":0}'])(
    "відхиляє битий user %j",
    (user) => {
      expect(verify(sign({ ...base, user }))).toBeNull();
    }
  );

  it("відхиляє сміття без винятків", () => {
    expect(verify("")).toBeNull();
    expect(verify("%%%&=&=")).toBeNull();
  });
});

describe("parseAdminIds", () => {
  it("розбирає список і відкидає сміття", () => {
    expect(parseAdminIds(" 1, 22 ,abc,-3,4.5,,333")).toEqual(["1", "22", "333"]);
    expect(parseAdminIds(undefined)).toEqual([]);
    expect(parseAdminIds("")).toEqual([]);
  });
});

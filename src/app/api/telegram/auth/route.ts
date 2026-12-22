import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ADMIN_SESSION_COOKIE, createSessionToken } from "@/lib/admin-session";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { parseAdminIds, verifyInitData } from "@/lib/telegram/init-data";

export const runtime = "nodejs";

const SESSION_MAX_AGE_SECONDS = 86400; // 1 доба

const AUTH_LIMIT = 10;
const AUTH_WINDOW_MS = 15 * 60 * 1000;

function fail(error: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ error }, { status, headers });
}

export async function POST(request: Request) {
  // Ліміт рахується до розбору тіла й звернення до БД.
  const limit = rateLimit(`tg-auth:${getClientIp(request)}`, AUTH_LIMIT, AUTH_WINDOW_MS);
  if (!limit.allowed) {
    return fail("Забагато спроб. Спробуйте через 15 хвилин.", 429, {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const adminIds = parseAdminIds(process.env.TELEGRAM_ADMIN_IDS);
  if (!botToken || adminIds.length === 0) {
    return fail("Вхід через Telegram вимкнено", 403);
  }

  const body = await request.json().catch(() => null);
  const initData = body?.initData;
  if (typeof initData !== "string" || !initData) {
    return fail("Немає даних від Telegram", 400);
  }

  const verified = verifyInitData(initData, botToken);
  if (!verified) {
    return fail("Дані Telegram не пройшли перевірку", 401);
  }
  if (!adminIds.includes(verified.userId)) {
    return fail("Цей Telegram-акаунт не має доступу", 403);
  }

  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) {
    return fail("Сервер не налаштовано: відсутній ADMIN_SESSION_SECRET", 500);
  }

  const admin = await prisma.adminUser.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "asc" },
  });
  if (!admin) {
    return fail("Немає активного адміністратора", 403);
  }

  const token = await createSessionToken(admin.email, secret, SESSION_MAX_AGE_SECONDS * 1000);

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return response;
}

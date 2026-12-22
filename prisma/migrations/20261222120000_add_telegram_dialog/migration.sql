-- CreateTable
CREATE TABLE "TelegramDialog" (
    "chatId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "data" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TelegramDialog_pkey" PRIMARY KEY ("chatId","userId")
);

-- Політик немає навмисно: Supabase Data API доступу не має,
-- а Prisma ходить власником таблиці.
ALTER TABLE "TelegramDialog" ENABLE ROW LEVEL SECURITY;

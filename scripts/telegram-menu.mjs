// Ставить кнопку меню бота "Адмінка", яка відкриває /tg (Mini App) для кожного адміна.
// Запуск (один раз, або після зміни адреси сайту чи списку адмінів):
//   node --env-file=.env scripts/telegram-menu.mjs
// Потрібні в .env: TELEGRAM_BOT_TOKEN, TELEGRAM_ADMIN_IDS, NEXT_PUBLIC_SITE_URL (боєва адреса з https://).
// Токен і адреса запиту не виводяться.

const token = (process.env.TELEGRAM_BOT_TOKEN ?? "").trim();
const rawIds = (process.env.TELEGRAM_ADMIN_IDS ?? "").trim();
const rawSiteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim();

const problems = [];

if (!token) {
  problems.push("Не задано TELEGRAM_BOT_TOKEN у .env");
}

const ids = rawIds
  .split(",")
  .map((part) => part.trim())
  .filter((part) => part.length > 0);

if (ids.length === 0) {
  problems.push("TELEGRAM_ADMIN_IDS порожній: укажіть особисті Telegram id через кому");
} else if (ids.some((id) => !/^\d+$/.test(id))) {
  problems.push("TELEGRAM_ADMIN_IDS має містити лише цифри, через кому (без пробілів усередині id)");
}

const siteUrl = rawSiteUrl.replace(/\/+$/, "");
if (!siteUrl) {
  problems.push("Не задано NEXT_PUBLIC_SITE_URL у .env");
} else if (!siteUrl.startsWith("https://")) {
  problems.push("NEXT_PUBLIC_SITE_URL має починатися з https://, локальна адреса не підходить");
}

if (problems.length > 0) {
  console.log("Кнопку меню не встановлено, спочатку виправте .env:");
  for (const message of problems) console.log(`  - ${message}`);
  process.exitCode = 1;
} else {
  const menuUrl = `${siteUrl}/tg`;
  const endpoint = `https://api.telegram.org/bot${token}/setChatMenuButton`;
  let failed = 0;

  console.log(`Встановлюю кнопку "Адмінка" для ${ids.length} адмін(ів):`);

  for (const id of ids) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: Number(id),
          menu_button: {
            type: "web_app",
            text: "Адмінка",
            web_app: { url: menuUrl },
          },
        }),
      });
      const data = await response.json().catch(() => null);

      if (response.ok && data?.ok === true) {
        console.log(`  - ${id}: готово`);
      } else {
        failed += 1;
        const reason = data?.description ? `: ${data.description}` : ` (код ${response.status})`;
        console.log(`  - ${id}: помилка${reason}`);
      }
    } catch {
      failed += 1;
      console.log(`  - ${id}: помилка мережі, спробуйте ще раз пізніше`);
    }
  }

  if (failed > 0) {
    console.log("");
    console.log(
      "Якщо є помилка для якогось id: людина має спочатку відкрити бота в Telegram і натиснути \"Start\", потім запустити скрипт ще раз.",
    );
    process.exitCode = 1;
  } else {
    console.log("");
    console.log('Готово. Біля поля вводу в боті з\'явилася кнопка "Адмінка".');
    process.exitCode = 0;
  }
}

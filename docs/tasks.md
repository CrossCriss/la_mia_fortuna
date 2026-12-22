# Задачи: подготовка La Mia Fortuna Shoes к запуску

Обоснование решений: `docs/architecture.md`. Статусы ведет оркестратор: `TODO`, `IN PROGRESS`, `DONE`, `BLOCKED`.

## Правила для исполнителей (читать перед любой задачей)

1. Меняй только файлы из списка задачи. Нужен другой файл - остановись и сообщи.
2. БД. Запрещено без подтверждения владельца: `prisma migrate reset`, `prisma db push`, `deleteMany`, `DROP`, `TRUNCATE`, одноразовые скрипты, меняющие данные, любые команды против production-БД. `prisma/seed.ts` только добавляет, удалений в нем быть не должно. Если `prisma migrate dev` предлагает сброс или пишет о потере данных, остановись.
3. Тексты интерфейса на украинском. Длинные тире не использовать нигде (ни в коде, ни в текстах), только дефис.
4. Админка должна оставаться максимально простой: никаких технических полей и терминов для клиентки.
5. Секреты не коммитить, значения ключей в отчеты не писать. Коммиты делает оркестратор.
6. Проверки. `БАЗА` = `npm run typecheck && npm run lint && npm test` (до выполнения F-01 команды `npm test` нет, тогда `npm run typecheck && npm run lint`). `npm run lint` должен завершаться без ошибок (предупреждения допустимы, если задача не говорит иначе).
7. `npm run build` запускать, только если он есть в критериях. Не запускать при работающем dev-сервере; после сборки выполнить `rm -rf .next`. Если сборка упала внутри `next/font` (Google Fonts), повторить один раз.
8. Ошибки связи с Supabase (`Can't reach database server`, `fetch failed`) в этой среде случаются сами по себе: повторить через несколько секунд, не чинить код.
9. Тесты лежат рядом с кодом: `src/**/*.test.ts`, импорт `describe/it/expect/vi` из `vitest`. Тесты не ходят в сеть и в БД.
10. Задачи, которые трогают один и тот же файл, не выполняются одновременно: порядок задан зависимостями.

## Решения владельца (утверждены 2026-11-12, имеют приоритет над текстом задач)

1. Уведомления о заказах (O-06) идут в **отдельную Telegram-группу** клиентки, не в личный чат. `TELEGRAM_CHAT_ID` - идентификатор группы (отрицательное число); бота нужно добавить в группу. В `CREDENTIALS.md` (D-02) описать именно это.
2. Промокоды к запуску не нужны: пункт меню скрыть, `POST` удалить (F-06).
3. Импорт из Excel пока не нужен: пункт "Імпорт" убрать из меню (F-06 выполняет это, подтверждено владельцем).
4. Реклама только на Украину: баннер согласия на cookie и Conversions API не делаем.
5. Запуск сначала только с наложенным платежом: на Production `NEXT_PUBLIC_ONLINE_PAYMENT_ENABLED=false` (O-08). Оплату картой включаем после получения боевого токена Monobank от клиентки.
6. Публичную оферту и политику конфиденциальности готовим мы (клиентка не умеет, юриста нет). C-02 дает каркас, C-04 заполняет черновики полноценными текстами по украинскому законодательству (закон об электронной коммерции, о защите прав потребителей, о защите персональных данных) по реквизитам ФОП клиентки. Это шаблонные черновики, не юридическая консультация: в отчете об этом сказать явно, рекомендовать владельцу разовую проверку юристом.
7. Supabase: у владельца уже есть платный тариф, прод-проект создается там. Vercel: платный тариф оформляется, когда клиентка оплатит, до этого деплой на прод откладывается (локальная работа и все задачи кода не блокируются).
8. Гайд по админке пишем (D-01).

Пометка "Параллельная" означает: зависимостей нет, можно запускать сразу и одновременно с другими параллельными.

## Сводка

| Этап | Задачи | Количество |
| --- | --- | --- |
| 1. Фундамент и подготовка к деплою | F-01 - F-06 | 6 |
| 2. Заказ, оплата, уведомления | O-01 - O-08 | 8 |
| 3. Контент и юридическое (код) | C-01 - C-05 | 5 |
| 4. SEO, Open Graph, ссылки | S-01 - S-05 | 5 |
| 5. Аналитика и реклама | A-01 - A-07 | 7 |
| 6. Скорость на мобильном | P-01 - P-03 | 3 |
| 7. Документация, тесты, приемка | D-01, D-02, Q-01 - Q-03 | 5 |
| 8. Защита чекаута от фейковых заказов | AS-01 - AS-15 | 15 |
| 9. Удобство покупателя и админки | U-01 - U-16 | 16 |
| Всего | | 70 |

Параллельные (без зависимостей): F-01, F-02, F-03, F-06, C-03, S-05; этап 8: AS-01, AS-03, AS-04, AS-05, AS-06, AS-07, AS-14.

Цепочки по общим файлам (для оркестратора):

- `package.json`: F-01 -> F-04 -> Q-01
- `src/app/api/orders/route.ts`: O-02 -> O-06 -> O-07 -> O-08 -> A-06 -> AS-11
- `src/app/(public)/checkout/page.tsx`: C-02 -> O-08 -> A-03 -> A-06 -> AS-12 -> AS-13
- `src/app/(public)/product/[productSlug]/page.tsx`: C-01 -> S-02 -> A-03 -> P-03
- `src/app/(public)/thank-you/page.tsx`: O-05 -> A-04
- `src/app/(public)/layout.tsx`: A-02 -> A-05
- `src/app/(public)/page.tsx`: C-03 -> P-02 -> P-03
- `src/components/catalog/ProductCard.tsx`: A-03 -> P-02
- `src/lib/payment/monobank.ts`: O-03 -> O-04 -> O-05
- `src/lib/payment/apply-webhook.ts`: O-03 -> O-06
- `src/lib/checkout-schema.ts`: O-02 -> A-06 -> AS-02
- `src/lib/notify/telegram.ts`: O-06 -> A-07 -> AS-14
- `src/components/layout/Footer.tsx`, `contacts/page.tsx`: F-02 -> C-02 -> S-03
- `src/app/(admin)/admin/orders/[id]/page.tsx`: A-07 -> AS-09
- `src/app/(admin)/admin/layout.tsx`: F-06 -> AS-10

---

## Этап 1. Фундамент и подготовка к деплою

### F-01. Скрипты package.json и тестовый раннер Vitest

- Статус: DONE
- Цель: сборка на Vercel получает Prisma-клиент, есть безопасная команда миграций для прода и команда `npm test`.
- Файлы: `package.json`, `package-lock.json`, `vitest.config.ts` (новый), `src/lib/format-price.test.ts` (новый).
- Входы и выходы:
  - В `scripts` добавить: `"postinstall": "prisma generate"`, `"prisma:deploy": "prisma migrate deploy"`, `"test": "vitest run"`, `"test:watch": "vitest"`.
  - Установить `vitest` в devDependencies (`npm install -D vitest`). Других пакетов не добавлять.
  - `vitest.config.ts`: `environment: "node"`, `include: ["src/**/*.test.ts"]`, alias `@` -> `./src`.
  - `src/lib/format-price.test.ts`: 4-5 тестов на `formatPrice` (целое число, разделитель тысяч, копейки через запятую, строка на входе).
- Критерии приемки:
  - `npm test` завершается с кодом 0, тесты из `format-price.test.ts` зеленые.
  - `npm run typecheck && npm run lint` без ошибок.
  - `node -e "const s=require('./package.json').scripts; if(s.postinstall!=='prisma generate'||s['prisma:deploy']!=='prisma migrate deploy') process.exit(1)"` завершается с кодом 0.
- Модель: haiku
- Зависимости: нет. Параллельная.

### F-02. Единый конфиг сайта (контакты, бренд, реквизиты)

- Статус: DONE
- Цель: телефон, ссылки на соцсети, название бренда и реквизиты продавца лежат в одном файле, а не в пяти.
- Файлы: `src/lib/site-config.ts` (новый), `src/components/layout/Footer.tsx`, `src/components/home/ContactFloatingBar.tsx`, `src/app/(public)/contacts/page.tsx`, `src/app/(public)/privacy/page.tsx`.
- Входы и выходы:
  - `site-config.ts` экспортирует `SITE` (объект `as const`): `name: "La Mia Fortuna Shoes"`, `description` (текущий из `src/app/layout.tsx`), `phoneDisplay: "066 790 10 44"`, `phoneHref: "tel:+380667901044"`, `telegramUrl: "https://t.me/+380667901044"`, `instagramUrl: "https://www.instagram.com/la_mia_fortuna_shoes"`, `instagramHandle: "@la_mia_fortuna_shoes"`, `seller: { legalName: "", taxId: "", address: "", email: "" }` (пустые строки, заполнит человек).
  - Там же функция `getSiteUrl(): string`: возвращает `process.env.NEXT_PUBLIC_SITE_URL` без завершающего слеша, по умолчанию `http://localhost:3000`.
  - В перечисленных компонентах заменить зашитые телефон и ссылки на значения из `SITE`. Внешний вид и тексты не менять.
- Критерии приемки:
  - `grep -rn "667901044\|instagram.com/la_mia" src --include=*.tsx --include=*.ts | grep -v site-config` ничего не выводит.
  - `npm run typecheck && npm run lint` без ошибок.
- Модель: haiku
- Зависимости: нет. Параллельная.

### F-03. next.config: заголовки безопасности, хосты картинок, регион Vercel

- Статус: DONE
- Цель: базовые заголовки безопасности, оптимизатор картинок не работает как открытый прокси, функции Vercel рядом с БД.
- Файлы: `next.config.mjs`, `vercel.json` (новый).
- Входы и выходы:
  - `images.remotePatterns`: вместо `hostname: "**"` оставить один шаблон `{ protocol: "https", hostname: "**.supabase.co", pathname: "/storage/v1/object/public/**" }`. Добавить `images.minimumCacheTTL: 2678400`.
  - `async headers()` для `source: "/(.*)"`: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`. Content-Security-Policy не добавлять.
  - `vercel.json`: `{ "regions": ["fra1"] }`.
- Критерии приемки:
  - `npm run typecheck && npm run lint` без ошибок, `npm run build` проходит.
  - `node -e "JSON.parse(require('fs').readFileSync('vercel.json','utf8'))"` без ошибки.
  - При запущенном сервере `curl -sI http://localhost:3000/ | grep -i "x-content-type-options"` выводит `nosniff`.
- Модель: haiku
- Зависимости: нет. Параллельная.

### F-04. Полный .env.example и скрипт проверки окружения

- Статус: DONE
- Цель: перед деплоем одной командой видно, каких переменных не хватает и где остались заглушки.
- Файлы: `.env.example`, `scripts/check-env.mjs` (новый), `package.json`.
- Входы и выходы:
  - `.env.example`: добавить (с комментариями на украинском) `NEXT_PUBLIC_ONLINE_PAYMENT_ENABLED="true"`, `LIQPAY_SANDBOX=`, `TELEGRAM_BOT_TOKEN=`, `TELEGRAM_CHAT_ID=`, раскомментировать `NEXT_PUBLIC_GA4_ID=` и `NEXT_PUBLIC_META_PIXEL_ID=` (пустые). К `DATABASE_URL` дописать в комментарии, что для Vercel в конец добавляется `&connection_limit=1`.
  - `scripts/check-env.mjs` (без зависимостей, читает `process.env`). Обязательные: `DATABASE_URL`, `DIRECT_URL`, `NEXT_PUBLIC_SITE_URL`, `ADMIN_SESSION_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NOVA_POSHTA_API_KEY`. Предупреждения (не ошибка): пустые `TELEGRAM_BOT_TOKEN`/`TELEGRAM_CHAT_ID`, `NEXT_PUBLIC_GA4_ID`, `NEXT_PUBLIC_META_PIXEL_ID`; пустой `MONOBANK_TOKEN` при `NEXT_PUBLIC_ONLINE_PAYMENT_ENABLED` не равном `"false"` - ошибка.
  - Флаг `--prod` добавляет проверки: `NEXT_PUBLIC_SITE_URL` начинается с `https://` и не содержит `localhost`; `ADMIN_SESSION_SECRET` не короче 32 символов и не содержит слова `сгенерируйте`; `DATABASE_URL` содержит `pgbouncer=true`.
  - Скрипт печатает список проблем (значения переменных не печатать) и выходит с кодом 1 при ошибках, 0 иначе.
  - `package.json`: `"check:env": "node --env-file=.env scripts/check-env.mjs"`.
- Критерии приемки:
  - `env -i PATH="$PATH" node scripts/check-env.mjs; echo $?` печатает список недостающих переменных и `1`.
  - `npm run check:env` на локальном `.env` отрабатывает без падения самого скрипта (код 0 или 1 с понятным списком).
  - `БАЗА` зеленая.
- Модель: haiku
- Зависимости: F-01.

### F-05. CI в GitHub Actions

- Статус: DONE
- Цель: на каждый push и pull request автоматически идут typecheck, lint и тесты.
- Файлы: `.github/workflows/ci.yml` (новый).
- Входы и выходы: один job на `ubuntu-latest`, Node 20, шаги: `actions/checkout@v4`, `actions/setup-node@v4` с кэшем npm, `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`. Секреты и БД не нужны. Сборку (`npm run build`) в CI не добавлять.
- Критерии приемки:
  - `БАЗА` зеленая локально.
  - После push (делает оркестратор) `gh run list --limit 1` показывает успешный запуск workflow `ci`.
- Модель: haiku
- Зависимости: F-01.

### F-06. Мелкое укрепление админки

- Статус: DONE
- Цель: убрать небезопасные и сбивающие клиентку места в админке.
- Файлы: `src/app/api/admin/upload/route.ts`, `src/app/api/admin/promocodes/route.ts`, `src/app/(admin)/admin/layout.tsx`.
- Входы и выходы:
  - Upload: принимать только `image/jpeg`, `image/png`, `image/webp` (иначе 400 с текстом "Підтримуються фото у форматі JPG, PNG або WebP"). Расширение файла брать из MIME-типа (`jpg`/`png`/`webp`), а не из имени файла.
  - Promocodes: удалить обработчик `POST` (он пишет в БД непроверенное тело запроса). `GET` оставить.
  - Меню админки: убрать пункт "Промокоди" из массива ссылок в `layout.tsx` (страница остается доступной по прямому адресу). Пункт "Імпорт" тоже убрать из массива ссылок (владелец подтвердил 2026-11-12, импорт пока не нужен; страница остается доступной по прямому адресу). Дополнительная проверка: `grep -n "Імпорт" "src/app/(admin)/admin/layout.tsx"` ничего не выводит.
- Критерии приемки:
  - `grep -n "export async function POST" src/app/api/admin/promocodes/route.ts` ничего не выводит.
  - `grep -n "Промокоди" "src/app/(admin)/admin/layout.tsx"` ничего не выводит.
  - `grep -n "file.name" src/app/api/admin/upload/route.ts` ничего не выводит.
  - `npm run typecheck && npm run lint` без ошибок.
- Модель: haiku
- Зависимости: нет. Параллельная.

---

## Этап 2. Заказ, оплата, уведомления

### O-01. Чистая логика заказа с тестами

- Статус: DONE
- Цель: расчет позиций заказа и номер заказа вынесены из роута в тестируемые функции.
- Файлы: `src/lib/orders/build-order.ts` (новый), `src/lib/orders/build-order.test.ts` (новый).
- Входы и выходы:
  - `export const MAX_QUANTITY_PER_ITEM = 10`.
  - `buildOrderItems(items, variants)`. `items`: `{ variantId: string; quantity: number }[]`. `variants`: массив объектов `{ id; stock: number; sku: string | null; size: { value: string }; color: { name: string }; product: { id; name; sku; isPublished: boolean; price: number | string | { toString(): string }; discountPrice: то же или null } }` (совместимо с результатом Prisma, цену приводить через `Number(String(x))`).
  - Результат: `{ ok: true; orderItems: {...}[]; subtotal: number }` или `{ ok: false; unavailableVariantIds: string[] }`.
  - Правила: одинаковые `variantId` во входе складываются; позиция недоступна, если варианта нет в `variants`, либо `product.isPublished === false`, либо `stock <= 0`; количество с остатком не сравнивать (`stock` это флаг наличия 1/0) и остаток не уменьшать; цена = `discountPrice ?? price`; `total` позиции и `subtotal` округляются до копеек (`Math.round(x * 100) / 100`).
  - Поля `orderItems`: `productId, variantId, productName, sku (variant.sku ?? product.sku), size, color, price, quantity, total` (как сейчас в `src/app/api/orders/route.ts`).
  - `generateOrderNumber(now: Date, random: () => number = Math.random): string` -> `LMF-YYMMDD-XXXX`, где `XXXX` это 4 символа из алфавита `ABCDEFGHJKMNPQRSTUVWXYZ23456789`.
- Критерии приемки:
  - `npm test` зеленый; тесты покрывают: обычный заказ, скидочную цену, склейку дублей, скрытый товар, `stock = 0`, отсутствующий вариант, округление (например 3 x 1999.99), формат номера заказа по регулярному выражению.
  - `БАЗА` зеленая.
- Модель: sonnet
- Зависимости: F-01.

### O-02. Подключить логику заказа к POST /api/orders

- Статус: DONE
- Цель: заказ нельзя создать на скрытый или отсутствующий товар, плохой запрос не роняет роут, номер заказа в новом формате.
- Файлы: `src/app/api/orders/route.ts`, `src/lib/checkout-schema.ts`, `src/lib/checkout-schema.test.ts` (новый).
- Входы и выходы:
  - `request.json()` обернуть: при невалидном JSON ответ 400 `{ error: "Некоректні дані замовлення" }`.
  - В `createOrderSchema`: `quantity` максимум `MAX_QUANTITY_PER_ITEM`, массив `items` максимум 30 позиций.
  - Использовать `buildOrderItems`. При `ok: false` ответ 409 `{ error: "Деякі товари з кошика вже недоступні. Оновіть кошик і спробуйте ще раз.", unavailableVariantIds }`.
  - `orderNumber` через `generateOrderNumber(new Date())`; при ошибке Prisma `P2002` (номер занят) повторить создание до 3 раз с новым номером.
  - Остальное поведение (выбор провайдера, создание счета, ответ 201/502) не менять.
  - Тесты схемы: валидные телефоны (`0501234567`, `+380501234567`, `380501234567`), невалидный телефон, пустой `items`, количество 0 и 11, оба значения `paymentMethod`.
- Критерии приемки:
  - `БАЗА` зеленая.
  - `grep -n "GP-" src/app/api/orders/route.ts` ничего не выводит.
  - При запущенном сервере: `curl -s -o /dev/null -w "%{http_code}" -X POST http://localhost:3000/api/orders -H "Content-Type: application/json" -d "not json"` печатает `400`.
- Модель: sonnet
- Зависимости: O-01.

### O-03. Правильные переходы статуса оплаты

- Статус: DONE
- Цель: промежуточные и запоздавшие вебхуки не портят статус, оплата засчитывается только при совпадении суммы и счета.
- Файлы: `src/lib/payment/types.ts`, `src/lib/payment/resolve-payment-update.ts` (новый), `src/lib/payment/resolve-payment-update.test.ts` (новый), `src/lib/payment/apply-webhook.ts`, `src/lib/payment/monobank.ts`, `src/lib/payment/liqpay.ts`.
- Входы и выходы:
  - `types.ts`: в `PaymentWebhookResult` заменить `isPaid: boolean` на `status: "PAID" | "FAILED" | "REFUNDED" | "PENDING"` и добавить `amount: number | null` (в гривнах).
  - Monobank (`parseMonobankWebhook`): `success` -> `PAID`; `failure`, `expired` -> `FAILED`; `reversed` -> `REFUNDED`; остальные -> `PENDING`. `amount` = `payload.amount / 100`, если поле число, иначе `null`.
  - LiqPay (`parseLiqpayCallback`): `success` -> `PAID`; `sandbox` -> `PAID` только при `process.env.LIQPAY_SANDBOX === "1"`, иначе `PENDING`; `failure`, `error` -> `FAILED`; `reversed` -> `REFUNDED`; остальные -> `PENDING`. `amount` = `Number(payload.amount)` или `null`.
  - `resolvePaymentUpdate(order, result)`, где `order = { status, paymentStatus, total: number, paymentProviderInvoiceId: string | null }`. Возвращает `{ kind: "update"; paymentStatus; status; becamePaid: boolean }` или `{ kind: "ignore"; reason: string }`. Правила по порядку:
    1. `result.status === "PENDING"` -> ignore.
    2. `order.paymentStatus === "REFUNDED"` -> ignore.
    3. У заказа есть `paymentProviderInvoiceId`, и он не равен `result.invoiceId` -> ignore (`invoice_mismatch`).
    4. `order.paymentStatus === "PAID"`: только `REFUNDED` дает update (статус заказа не меняется), остальное ignore.
    5. `result.status === "PAID"`: если `amount !== null` и сумма в копейках не равна сумме заказа в копейках -> ignore (`amount_mismatch`); иначе update: `paymentStatus: "PAID"`, `status` меняется `NEW` -> `CONFIRMED` (другие статусы заказа не трогать), `becamePaid: true`.
    6. `FAILED` или `REFUNDED` при `PENDING`/`FAILED` -> update `paymentStatus`, статус заказа не менять, `becamePaid: false`.
  - `applyPaymentWebhook(result)`: найти заказ по `orderNumber`; не найден -> `console.error` и вернуть `null`; вызвать `resolvePaymentUpdate`; при ignore -> `console.warn` с причиной, вернуть `null`; при update выполнить `prisma.order.updateMany({ where: { id, paymentStatus: <прежний> }, data: { paymentStatus, status, paymentProviderInvoiceId: result.invoiceId, paymentProviderPayload } })` и вернуть `{ orderId, becamePaid }`, только если `count === 1`, иначе `null`.
  - Роуты вебхуков не менять (они вызывают те же функции).
- Критерии приемки:
  - `npm test` зеленый; тесты `resolvePaymentUpdate` покрывают все шесть правил, включая: `processing` после `PAID` не меняет статус; `success` с неверной суммой игнорируется; заказ в статусе `SHIPPED` остается `SHIPPED` при оплате.
  - `grep -rn "isPaid" src` ничего не выводит.
  - `БАЗА` зеленая.
- Модель: sonnet
- Зависимости: F-01.

### O-04. Тесты подписи вебхуков, сравнение подписи LiqPay

- Статус: DONE
- Цель: проверка подписи платежных вебхуков закреплена тестами.
- Файлы: `src/lib/payment/liqpay.ts`, `src/lib/payment/monobank.ts`, `src/lib/payment/liqpay.test.ts` (новый), `src/lib/payment/monobank.test.ts` (новый).
- Входы и выходы:
  - LiqPay: сравнение подписи через `timingSafeEqual` (при разной длине сразу отказ).
  - Monobank: при необходимости экспортировать функцию сброса кэша ключа только для тестов (`__resetMonobankKeyCacheForTests`). Логику проверки не менять.
  - Тесты LiqPay: задать ключи через `process.env`, собрать `data` и подпись по формуле `base64(sha1(private + data + private))`; верная подпись разбирается, неверная бросает ошибку; маппинг статусов, включая `sandbox` с флагом и без.
  - Тесты Monobank: сгенерировать пару ключей `generateKeyPairSync("ec", { namedCurve: "prime256v1" })`, публичный ключ отдать через `vi.stubGlobal("fetch", ...)` в формате ответа `/pubkey` (`{ key: <base64 DER SPKI> }`), подписать тело `crypto.sign("SHA256", body, privateKey)`; верная подпись проходит, измененное тело отклоняется, при смене ключа происходит повторный запрос ключа; маппинг статусов и суммы.
- Критерии приемки:
  - `npm test` зеленый, в выводе есть оба файла тестов, сеть не используется.
  - `БАЗА` зеленая.
- Модель: sonnet
- Зависимости: O-03.

### O-05. Страница благодарности с реальным статусом и сверкой оплаты

- Статус: DONE
- Цель: покупатель видит состояние заказа, пропущенный вебхук Monobank догоняется при открытии страницы, есть данные для события покупки.
- Файлы: `src/lib/payment/monobank.ts`, `src/lib/orders/public-order.ts` (новый), `src/app/(public)/thank-you/page.tsx`.
- Входы и выходы:
  - `monobank.ts`: `getMonobankInvoiceStatus(invoiceId): Promise<PaymentWebhookResult>` - `GET {MONOBANK_API_URL}/invoice/status?invoiceId=...` с заголовком `X-Token`, `cache: "no-store"`, таймаут 4 секунды (`AbortSignal.timeout`). Маппинг статусов и суммы тот же, что в `parseMonobankWebhook` (вынести в общую функцию внутри файла). `orderNumber` = поле `reference` ответа.
  - `public-order.ts`: `getPublicOrderSummary(orderNumber: string)`. Возвращает `null`, если заказа нет или он старше 30 дней. Иначе `{ orderNumber, paymentKind: "CARD" | "COD", paymentStatus, total: number, trackingNumber: string | null, items: { id: string; name: string; price: number; quantity: number }[] }`, где `items[].id` = slug товара (через связь `OrderItem.product`), а если товар удален, то `productId ?? sku`. Персональные данные (имя, телефон, email, адрес) в результат не включать.
  - Если заказ `MONOBANK`, `paymentStatus === "PENDING"` и есть `paymentProviderInvoiceId`: вызвать `getMonobankInvoiceStatus`, передать результат в `applyPaymentWebhook`, перечитать заказ. Любая ошибка сверки глотается (`console.error`), страница все равно рендерится.
  - `thank-you/page.tsx`: серверный компонент, `export const dynamic = "force-dynamic"`. Тексты: наложенный платеж - "Замовлення прийнято, ми зв'яжемось з вами для підтвердження"; карта `PAID` - "Оплату отримано"; карта `PENDING` - "Очікуємо підтвердження оплати. Якщо ви вже оплатили, статус оновиться за кілька хвилин"; карта `FAILED` - "Оплата не пройшла. Напишіть нам, і ми допоможемо завершити замовлення" плюс ссылки на Telegram и телефон из `SITE`. Показывать состав и сумму (`formatPrice`), ТТН если есть. Если сводки нет (`null`) - прежний общий текст с номером из URL.
- Критерии приемки:
  - `БАЗА` зеленая, `npm run build` проходит.
  - При запущенном сервере `curl -s "http://localhost:3000/thank-you?order=LMF-000000-XXXX" | grep -c "Дякуємо"` печатает число больше 0 (несуществующий заказ не дает ошибку 500).
  - `grep -n "customerName\|phone\|email" src/lib/orders/public-order.ts` ничего не выводит.
- Модель: sonnet
- Зависимости: O-04.

### O-06. Уведомления о заказах в Telegram

- Статус: DONE
- Цель: клиентка получает сообщение о каждом новом заказе и об успешной оплате.
- Файлы: `src/lib/notify/telegram.ts` (новый), `src/lib/notify/telegram.test.ts` (новый), `src/app/api/orders/route.ts`, `src/lib/payment/apply-webhook.ts`.
- Входы и выходы:
  - `formatNewOrderMessage(order, adminUrl): string` - чистая функция, обычный текст без разметки: номер заказа, имя, телефон, город и отделение, позиции (название, размер, цвет, количество, цена), сумма, способ оплаты ("Накладений платіж" или "Карткою онлайн, очікує оплату"), комментарий, ссылка `adminUrl`.
  - `formatPaidMessage(orderNumber, total): string`.
  - `sendTelegramMessage(text): Promise<void>`: если нет `TELEGRAM_BOT_TOKEN` или `TELEGRAM_CHAT_ID` - `console.warn` один раз и выход; иначе `POST https://api.telegram.org/bot<token>/sendMessage` с `{ chat_id, text, disable_web_page_preview: true }`, таймаут 3 секунды. Никогда не бросает исключение (все ошибки в `console.error`).
  - `orders/route.ts`: после создания заказа `await sendTelegramMessage(formatNewOrderMessage(order, getSiteUrl() + "/admin/orders/" + order.id))` (await обязателен: на serverless незавершенный запрос обрывается). Ошибка уведомления не влияет на ответ.
  - `apply-webhook.ts`: если обновление прошло и `becamePaid === true`, отправить `formatPaidMessage`.
- Критерии приемки:
  - `npm test` зеленый: тесты форматирования (все поля на месте, нет `undefined`/`null` в тексте при пустом комментарии и email) и тест, что `sendTelegramMessage` без переменных окружения не вызывает `fetch` и не бросает.
  - `БАЗА` зеленая.
- Модель: sonnet
- Зависимости: O-02, O-03, F-02.

### O-07. Ограничение частоты запросов

- Статус: DONE
- Цель: затруднить перебор пароля админки и спам заказами.
- Файлы: `src/lib/rate-limit.ts` (новый), `src/lib/rate-limit.test.ts` (новый), `src/app/api/admin/login/route.ts`, `src/app/api/orders/route.ts`, `src/app/api/delivery/nova-poshta/cities/route.ts`, `src/app/api/delivery/nova-poshta/warehouses/route.ts`.
- Входы и выходы:
  - `rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): { allowed: boolean; retryAfterSeconds: number }` - счетчик в `Map` в памяти процесса, фиксированное окно, очистка просроченных записей при обращении. `getClientIp(request): string` - первое значение `x-forwarded-for`, иначе `"unknown"`.
  - Логин: 5 попыток за 15 минут на ключ `login:<ip>`; при превышении 429 `{ error: "Забагато спроб. Спробуйте через 15 хвилин." }`.
  - Заказы: 10 за 10 минут на `order:<ip>`; 429 `{ error: "Забагато запитів. Спробуйте трохи пізніше." }`.
  - Новая Почта (оба роута): 60 в минуту на `np:<ip>`; 429. В этих двух роутах при ошибке отдавать общий текст "Не вдалося отримати дані Нової Пошти" вместо `error.message` (сам текст ошибки писать в `console.error`).
  - В комментарии к модулю указать ограничение: счетчик живет в одном экземпляре функции, основная защита - правило в Vercel Firewall.
- Критерии приемки:
  - `npm test` зеленый: лимит срабатывает на N+1 запросе, окно сбрасывается по времени (через параметр `now`), разные ключи независимы.
  - При запущенном сервере шестой подряд `curl -s -o /dev/null -w "%{http_code}" -X POST http://localhost:3000/api/admin/login -H "Content-Type: application/json" -d '{"email":"x@x.x","password":"x"}'` печатает `429`.
  - `БАЗА` зеленая.
- Модель: sonnet
- Зависимости: O-06.

### O-08. Флаг отключения оплаты картой

- Статус: DONE
- Цель: сайт можно запустить только с наложенным платежом, пока нет боевого токена Monobank.
- Файлы: `src/lib/payment/index.ts`, `src/app/api/orders/route.ts`, `src/app/(public)/checkout/page.tsx`.
- Входы и выходы:
  - `index.ts`: `isOnlinePaymentEnabled(): boolean` - `process.env.NEXT_PUBLIC_ONLINE_PAYMENT_ENABLED !== "false"`.
  - Роут: при `paymentMethod === "ONLINE_CARD"` и выключенном флаге ответ 400 `{ error: "Оплата карткою тимчасово недоступна. Оберіть накладений платіж." }`, заказ не создается.
  - Чекаут: при выключенном флаге вариант "Оплата карткою онлайн" не показывается, по умолчанию выбран наложенный платеж. При включенном поведение прежнее.
- Критерии приемки:
  - `БАЗА` зеленая.
  - `NEXT_PUBLIC_ONLINE_PAYMENT_ENABLED=false npm run build` проходит.
  - `grep -n "isOnlinePaymentEnabled" src/app/api/orders/route.ts "src/app/(public)/checkout/page.tsx"` находит обе точки использования.
- Модель: haiku
- Зависимости: O-07, C-02.

---

## Этап 3. Контент и юридическое (кодовая часть)

### C-01. Исправления страницы товара

- Статус: DONE
- Цель: убрать неверную ссылку и неверный текст со страницы, на которую придет реклама.
- Файлы: `src/app/(public)/product/[productSlug]/page.tsx`.
- Входы и выходы:
  - Кнопка "Замовити в Telegram": `href` = `SITE.telegramUrl` (сейчас `https://t.me`).
  - Из `ACCORDION_SECTIONS` удалить раздел "Про модель" (зашитый текст про теплый мех неверен для летней обуви; описание товара уже выводится из `product.description`).
  - Раздел "Розмір і посадка": текст оставить, добавить ссылку "Розмірна сітка" на `/size-guide`. Раздел "Доставка та оплата": добавить ссылку "Детальніше" на `/delivery`.
- Критерии приемки:
  - `grep -n "хутро\|\"https://t.me\"" "src/app/(public)/product/[productSlug]/page.tsx"` ничего не выводит.
  - `npm run typecheck && npm run lint` без ошибок.
- Модель: haiku
- Зависимости: F-02.

### C-02. Публичная оферта, юридические ссылки, согласие на чекауте

- Статус: DONE
- Цель: на сайте есть каркас всех страниц, которые требуют закон об электронной коммерции, эквайринг и рекламный кабинет.
- Файлы: `src/app/(public)/oferta/page.tsx` (новый), `src/components/layout/Footer.tsx`, `src/app/(public)/contacts/page.tsx`, `src/app/(public)/checkout/page.tsx`.
- Входы и выходы:
  - `/oferta`: страница "Публічна оферта" в стиле `/privacy`, с `PlaceholderNotice`. Разделы-заголовки с короткими нейтральными абзацами-черновиками: загальні положення, предмет договору, оформлення замовлення, ціна та оплата, доставка, повернення та обмін (14 днів), відповідальність сторін, персональні дані (ссылка на `/privacy`), реквізити продавця (из `SITE.seller`; пустые поля выводить как "[буде додано]"). В коде комментарий: черновик, финальный текст дает клиентка, нужна проверка юристом.
  - Футер, колонка "Покупцям": добавить ссылки "Публічна оферта" (`/oferta`) и "Політика конфіденційності" (`/privacy`).
  - Контакты: блок "Продавець" с реквизитами из `SITE.seller` (показывать только непустые поля; если все пустые, блок не выводить).
  - Чекаут: под кнопкой отправки заказа строка мелким шрифтом "Оформлюючи замовлення, ви погоджуєтесь з публічною офертою та політикою конфіденційності" со ссылками на `/oferta` и `/privacy` (открываются в новой вкладке). Чекбокс не добавлять.
- Критерии приемки:
  - `БАЗА` зеленая, `npm run build` проходит и в выводе сборки есть маршрут `/oferta`.
  - `grep -n "/oferta" src/components/layout/Footer.tsx "src/app/(public)/checkout/page.tsx"` находит ссылки в обоих файлах.
- Модель: sonnet
- Зависимости: F-02.

### C-03. Блок отзывов из файла, скрыт пока отзывов нет

- Статус: DONE
- Цель: на главной не висят отзывы-заглушки; реальные скриншоты подключаются добавлением файлов.
- Файлы: `src/content/reviews.ts` (новый), `src/components/home/ReviewsSection.tsx` (новый), `src/app/(public)/page.tsx`.
- Входы и выходы:
  - `reviews.ts`: `export const REVIEWS: { src: string; alt: string }[] = []` с комментарием: файлы кладутся в `public/reviews/`, путь вида `/reviews/01.jpg`.
  - `ReviewsSection`: принимает список; при пустом списке возвращает `null`; иначе заголовок "Живі відгуки клієнток" (как сейчас) и горизонтальная прокручиваемая лента скриншотов (`<img loading="lazy">`, фиксированная высота, `object-contain`).
  - `page.tsx`: удалить `getReviews()` и текущую секцию отзывов, вставить `<ReviewsSection reviews={REVIEWS} />` на то же место. Строки `Review` в БД не трогать.
- Критерии приемки:
  - `grep -n "prisma.review\|Скриншот відгуку" "src/app/(public)/page.tsx"` ничего не выводит.
  - `npm run typecheck && npm run lint` без ошибок.
- Модель: haiku
- Зависимости: нет. Параллельная.

### C-04. Вставка финальных текстов клиентки (заблокирована контентом)

- Статус: DONE (2026-11-27: на сайте нет PlaceholderNotice ни на одной странице; размерная сетка по товарам, см. "Делает человек"). Ранее: BLOCKED. Готово: about, delivery, returns (2026-11-23). При заполнении оферты выровнять с ними: поштомат, 7 дней на возврат денег, обратная доставка за счет покупателя, брак.
- Цель: на сайте нет текстов-заглушек.
- Файлы: `src/app/(public)/about/page.tsx`, `delivery/page.tsx`, `returns/page.tsx`, `contacts/page.tsx`, `privacy/page.tsx`, `oferta/page.tsx`, `size-guide/page.tsx` (все в `src/app/(public)/`), `src/lib/site-config.ts` (реквизиты продавца).
- Входы и выходы: вход - тексты и замеры, переданные оркестратором в задаче дословно. Вставить тексты, заполнить `SITE.seller`, заменить строки `SIZE_ROWS`, убрать `PlaceholderNotice` и комментарии "ТИМЧАСОВИЙ ТЕКСТ" только с тех страниц, для которых текст получен. Ничего не дописывать от себя.
- Критерии приемки:
  - `grep -rln "PlaceholderNotice" "src/app/(public)"` не выводит страницы, для которых текст получен.
  - `БАЗА` зеленая.
- Модель: haiku
- Зависимости: C-02, S-03, контент от клиентки.

### C-05. Подключение скриншотов отзывов (заблокирована контентом)

- Статус: DONE
- Цель: на главной показаны 8-12 реальных отзывов.
- Файлы: `public/reviews/*` (новые файлы), `src/content/reviews.ts`.
- Входы и выходы: вход - папка со скриншотами от оркестратора. Уменьшить до 1200 px по длинной стороне (`sips -Z 1200`), назвать `01.jpg`, `02.jpg` и так далее, заполнить `REVIEWS` (alt вида "Відгук клієнтки 1").
- Критерии приемки:
  - `node -e "const fs=require('fs');const n=fs.readdirSync('public/reviews').length;if(n<1)process.exit(1)"` завершается с кодом 0.
  - Каждый файл меньше 400 КБ: `find public/reviews -size +400k` ничего не выводит.
  - `БАЗА` зеленая.
- Модель: haiku
- Зависимости: C-03, контент от клиентки.

---

### C-06. Полные тексты публичной оферты и политики конфиденциальности

- Статус: DONE (2026-11-26, ревью opus PASS; разовая проверка юристом желательна)
- Цель: на `/oferta` и `/privacy` полные юридические тексты на украинском вместо черновиков, без `PlaceholderNotice`.
- Файлы: `src/app/(public)/oferta/page.tsx`, `src/app/(public)/privacy/page.tsx`. Читать (не менять): `delivery/page.tsx`, `returns/page.tsx`, `contacts/page.tsx` в `src/app/(public)/`, `src/lib/site-config.ts`, схему чекаута и `src/app/api/orders/route.ts` (какие поля собираются), `src/lib/payment/`, `src/lib/notify/telegram.ts`, `src/lib/analytics/`, `src/lib/antibot/turnstile.ts`, `src/lib/cart-store.ts`, `src/lib/admin-session.ts`.
- Входы и выходы:
  - Оферта (договір купівлі-продажу на відстані, ЦК України ст. 633, 641, 642, 712; Закони "Про електронну комерцію", "Про захист прав споживачів"): загальні положення та момент акцепту (оформлення замовлення на сайті), терміни, предмет, оформлення і підтвердження замовлення, ціна (у гривнях, фіксується на момент замовлення), оплата (накладений платіж; оплата карткою онлайн через платіжного провайдера, коли доступна), доставка (Нова Пошта, відділення/поштомат, строки і хто платить - дослівно як на сторінці доставки), повернення та обмін (строки, хто оплачує зворотну доставку, брак, строк повернення коштів - дослівно як на сторінці повернення; заголовок "14 днів" прибрати, якщо не збігається), права та обов'язки сторін, відповідальність, форс-мажор, персональні дані (коротко + посилання на `/privacy`), вирішення спорів, строк дії і зміни оферти, реквізити продавця з `SITE.seller` (ПІБ, РНОКПП, адреса, email, телефон з того самого місця, звідки його бере сторінка контактів). IBAN не виводити.
  - Політика конфіденційності (Закон "Про захист персональних даних"): володілець даних = ФОП з `SITE.seller`; які дані збираються (рівно ті поля, що є на чекауті); мета і правова підстава (виконання договору, згода); строки зберігання; кому передаються - тільки реально підключені сервіси: Нова Пошта (доставка), платіжний провайдер (Monobank / LiqPay, якщо обрано оплату карткою), Telegram (сповіщення продавцю), хостинг і БД (Vercel, Supabase), Cloudflare Turnstile (захист від ботів, лишити наявне посилання на Privacy Addendum), Google Analytics і Meta Pixel (якщо увімкнені); cookie та localStorage (кошик, сесія адмінки, аналітика); права суб'єкта за ст. 8 Закону і як ними скористатися (email продавця); захист даних; зміни політики; дата редакції.
  - Дата редакції: 26.11.2026. Прибрати `PlaceholderNotice`, його імпорт і коментар "ТИМЧАСОВИЙ ТЕКСТ". Розмітку і стилі зберегти як є (h2 + абзаци/списки).
  - Нічого не вигадувати про бізнес: якщо факту немає в коді чи на сторінках доставки/повернення, формулювати загально, без конкретних цифр. Без довгих тире.
- Критерии приемки:
  - `grep -l "PlaceholderNotice\|ТИМЧАСОВИЙ" "src/app/(public)/oferta/page.tsx" "src/app/(public)/privacy/page.tsx"` ничего не выводит.
  - `grep -c "—" "src/app/(public)/oferta/page.tsx" "src/app/(public)/privacy/page.tsx"` дает 0 для обоих.
  - Строки, дни и плательщик доставки/возврата в оферте совпадают со страницами delivery и returns.
  - `БАЗА` зеленая.
- Модель: sonnet (ревью opus: юридический текст)
- Зависимости: реквизиты ФОП (есть). Не юридическая консультация, желательна разовая проверка юристом.

---

## Этап 4. SEO, Open Graph, ссылки для рекламы

### S-01. Общие метаданные и картинка превью по умолчанию

- Статус: DONE
- Цель: любая ссылка на сайт дает аккуратное превью в Instagram, Telegram, Viber.
- Файлы: `src/app/layout.tsx`, `src/app/opengraph-image.tsx` (новый).
- Входы и выходы:
  - `layout.tsx`, `metadata`: `metadataBase: new URL(getSiteUrl())`, `openGraph: { type: "website", locale: "uk_UA", siteName: SITE.name, title: SITE.name, description: SITE.description }`, `twitter: { card: "summary_large_image" }`, `alternates: { canonical: "/" }` не добавлять (canonical задают страницы). `title` и `description` брать из `SITE`.
  - `opengraph-image.tsx`: `ImageResponse` из `next/og`, размер 1200x630, `runtime = "edge"`, темный фон в цвет бренда (взять цвет `ink` из `tailwind.config.ts`), крупная надпись "La Mia Fortuna Shoes" и строка ниже "Kharkiv, Ukraine". Только латинские символы (встроенный шрифт не содержит кириллицы). Экспортировать `alt`, `size`, `contentType`.
- Критерии приемки:
  - `БАЗА` зеленая, `npm run build` проходит.
  - При запущенном сервере `curl -s http://localhost:3000/ | grep -c 'property="og:image"'` печатает число больше 0, и `curl -s -o /dev/null -w "%{http_code} %{content_type}" http://localhost:3000/opengraph-image` печатает `200 image/png`.
- Модель: haiku
- Зависимости: F-02.

### S-02. Метаданные и JSON-LD страницы товара

- Статус: DONE
- Цель: ссылка на товар из рекламы показывает фото, название и цену этого товара.
- Файлы: `src/app/(public)/product/[productSlug]/page.tsx`, `src/lib/seo.ts` (новый), `src/lib/seo.test.ts` (новый).
- Входы и выходы:
  - `seo.ts` (чистые функции): `truncateDescription(text, max = 160)` (обрезка по границе слова, многоточие тремя точками, схлопывание пробелов и переносов); `buildProductDescription({ name, seoDescription, description })` - `seoDescription`, иначе `description`, иначе "`<name>` - жіноче взуття La Mia Fortuna Shoes. Натуральна шкіра, власне виробництво, доставка Новою Поштою."; `buildProductJsonLd({ name, description, slug, sku, images, price, inStock, siteUrl })` - объект schema.org `Product` с `offers` (`priceCurrency: "UAH"`, `availability` InStock/OutOfStock, `url`).
  - Страница: запрос товара обернуть в `cache()` из `react`, чтобы `generateMetadata` и страница не ходили в БД дважды. `generateMetadata`: `title: product.name`, `description`, `alternates.canonical: /product/<slug>`, `openGraph: { title, description, url, images: [первое фото] }` (если фото нет, поле `images` не задавать, сработает картинка по умолчанию), `other: { "product:price:amount": цена со скидкой если есть, "product:price:currency": "UAH" }`. Товар не найден - вернуть `{}`.
  - В разметку страницы добавить `<script type="application/ld+json">` с результатом `buildProductJsonLd` (`inStock` = есть вариант со `stock > 0`).
- Критерии приемки:
  - `npm test` зеленый (тесты `truncateDescription`, `buildProductDescription`, `buildProductJsonLd`).
  - `БАЗА` зеленая, `npm run build` проходит.
  - При запущенном сервере и существующем товаре `curl -s http://localhost:3000/product/<slug> | grep -o "application/ld+json\|product:price:amount" | wc -l` печатает 2 или больше (HTML однострочный, `grep -c` всегда дает 1).
- Модель: sonnet
- Зависимости: S-01, C-01, F-01.

### S-03. Метаданные остальных страниц

- Статус: DONE
- Цель: у каждой страницы свой заголовок, служебные страницы закрыты от индексации.
- Файлы: `src/app/(public)/catalog/[categorySlug]/page.tsx`, `src/app/(public)/catalog/page.tsx`, `src/app/(public)/search/page.tsx`, страницы `about`, `delivery`, `returns`, `contacts`, `privacy`, `size-guide`, `oferta` (`page.tsx` в `src/app/(public)/`), новые `src/app/(public)/cart/layout.tsx`, `src/app/(public)/checkout/layout.tsx`, `src/app/(public)/thank-you/layout.tsx`.
- Входы и выходы:
  - Категория: `generateMetadata` через существующую `findCategoryBySlug`: `title: category.name`, `description: "<name> - La Mia Fortuna Shoes. Жіноче взуття з натуральної шкіри, доставка по Україні."`, `alternates.canonical: /catalog/<slug>` (без параметров фильтров).
  - `/catalog`: `title: "Каталог"`, canonical `/catalog`.
  - Статические страницы: `export const metadata` с `title` (по заголовку `h1` страницы) и canonical.
  - `/search`: `robots: { index: false }`. Новые `layout.tsx` для `cart`, `checkout`, `thank-you`: только `export const metadata = { title: ..., robots: { index: false, follow: false } }` и компонент, возвращающий `children` (страницы `cart` и `checkout` клиентские, метаданные из них экспортировать нельзя).
- Критерии приемки:
  - `БАЗА` зеленая, `npm run build` проходит.
  - При запущенном сервере `curl -s http://localhost:3000/checkout | grep -c 'name="robots" content="noindex'` печатает число больше 0.
  - `curl -s http://localhost:3000/delivery | grep -o "<title>[^<]*</title>"` выводит заголовок, отличный от заголовка главной.
- Модель: haiku
- Зависимости: S-01, C-02.

### S-04. sitemap.xml и robots.txt

- Статус: DONE
- Цель: поисковики видят товары и категории, служебные разделы закрыты.
- Файлы: `src/app/sitemap.ts` (новый), `src/app/robots.ts` (новый).
- Входы и выходы:
  - `sitemap.ts`: `export const dynamic = "force-dynamic"` (сборка не должна ходить в БД). Адреса: `/`, `/catalog`, `/about`, `/delivery`, `/returns`, `/contacts`, `/size-guide`, `/privacy`, `/oferta`; категории с `isVisible: true` (`/catalog/<slug>`); товары с `isPublished: true` (`/product/<slug>`, `lastModified: updatedAt`). Абсолютные адреса через `getSiteUrl()`. Запросы только с `select` нужных полей.
  - `robots.ts`: `allow: "/"`, `disallow: ["/admin", "/api", "/cart", "/checkout", "/thank-you", "/search"]`, `sitemap: getSiteUrl() + "/sitemap.xml"`.
- Критерии приемки:
  - `БАЗА` зеленая, `npm run build` проходит.
  - При запущенном сервере `curl -s http://localhost:3000/robots.txt | grep -c "Disallow: /admin"` печатает 1, `curl -s http://localhost:3000/sitemap.xml | grep -c "<loc>"` печатает 9 или больше.
- Модель: haiku
- Зависимости: F-02.

### S-05. Кнопка "Скопіювати посилання" в списке товаров админки

- Статус: DONE
- Цель: клиентка одним нажатием берет ссылку на товар для рекламы, сторис и переписки.
- Файлы: `src/components/admin/AdminProductsTable.tsx`, `src/app/(admin)/admin/products/page.tsx`.
- Входы и выходы: добавить поле `slug: string` в тип `AdminProductRow` и передать его из `page.tsx` (там строки собираются из товаров Prisma). В строке товара кнопка "Скопіювати посилання": копирует `window.location.origin + "/product/" + slug` через `navigator.clipboard.writeText`, на 1.5 секунды меняет подпись на "Скопійовано". Для неопубликованного товара кнопку не показывать. Slug как текст не выводить.
- Критерии приемки:
  - `grep -n "Скопіювати посилання" src/components/admin/AdminProductsTable.tsx` находит строку.
  - `npm run typecheck && npm run lint` без ошибок.
- Модель: haiku
- Зависимости: нет. Параллельная.

---

## Этап 5. Аналитика и реклама

### A-01. Ядро аналитики: сборка и отправка событий

- Статус: DONE
- Цель: одно внутреннее событие превращается в корректные параметры GA4 и Meta Pixel; логика покрыта тестами.
- Файлы: `src/lib/analytics/events.ts` (новый), `src/lib/analytics/events.test.ts` (новый), `src/lib/analytics/track.ts` (новый), `src/types/analytics.d.ts` (новый).
- Входы и выходы:
  - Типы: `AnalyticsItem = { id: string; name: string; price: number; quantity: number; variant?: string }` (`id` = slug товара). `AnalyticsEvent` = `{ name: "view_item"; item }` | `{ name: "add_to_cart"; item }` | `{ name: "begin_checkout"; items }` | `{ name: "purchase"; orderNumber: string; items; value: number }`.
  - `toGa4(event)` -> `{ name, params }`: `currency: "UAH"`, `value` (сумма `price * quantity`, для purchase переданное `value`), `items: [{ item_id, item_name, price, quantity, item_variant }]`, для purchase `transaction_id: orderNumber`.
  - `toMetaPixel(event)` -> `{ name, params, eventId? }`: имена `ViewContent`, `AddToCart`, `InitiateCheckout`, `Purchase`; `params`: `content_type: "product"`, `content_ids`, `contents: [{ id, quantity }]`, `value`, `currency: "UAH"`, `num_items` (для checkout и purchase); `eventId = orderNumber` для purchase.
  - `track(event)` (клиент): если `typeof window === "undefined"` - выход; если есть `window.gtag` - `gtag("event", name, params)`; если есть `window.fbq` - `fbq("track", name, params, eventId ? { eventID: eventId } : undefined)`. Обернуть в try/catch, исключений наружу не бросать.
  - `analytics.d.ts`: объявления `window.gtag`, `window.fbq`, `window.dataLayer`.
- Критерии приемки:
  - `npm test` зеленый: тесты на все 4 события для обоих преобразований (суммы, валюта, идентификаторы, `eventId`).
  - `БАЗА` зеленая.
- Модель: sonnet
- Зависимости: F-01.

### A-02. Загрузка GA4 и Meta Pixel, просмотры страниц

- Статус: DONE
- Цель: скрипты аналитики грузятся только в публичной части и только при заданных ID.
- Файлы: `src/components/analytics/AnalyticsScripts.tsx` (новый), `src/components/analytics/PageViewTracker.tsx` (новый), `src/app/(public)/layout.tsx`.
- Входы и выходы:
  - `AnalyticsScripts` (серверный компонент): читает `process.env.NEXT_PUBLIC_GA4_ID` и `NEXT_PUBLIC_META_PIXEL_ID`. Для каждого непустого ID рендерит `next/script` со `strategy="afterInteractive"`: GA4 - `gtag.js` и инициализация `gtag("config", id)`; Pixel - стандартный сниппет `fbq("init", id)` и `fbq("track", "PageView")`. Оба ID пустые - компонент возвращает `null`.
  - `PageViewTracker` (клиентский): по смене `usePathname()` отправляет `fbq("track", "PageView")`, пропуская первый рендер (первый просмотр уже отправил сниппет). GA4 переходы внутри сайта считает сам (enhanced measurement), вручную не дублировать.
  - `(public)/layout.tsx`: добавить оба компонента. В админский layout не добавлять.
- Критерии приемки:
  - `БАЗА` зеленая.
  - `NEXT_PUBLIC_GA4_ID=G-TEST123 NEXT_PUBLIC_META_PIXEL_ID=1234567890 npm run build` проходит, после него `grep -rl "G-TEST123" .next/server/app | head -1` находит файл. Затем `rm -rf .next`.
  - `npm run build` без этих переменных проходит, `grep -rl "googletagmanager" .next/server/app | wc -l` печатает 0. Затем `rm -rf .next`.
- Модель: sonnet
- Зависимости: A-01.

### A-03. События просмотра товара, корзины и начала оформления

- Статус: DONE
- Цель: в Pixel и GA4 уходят ViewContent, AddToCart, InitiateCheckout.
- Файлы: `src/components/analytics/TrackViewItem.tsx` (новый), `src/app/(public)/product/[productSlug]/page.tsx`, `src/components/product/ProductOptions.tsx`, `src/components/catalog/ProductCard.tsx`, `src/app/(public)/checkout/page.tsx`.
- Входы и выходы:
  - `TrackViewItem` (клиентский, рендерит `null`): принимает `item`, в `useEffect` один раз на slug вызывает `track({ name: "view_item", item })`. Вставить на страницу товара (цена = цена со скидкой, если есть; `quantity: 1`).
  - `ProductOptions.handleAddToCart` и быстрое добавление в `ProductCard`: после `addItem` вызвать `track({ name: "add_to_cart", item })` (`id` = slug товара, `variant` = "размер / цвет").
  - Чекаут: при первом показе страницы с непустой корзиной один раз `track({ name: "begin_checkout", items })` (через `useRef`-флаг, с учетом того, что корзина из localStorage появляется после гидратации).
  - Поведение и внешний вид не менять.
- Критерии приемки:
  - `grep -rn "track(" src/components/product/ProductOptions.tsx src/components/catalog/ProductCard.tsx "src/app/(public)/checkout/page.tsx" src/components/analytics/TrackViewItem.tsx | wc -l` печатает 4 или больше.
  - `БАЗА` зеленая, `npm run build` проходит.
- Модель: sonnet
- Зависимости: A-02, S-02, O-08.

### A-04. Событие покупки на странице благодарности

- Статус: DONE
- Цель: Purchase уходит один раз на заказ и только за реальный заказ.
- Файлы: `src/components/analytics/TrackPurchase.tsx` (новый), `src/app/(public)/thank-you/page.tsx`.
- Входы и выходы:
  - `TrackPurchase` (клиентский, рендерит `null`): пропсы `orderNumber`, `value`, `items`. В `useEffect`: если в localStorage есть ключ `lmf-purchase:<orderNumber>` - ничего не делать; иначе `track({ name: "purchase", ... })` и записать ключ. Доступ к localStorage в try/catch.
  - Страница: рендерить `TrackPurchase` только если сводка заказа получена и (`paymentKind === "COD"` или `paymentStatus === "PAID"`).
  - Так как скрипты Pixel/GA4 грузятся `afterInteractive`, событие может вызваться раньше их загрузки. Ожидание реализовано в `track()` (доработка A-01b: каждая система ждет свою функцию до 5 секунд, `track` возвращает `Promise<boolean>`); `TrackPurchase` пишет ключ только если `track` вернул `true`.
- Критерии приемки:
  - `БАЗА` зеленая, `npm run build` проходит.
  - `grep -n "TrackPurchase" "src/app/(public)/thank-you/page.tsx"` находит использование внутри условия по статусу оплаты.
- Модель: sonnet
- Зависимости: A-02, O-05.

### A-05. Захват UTM-меток и источника перехода

- Статус: DONE
- Цель: сайт запоминает, с какой рекламы пришел покупатель.
- Файлы: `src/lib/analytics/attribution.ts` (новый), `src/lib/analytics/attribution.test.ts` (новый), `src/components/analytics/AttributionCapture.tsx` (новый), `src/app/(public)/layout.tsx`.
- Входы и выходы:
  - Тип `Attribution = { utm_source?, utm_medium?, utm_campaign?, utm_content?, utm_term?, fbclid?, landing?: string, referrer?: string, capturedAt: string }` (все строки, каждая обрезается до 200 символов).
  - `parseAttribution(search: string, referrer: string, pathname: string, now: Date): Attribution | null` - чистая функция. Возвращает объект, если в `search` есть хотя бы одна `utm_*` или `fbclid`. Если меток нет, но хост `referrer` содержит `instagram.` или `facebook.` - `{ utm_source: "instagram" | "facebook", utm_medium: "referral", ... }`. Иначе `null`. `landing` = `pathname`, `referrer` = только хост.
  - `mergeAttribution(existing: Attribution | null, incoming: Attribution | null, now: Date): Attribution | null` - новое непустое значение заменяет старое; старое сохраняется, если нового нет и ему меньше 30 дней; иначе `null`.
  - `readAttribution()` / `writeAttribution()` - localStorage, ключ `lmf-attribution`, try/catch.
  - `AttributionCapture` (клиентский, `null`): один раз при загрузке читает `window.location` и `document.referrer`, сливает и сохраняет. Подключить в `(public)/layout.tsx`.
  - Уточнение после ревью: переход из Instagram/Facebook без меток (источник только из реферера) НЕ затирает свежие (младше 30 дней) настоящие метки (fbclid, utm_campaign/content/term или utm_medium не равный referral). Хосты реферера сравниваются строго (`instagram.com`, `facebook.com`, `fb.com` и их поддомены).
- Критерии приемки:
  - `npm test` зеленый: метки из строки запроса, только `fbclid`, реферер Instagram без меток, прямой заход (`null`), замена старого значения новым, истечение через 30 дней, обрезка длинных значений.
  - `БАЗА` зеленая.
- Модель: sonnet
- Зависимости: A-02.

### A-06. Сохранение источника в заказ

- Статус: DONE
- Цель: в каждом заказе хранится, откуда пришел покупатель.
- Файлы: `prisma/schema.prisma`, новая папка миграции в `prisma/migrations/`, `src/lib/checkout-schema.ts`, `src/lib/checkout-schema.test.ts`, `src/app/api/orders/route.ts`, `src/app/(public)/checkout/page.tsx`.
- Входы и выходы:
  - Схема: в модель `Order` добавить `attribution Json?`. Миграция только добавляющая: `npx prisma migrate dev --name add_order_attribution`. Если Prisma предлагает сброс базы или предупреждает о потере данных - остановиться и сообщить (правило 2).
  - `createOrderSchema`: необязательное поле `attribution` - объект со строковыми необязательными полями из типа `Attribution` (каждое `max(200)`), лишние ключи отбрасываются.
  - Чекаут: при отправке добавить в тело `attribution: readAttribution() ?? undefined`.
  - Роут: сохранить `attribution` в заказ (если есть).
- Критерии приемки:
  - `npx prisma validate` без ошибок; `git status --short prisma/migrations` показывает одну новую папку, в ее `migration.sql` только `ALTER TABLE "Order" ADD COLUMN "attribution" JSONB;`.
  - `npm test` зеленый (тест схемы: объект с метками проходит, лишний ключ отбрасывается, строка длиннее 200 символов: атрибуция отбрасывается целиком, сам заказ остается валидным).
  - `БАЗА` зеленая.
- Модель: sonnet
- Зависимости: A-05, A-03, O-08.

### A-07. Источник заказа в админке и в Telegram

- Статус: DONE
- Цель: клиентка видит, какая реклама принесла заказ.
- Файлы: `src/app/(admin)/admin/orders/[id]/page.tsx`, `src/lib/notify/telegram.ts`, `src/lib/notify/telegram.test.ts`.
- Входы и выходы:
  - Чистая функция `formatAttribution(attribution: unknown): string | null` в `telegram.ts`: строка вида "instagram / paid / назва_кампанії" из `utm_source`, `utm_medium`, `utm_campaign` (пропуская пустые); если есть только `fbclid` - "Реклама Meta"; если данных нет - `null`.
  - Карточка заказа в админке: строка "Звідки прийшов покупець: ..." (если `null` - "Прямий перехід або невідомо"). Сырые ключи UTM не показывать.
  - `formatNewOrderMessage`: добавить строку "Джерело: ..." если `formatAttribution` вернула не `null`.
- Критерии приемки:
  - `npm test` зеленый (тесты `formatAttribution`: полный набор, только источник, только `fbclid`, пусто, не объект).
  - `БАЗА` зеленая.
- Модель: haiku
- Зависимости: A-06, O-06.

---

## Этап 6. Скорость на мобильном

### P-01. Сжатие фото в браузере при загрузке в админке

- Статус: DONE
- Цель: фото с телефона (до 5 МБ) попадают в хранилище уже уменьшенными, сайт и загрузка в админке быстрее.
- Файлы: `src/lib/admin/compress-image.ts` (новый), `src/lib/admin/compress-image.test.ts` (новый), `src/components/admin/ProductForm.tsx`, `src/components/admin/HomepageSettingsForm.tsx`.
- Входы и выходы:
  - `computeTargetSize(width, height, maxSide = 1600): { width; height }` - чистая функция (пропорции сохраняются, маленькие картинки не увеличиваются, результат целый).
  - `compressImage(file: File): Promise<File>` (только браузер): для `image/jpeg`, `image/png`, `image/webp` декодировать (`createImageBitmap` с `imageOrientation: "from-image"`), нарисовать на canvas с размером из `computeTargetSize`, получить `toBlob("image/webp", 0.82)`; если тип результата не `image/webp` (Safari) - повторить как `image/jpeg` с качеством 0.85. Вернуть новый `File` с верным расширением. Если результат не меньше исходного или произошла любая ошибка - вернуть исходный файл.
  - В обеих формах вызывать `compressImage` перед отправкой файла на `/api/admin/upload`. Интерфейс формы не менять (никаких новых полей и настроек).
- Критерии приемки:
  - `npm test` зеленый (тесты `computeTargetSize`: альбомная, портретная, маленькая, квадратная).
  - `grep -n "compressImage" src/components/admin/ProductForm.tsx src/components/admin/HomepageSettingsForm.tsx` находит использование в обоих файлах.
  - `БАЗА` зеленая.
- Модель: sonnet
- Зависимости: F-01.

### P-02. next/image для публичных картинок

- Статус: DONE
- Цель: телефон получает картинку нужного размера, а не оригинал.
- Файлы: `src/lib/image.ts` (новый), `src/lib/image.test.ts` (новый), `src/components/catalog/ProductCard.tsx`, `src/components/product/ProductGallery.tsx`, `src/components/home/Hero.tsx`, `src/components/catalog/CategoryGrid.tsx`, `src/app/(public)/page.tsx`.
- Входы и выходы:
  - `isOptimizableImage(url: string): boolean` - `true`, если URL https и хост заканчивается на `.supabase.co`, иначе `false` (невалидный URL - `false`).
  - Заменить `<img>` на `next/image` с `fill` (родитель `relative`, классы `object-cover` сохранить) и `unoptimized={!isOptimizableImage(src)}`.
  - `sizes`: карточка товара `(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw`; главное фото галереи `(max-width: 768px) 100vw, 50vw` и `priority`; миниатюры галереи `80px`; баннер `(max-width: 768px) 100vw, 50vw` и `priority`; плитки категорий `(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw`.
  - Корзину, чекаут и админку не трогать. Верстку и анимации при наведении сохранить.
- Критерии приемки:
  - `npm run lint 2>&1 | grep -c "no-img-element"` печатает 0 для перечисленных файлов (предупреждения в других файлах допустимы).
  - `npm test` зеленый (тесты `isOptimizableImage`).
  - `БАЗА` зеленая, `npm run build` проходит.
- Модель: sonnet
- Зависимости: F-03, A-03, C-03.

### P-03. Кэширование публичных чтений (условная)

- Статус: НЕ НУЖНА (2026-11-26: замер на fortuna-shoes.com.ua, TTFB страницы товара 0.30-0.66 с, главной 0.24-0.30 с, порог 800 мс не превышен; вернуться, если после наполнения каталога TTFB вырастет)
- Цель: страница товара и главная не ходят в БД на каждый просмотр.
- Файлы: `src/lib/public-data.ts` (новый), `src/lib/site-settings.ts`, `src/components/layout/Header.tsx`, `src/app/(public)/product/[productSlug]/page.tsx`, `src/app/(public)/page.tsx`, `src/app/api/admin/products/route.ts`, `src/app/api/admin/products/[id]/route.ts`, `src/app/api/admin/settings/route.ts`, `src/app/api/admin/import/route.ts`.
- Входы и выходы:
  - По образцу `findCategoryBySlug` в `src/lib/catalog.ts` обернуть в `unstable_cache`: товар по slug (тег `products`, 300 секунд), данные главной (теги `products`, `categories`, `settings`, 300 секунд), настройки сайта (тег `settings`), категории шапки (тег `categories`).
  - Кэшируемые функции возвращают только простые значения: `Decimal` привести к `number`, `Date` к строке ISO (кэш сериализует в JSON).
  - Во всех админских мутациях товаров и импорта вызвать `revalidateTag("products")`, в настройках `revalidateTag("settings")`.
  - `force-dynamic` на страницах оставить (страницы рендерятся на запрос, но без похода в БД).
- Критерии приемки:
  - `БАЗА` зеленая, `npm run build` проходит.
  - `grep -c "revalidateTag(\"products\")" src/app/api/admin/products/route.ts "src/app/api/admin/products/[id]/route.ts" src/app/api/admin/import/route.ts` показывает не меньше 1 для каждого файла.
  - Ручная проверка оркестратором: изменить цену товара в админке, обновить страницу товара, цена новая.
- Модель: sonnet
- Зависимости: P-02, S-02, Q-03.

---

## Этап 7. Документация, тесты, приемка

### D-01. Гайд по админке для клиентки

- Статус: DONE
- Цель: клиентка может сама вести магазин по короткой инструкции.
- Файлы: `docs/admin-guide.md` (новый).
- Входы и выходы: прочитать `src/app/(admin)/admin/**` и `src/components/admin/**`, описать простым языком на украинском, без технических слов: вход; добавление товара (название, цена, фото перетаскиванием, размеры "є/немає", цвета, "Показувати на сайті", "Новинка", "Розпродаж", показ на главной); категории; цвета; главная страница (баннер, сезонная коллекция); заказы (статусы, ввод ТТН, ручная отметка оплаты); кнопка "Скопіювати посилання" и как вставлять ссылку в рекламу и сторис; что делать, если пришло сообщение о заказе в Telegram. Описывать только то, что реально есть в коде. Разделы, скрытые из меню, не описывать.
- Критерии приемки:
  - `test -s docs/admin-guide.md` завершается с кодом 0.
  - Каждый пункт меню из `src/app/(admin)/admin/layout.tsx` упомянут в гайде: проверка `grep` по подписям пунктов.
  - В файле нет длинных тире: `grep -c $'\xe2\x80\x94' docs/admin-guide.md` печатает 0.
- Модель: sonnet
- Зависимости: F-06, S-05, P-01, A-07.

### D-02. Актуализация документации запуска

- Статус: DONE
- Цель: чек-листы и описание проекта соответствуют коду.
- Файлы: `DEPLOY-CHECKLIST.md`, `CREDENTIALS.md`, `README.md`, `CLAUDE.md`.
- Входы и выходы:
  - `DEPLOY-CHECKLIST.md`: отметить выполненное из раздела 2; добавить переменные `NEXT_PUBLIC_ONLINE_PAYMENT_ENABLED`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `NEXT_PUBLIC_GA4_ID`, `NEXT_PUBLIC_META_PIXEL_ID`; `&connection_limit=1` для `DATABASE_URL`; шаги `npm run check:env -- --prod`, `npm run prisma:deploy`, `BASE_URL=https://<домен> npm run smoke`; уточнить, что вебхук Monobank в кабинете настраивать не нужно (адрес передается в счете, важен верный `NEXT_PUBLIC_SITE_URL`); правило rate limit в Vercel Firewall для `/api/orders` и `/api/admin/login`; Preview-окружение Vercel использует dev-БД.
  - `CREDENTIALS.md`: разделы "Telegram-бот" (создать через @BotFather, добавить бота в чат, получить `chat_id`), "GA4" (где взять Measurement ID), "Meta Pixel" (где взять ID пикселя).
  - `README.md`: заменить описание шаблона на описание этого проекта (без личного кабинета, без NextAuth), команды, ссылки на `docs/`.
  - `CLAUDE.md`: исправить описание `prisma/seed.ts` (только добавляет, ничего не удаляет, демо-товаров нет); в разделе про GA4/Pixel указать `src/lib/analytics/`; добавить `npm test`, `npm run smoke`, `npm run check:env` в команды. Раздел "Рабочий процесс" не менять.
- Критерии приемки:
  - `grep -c "очищує й пересоздає" CLAUDE.md` печатает 0; `grep -c "NextAuth" README.md` печатает 0.
  - `grep -c "TELEGRAM_BOT_TOKEN" DEPLOY-CHECKLIST.md CREDENTIALS.md` показывает не меньше 1 для каждого файла.
  - `grep -c $'\xe2\x80\x94' README.md` печатает 0 (в новых текстах длинных тире нет).
- Модель: haiku
- Зависимости: F-03, F-04, O-06, O-08, A-06, Q-01.

### Q-01. Дымовой скрипт

- Статус: DONE
- Цель: одной командой проверить, что развернутый сайт жив и закрыт где надо. Скрипт ничего не пишет в БД.
- Файлы: `scripts/smoke.mjs` (новый), `package.json`.
- Входы и выходы:
  - `package.json`: `"smoke": "node scripts/smoke.mjs"`. Адрес из `BASE_URL` (по умолчанию `http://localhost:3000`).
  - Проверки (каждая печатает OK/FAIL, в конце итог, код 1 при любом FAIL): `GET /`, `/catalog`, `/delivery`, `/oferta`, `/privacy`, `/size-guide` -> 200; `/robots.txt` содержит `Disallow: /admin`; `/sitemap.xml` -> 200 и содержит `<loc>`; если в sitemap есть адрес `/product/`, первый такой адрес -> 200 и содержит `og:image`; `/product/takogo-tovaru-nemaie` -> 404; `GET /admin` без cookie -> редирект на `/admin/login` (`redirect: "manual"`, статус 307 или 308); `GET /api/admin/orders` -> 401; `POST /api/orders` с телом `{}` -> 400; `POST /api/payments/monobank/webhook` без заголовка `X-Sign` -> 400; `POST /api/payments/liqpay/callback` с пустой формой -> 400; заголовок `x-content-type-options: nosniff` на `/`.
  - Без зависимостей, только встроенный `fetch`.
- Критерии приемки:
  - При запущенном локальном сервере `npm run smoke` завершается с кодом 0.
  - `BASE_URL=http://localhost:9 npm run smoke; echo $?` печатает `1` (скрипт не падает с необработанным исключением, а сообщает FAIL).
  - `БАЗА` зеленая.
- Модель: sonnet
- Зависимости: F-04, O-07, O-05, S-04, C-02, F-03.

### Q-02. Чек-лист ручной приемки

- Статус: DONE
- Цель: владелец проходит полный путь покупки по списку, не придумывая сценарии сам.
- Файлы: `docs/acceptance.md` (новый).
- Входы и выходы: чек-лист с отметками, на русском, шаги для телефона. Разделы: (1) админка: вход, товар с фото и размерами, проверка в каталоге, поиске, на главной, кнопка копирования ссылки; (2) покупка наложенным платежом: корзина, чекаут, автокомплит Новой Почты, страница благодарности, заказ в админке, сообщение в Telegram; (3) покупка картой на тестовом токене Monobank: оплата, возврат на сайт, статус "Оплату отримано", второе сообщение в Telegram, статус в админке; закрыть вкладку до возврата на сайт и убедиться, что статус обновился вебхуком; (4) недоступный размер: отметить размер "немає", попытаться оформить из старой корзины, увидеть понятную ошибку; (5) ссылка из Instagram: отправить себе ссылку на товар в директ, открыть во встроенном браузере, проверить превью, скорость, добавление в корзину, оформление; (6) аналитика: Meta Pixel Helper или "Тестирование событий" в Events Manager и DebugView в GA4 показывают 4 события, Purchase один раз после обновления страницы; ссылка с `?utm_source=instagram&utm_medium=paid&utm_campaign=test` дает источник в карточке заказа; (7) скорость: PageSpeed Insights (мобильный) для главной и страницы товара, записать LCP и TTFB; (8) превью ссылок в Telegram и Viber; (9) юридическое: нет плашек-заглушек, оферта и политика открываются из футера и чекаута.
- Критерии приемки:
  - `test -s docs/acceptance.md` завершается с кодом 0; `grep -c "\[ \]" docs/acceptance.md` печатает 25 или больше.
  - `grep -c $'\xe2\x80\x94' docs/acceptance.md` печатает 0.
- Модель: haiku
- Зависимости: A-04, A-07, O-06.

### Q-03. Финальная проверка перед запуском

- Статус: DONE (2026-11-23: все проверки зеленые; заглушки остаются на 7 страницах до получения контента, запуск рекламы заблокирован ими)
- Цель: зафиксировать, что код готов к передаче клиентке.
- Файлы: нет (только запуск команд и отчет; исправления оформляются отдельными задачами).
- Входы и выходы: выполнить по порядку и вернуть отчет с результатом каждой команды: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` (затем `rm -rf .next`), `npm run check:env`, запуск сервера и `npm run smoke`, `grep -rln "PlaceholderNotice" "src/app/(public)"` (список страниц с заглушками), `git status --short` (нет незакоммиченных секретов, `.env` не в индексе). Замеры скорости и ручной чек-лист `docs/acceptance.md` проходит человек на временном адресе Vercel; результат TTFB определяет, нужна ли P-03.
- Критерии приемки: все команды завершились с кодом 0; список страниц с `PlaceholderNotice` пуст либо совпадает со списком, по которому контент еще не получен (тогда запуск рекламы блокируется, см. ниже).
- Модель: haiku
- Зависимости: все задачи этапов 1-5, P-01, P-02, D-01, D-02, Q-01, Q-02.

---

## Этап 8. Захист чекауту від фейкових замовлень

Обоснование: `docs/architecture.md`, раздел 5.9. Задачи этапа 8 не зависят от задач этапов 1-7 (все нужные из них выполнены).

Общее для всех задач этапа:

- `ТИРЕ` = `(git diff -U0 HEAD | grep '^+'; git ls-files -o --exclude-standard -z | xargs -0 cat) | grep -c -e $'\xe2\x80\x94' -e $'\xe2\x80\x93'` печатает `0` (в добавленных строках и новых файлах нет длинных тире).
- Тексты для покупателя и клиентки на украинском. Тексты ошибок для покупателя берутся только из `src/lib/checkout-errors.ts` (AS-03), не дублируются в других файлах.
- Канонический вид номера: `380XXXXXXXXX` (12 цифр). В `Order.phone` новых заказов пишется `+380XXXXXXXXX`, в `BlockedPhone.phone` пишется `380XXXXXXXXX`.
- Тестовые ключи Cloudflare Turnstile для локальной проверки (публичные, из документации Cloudflare): site key `1x00000000000000000000AA` (всегда проходит), secret `1x0000000000000000000000000000000AA` (всегда проходит), secret `2x0000000000000000000000000000000AA` (всегда отказ). В `.env` не коммитить, задавать в командной строке.

### AS-01. Нормализация и проверка украинского мобильного номера

- Статус: DONE
- Цель: любой вариант записи одного номера (`+380`, `380`, `80`, `0`, с пробелами и скобками) превращается в один канонический вид; не мобильные и не украинские номера отклоняются.
- Файлы: `src/lib/phone.ts` (новый), `src/lib/phone.test.ts` (новый).
- Входы и выходы:
  - `export const UA_MOBILE_CODES = ["39", "50", "63", "66", "67", "68", "73", "75", "77", "91", "92", "93", "94", "95", "96", "97", "98", "99"] as const` (код оператора без ведущего 0; комментарий: список дополняется здесь, если появится новый код).
  - `normalizeUaPhone(input: string): string | null`: убрать пробелы, `-`, `(`, `)`, `.`; допустимые формы после очистки: `+380XXXXXXXXX`, `380XXXXXXXXX`, `80XXXXXXXXX`, `0XXXXXXXXX` (X - цифры); любой другой символ или длина -> `null`; первые 2 цифры после `0` должны быть в `UA_MOBILE_CODES`, иначе `null`. Результат `380` + 9 цифр.
  - `phoneLookupVariants(normalized: string): string[]` -> `["380XXXXXXXXX", "+380XXXXXXXXX", "0XXXXXXXXX"]` (для поиска старых заказов, где номер сохранен как ввел покупатель).
  - `formatUaPhone(normalized: string): string` -> `"+380 50 123 45 67"` (для показа в админке).
  - Модуль без импортов из сервера и БД (используется и в браузере).
- Критерии приемки:
  - `npm test` зеленый; тесты: `0501234567`, `+380501234567`, `380501234567`, `80501234567`, `+38 (050) 123-45-67` дают `380501234567`; городской `0577001122` (код 57), польский `+48501234567`, буквы, 9 и 11 цифр после `0` дают `null`; каждый код из `UA_MOBILE_CODES` проходит; `phoneLookupVariants` и `formatUaPhone` на примере.
  - `БАЗА` зеленая, `ТИРЕ` печатает 0.
- Модель: sonnet
- Зависимости: нет. Параллельная.

### AS-02. Строгая схема полей чекаута

- Статус: DONE
- Цель: мусорные и ботовые данные отсекаются одной схемой Zod и на клиенте, и на сервере.
- Файлы: `src/lib/checkout-schema.ts`, `src/lib/checkout-schema.test.ts`.
- Входы и выходы:
  - `customerName`: перед проверкой `trim`, схлопнуть пробелы, апострофы `’`, `ʼ`, `` ` `` заменить на `'`. Максимум 60 символов. 2 или 3 слова через пробел; слово: буквы `A-Za-zА-Яа-яЁёҐґЄєІіЇї`, внутри слова допускаются `'` и `-` между буквами (`О'Коннор`, `Анна-Марія`), длина слова от 2 до 30. Ошибка: "Вкажіть ім'я та прізвище, наприклад: Марія Іваненко". Регулярное выражение вынести в константу с комментарием.
  - `phone`: `trim`, `max(20)`, затем `transform` через `normalizeUaPhone` (AS-01); `null` -> ошибка "Вкажіть український мобільний номер, наприклад 050 123 45 67". Выход схемы: `380XXXXXXXXX`.
  - `email`: необязательный или `""`, `max(100)`, `.email("Некоректний email")`.
  - `shippingCity` `min(2).max(100)`, `shippingWarehouse` `min(1).max(200)`. `shippingCityRef` и `shippingWarehouseRef`: GUID `/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i`, ошибки прежние ("Оберіть місто зі списку", "Оберіть відділення зі списку").
  - `comment`: необязательный, `max(500, "Коментар до 500 символів")`.
  - Экспортировать оба типа: `CheckoutFormInput = z.input<typeof checkoutFormSchema>` (состояние формы) и `CheckoutFormValues = z.output<...>`.
  - `createOrderSchema` дополнительно: `website: z.string().max(200).optional()` (поле-ловушка), `fillMs: z.number().int().min(0).max(86_400_000).optional()`, `turnstileToken: z.string().max(4096).optional()`. Остальное (`items`, `attribution`) без изменений.
  - Обновить существующие тесты под новые правила (имя из одного слова теперь ошибка).
- Критерии приемки:
  - `npm test` зеленый; новые тесты: имя "Марія Іваненко", "Анна-Марія О'Коннор", "Olena Kovalenko", "Наталья Сергеевна Мельникова" проходят; "Марія", "asdf", "Марія 123", "М І", четыре слова, 61 символ не проходят; `’` нормализуется в `'`; телефон `+38 050 123 45 67` дает `380501234567`, городской номер отклоняется; Ref не GUID отклоняется; комментарий 501 символ отклоняется; `website`, `fillMs`, `turnstileToken` принимаются и не обязательны.
  - `БАЗА` зеленая, `ТИРЕ` печатает 0.
- Модель: sonnet
- Зависимости: AS-01.

### AS-03. Политика наложенного платежа и тексты отказов

- Статус: DONE
- Цель: правила лимитов COD и все тексты отказов для покупателя лежат в чистых функциях с тестами.
- Файлы: `src/lib/orders/cod-policy.ts` (новый), `src/lib/orders/cod-policy.test.ts` (новый), `src/lib/checkout-errors.ts` (новый), `src/lib/checkout-errors.test.ts` (новый).
- Входы и выходы:
  - `cod-policy.ts`: `COD_MAX_PAIRS = 3`, `COD_MAX_PENDING_PER_PHONE = 2`, `COD_WINDOW_MS = 24 * 60 * 60 * 1000`. `countPairs(items: { quantity: number }[]): number`. `evaluateCod({ pairs, pendingCodOrders, isBlocked }): { allowed: true } | { allowed: false; reason: "BLOCKED" | "PHONE_LIMIT" | "TOO_MANY_PAIRS" }`. Приоритет причин: `BLOCKED`, затем `PHONE_LIMIT` (`pendingCodOrders >= COD_MAX_PENDING_PER_PHONE`), затем `TOO_MANY_PAIRS` (`pairs > COD_MAX_PAIRS`).
  - `checkout-errors.ts` (без импортов из сервера, используется роутом и чекаутом): `CHECKOUT_ERROR_CODES = { COD_UNAVAILABLE, COD_TOO_MANY_PAIRS, CHECK_FAILED, ADDRESS_INVALID }` (значения равны ключам). `codReasonToCode(reason)`: `BLOCKED` и `PHONE_LIMIT` -> `COD_UNAVAILABLE` (одинаково, чтобы не раскрывать, что сработало), `TOO_MANY_PAIRS` -> `COD_TOO_MANY_PAIRS`. `getCheckoutErrorMessage(code, { onlineEnabled: boolean }): string`, тексты дословно:
    - `COD_UNAVAILABLE`, карта включена: "Для цього замовлення доступна лише оплата карткою онлайн. Оберіть її або напишіть нам у Telegram чи Viber, і ми допоможемо оформити замовлення."
    - `COD_UNAVAILABLE`, карта выключена: "На жаль, зараз не вдалося оформити це замовлення на сайті. Напишіть нам у Telegram чи Viber або зателефонуйте, і ми оформимо його для вас."
    - `COD_TOO_MANY_PAIRS`, карта включена: "Накладеним платежем можна замовити до 3 пар. Оберіть оплату карткою онлайн або напишіть нам у Telegram чи Viber, і ми оформимо більше замовлення."
    - `COD_TOO_MANY_PAIRS`, карта выключена: "На сайті можна оформити до 3 пар в одному замовленні. Щоб замовити більше, напишіть нам у Telegram чи Viber, і ми оформимо замовлення для вас."
    - `CHECK_FAILED` (оба случая): "Не вдалося оформити замовлення. Оновіть сторінку і спробуйте ще раз. Якщо не вийде, напишіть нам у Telegram чи Viber."
    - `ADDRESS_INVALID` (оба случая): "Не вдалося знайти вибране відділення. Оберіть місто і відділення зі списку ще раз."
  - Число 3 в текстах подставлять из `COD_MAX_PAIRS` (импорт из `cod-policy.ts` допустим, он тоже чистый).
- Критерии приемки:
  - `npm test` зеленый; тесты: 0 и 1 заказ разрешено, 2 запрещено (`PHONE_LIMIT`); 3 пары разрешено, 4 запрещено; блокировка важнее остальных причин; `BLOCKED` и `PHONE_LIMIT` дают одинаковый код и текст; у каждого кода есть непустой текст для обоих значений `onlineEnabled`; тексты не содержат слов "заблок", "ліміт", "бот".
  - `grep -n "prisma\|next/" src/lib/orders/cod-policy.ts src/lib/checkout-errors.ts` ничего не выводит.
  - `БАЗА` зеленая, `ТИРЕ` печатает 0.
- Модель: sonnet
- Зависимости: нет. Параллельная.

### AS-04. Проверка города и отделения через API Новой Почты

- Статус: DONE
- Цель: сервер убеждается, что отделение существует и принадлежит выбранному городу, и не блокирует продажи, если НП не отвечает.
- Файлы: `src/lib/delivery/nova-poshta.ts`, `src/lib/delivery/nova-poshta.test.ts` (новый).
- Входы и выходы:
  - `callNovaPoshta` принимает необязательный `signal` и передает его в `fetch`. Поведение существующих функций не менять.
  - `export type AddressCheck = "valid" | "invalid" | "unavailable"`.
  - `verifyNovaPoshtaAddress(cityRef: string, warehouseRef: string, options?: { timeoutMs?: number }): Promise<AddressCheck>` (по умолчанию 3000 мс, `AbortSignal.timeout`). Никогда не бросает исключение.
  - Запрос `AddressGeneral.getWarehouses` с `{ Ref: warehouseRef, CityRef: cityRef, Limit: "50" }`. Из ответа читать `Ref` и `CityRef` каждой записи.
  - Решение вынести в чистую функцию `decideAddressCheck(response, cityRef, warehouseRef): AddressCheck`:
    - есть запись с `Ref === warehouseRef` и `CityRef === cityRef` -> `valid`;
    - есть запись с `Ref === warehouseRef`, но другой `CityRef` -> `invalid`;
    - `success: true` и пустой `data` -> `invalid`;
    - `success: true`, записи есть, но нужного `Ref` среди них нет (фильтр не сработал) -> `unavailable` (не блокируем честного покупателя);
    - `success: false` -> `unavailable`.
  - Нет `NOVA_POSHTA_API_KEY`, ошибка сети, таймаут, HTTP не 2xx, невалидный JSON -> `unavailable` (`console.error` без персональных данных).
  - Исполнитель один раз проверяет вручную на реальном ключе, что `getWarehouses` фильтрует по `Ref` (запрос с Ref реального отделения возвращает ровно его); результат написать в отчете. Если фильтр не работает, остановиться и сообщить оркестратору, не придумывая обход.
- Критерии приемки:
  - `npm test` зеленый, сеть подменена `vi.stubGlobal("fetch", ...)`: valid; отделение другого города (`invalid`); пустой ответ (`invalid`); записи без нужного Ref (`unavailable`); `success: false`; HTTP 500; `fetch` бросает (имитация таймаута); нет ключа (`fetch` не вызывается, `unavailable`). Плюс тесты `decideAddressCheck` напрямую.
  - `БАЗА` зеленая, `ТИРЕ` печатает 0.
- Модель: sonnet
- Зависимости: нет. Параллельная.

### AS-05. Серверная проверка токена Cloudflare Turnstile

- Статус: DONE
- Цель: сервер проверяет токен Turnstile; без ключа функция выключена, сбой Cloudflare не ломает продажи.
- Файлы: `src/lib/antibot/turnstile.ts` (новый), `src/lib/antibot/turnstile.test.ts` (новый).
- Входы и выходы:
  - `isTurnstileEnabled(): boolean` - непустой `process.env.TURNSTILE_SECRET_KEY`.
  - `export type TurnstileResult = "ok" | "failed" | "unavailable" | "disabled"`.
  - `verifyTurnstileToken(token: string | undefined, remoteIp: string | null, options?: { timeoutMs?: number }): Promise<TurnstileResult>` (по умолчанию 4000 мс). Никогда не бросает.
    - Выключено -> `disabled`, `fetch` не вызывается.
    - Пустой или отсутствующий токен -> `failed`, `fetch` не вызывается.
    - `POST https://challenges.cloudflare.com/turnstile/v0/siteverify`, тело `URLSearchParams`: `secret`, `response`, `remoteip` (только если IP задан и не `"unknown"`).
    - Ответ `success: true` -> `ok`; `success: false` -> `failed`; HTTP не 2xx, ошибка сети, таймаут, невалидный JSON -> `unavailable` (`console.error`, секрет и токен не логировать).
- Критерии приемки:
  - `npm test` зеленый, `fetch` подменен: все пять исходов; тело запроса содержит `secret` и `response`; `remoteip` не передается при `"unknown"`.
  - `БАЗА` зеленая, `ТИРЕ` печатает 0.
- Модель: sonnet
- Зависимости: нет. Параллельная.

### AS-06. Поле-ловушка и минимальное время заполнения

- Статус: DONE
- Цель: простые боты отсекаются без участия покупателя.
- Файлы: `src/lib/antibot/form-guard.ts` (новый), `src/lib/antibot/form-guard.test.ts` (новый).
- Входы и выходы:
  - `MIN_FILL_MS = 4000`.
  - `checkFormGuard({ honeypot?: string; fillMs?: number }): { ok: true } | { ok: false; reason: "HONEYPOT" | "TOO_FAST" }`. Непустой после `trim` `honeypot` -> `HONEYPOT`; `fillMs` отсутствует или меньше `MIN_FILL_MS` -> `TOO_FAST`. Ловушка проверяется первой.
- Критерии приемки:
  - `npm test` зеленый: пустая ловушка и 5000 мс проходят; ловушка `"x"`; пробелы в ловушке не считаются заполнением; 3999 мс; `fillMs` отсутствует.
  - `БАЗА` зеленая, `ТИРЕ` печатает 0.
- Модель: haiku
- Зависимости: нет. Параллельная.

### AS-07. Схема БД: черный список номеров и флаг непроверенного адреса

- Статус: DONE
- Цель: в БД есть таблица заблокированных номеров и отметка заказа, адрес которого НП не подтвердила.
- Файлы: `prisma/schema.prisma`, `prisma/migrations/20261123180000_add_checkout_antifraud/migration.sql` (новый).
- Входы и выходы:
  - `schema.prisma`: в `Order` добавить `addressUnverified Boolean @default(false)` с комментарием (НП не ответила при оформлении, адрес уточняется звонком). Новая модель с комментарием (номера, с которых наложенный платеж недоступен):
    `model BlockedPhone { id String @id @default(cuid()); phone String @unique (380XXXXXXXXX); reason String?; createdAt DateTime @default(now()) }`.
  - `migration.sql` пишется руками (как `20261123120000_add_order_attribution`), `prisma migrate dev` НЕ запускать. Содержимое ровно: `ALTER TABLE "Order" ADD COLUMN "addressUnverified" BOOLEAN NOT NULL DEFAULT false;`, `CREATE TABLE "BlockedPhone"` с колонками `"id" TEXT NOT NULL`, `"phone" TEXT NOT NULL`, `"reason" TEXT`, `"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP`, `CONSTRAINT "BlockedPhone_pkey" PRIMARY KEY ("id")`, и `CREATE UNIQUE INDEX "BlockedPhone_phone_key" ON "BlockedPhone"("phone");`.
  - `npx prisma generate` выполнить. Миграцию на БД исполнитель не накатывает: это делает оркестратор после подтверждения владельца, что бэкап сделан (`npm run prisma:deploy`), затем проверка `npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --script` печатает пустую миграцию.
- Критерии приемки:
  - `npx prisma validate` без ошибок, `npx prisma generate` без ошибок.
  - `grep -ci "drop\|delete\|truncate" prisma/migrations/20261123180000_add_checkout_antifraud/migration.sql` печатает 0.
  - `git status --short prisma/migrations` показывает одну новую папку.
  - `БАЗА` зеленая, `ТИРЕ` печатает 0.
- Модель: haiku
- Зависимости: нет. Параллельная.

### AS-08. API черного списка в админке

- Статус: DONE
- Цель: админка может заблокировать, разблокировать и показать список номеров.
- Файлы: `src/app/api/admin/blocked-phones/route.ts` (новый), `src/app/api/admin/blocked-phones/[phone]/route.ts` (новый).
- Входы и выходы:
  - Защита уже есть: `src/middleware.ts` закрывает `/api/admin/*` (без cookie 401). Дополнительной авторизации не писать.
  - `GET /api/admin/blocked-phones` -> 200 `[{ phone, reason, createdAt }]`, новые сверху.
  - `POST /api/admin/blocked-phones`, тело Zod `{ phone: string; reason?: string (trim, max 200) }`. Номер через `normalizeUaPhone` (AS-01); `null` -> 400 `{ error: "Некоректний номер телефону" }`. `upsert` по `phone` (повторная блокировка обновляет причину). Ответ 201 `{ phone, reason }`. Невалидный JSON -> 400.
  - `DELETE /api/admin/blocked-phones/[phone]`: параметр через `normalizeUaPhone`; `null` -> 400. Удаление одной строки `prisma.blockedPhone.delete({ where: { phone } })` (это действие клиентки, разрешено; `deleteMany` не использовать). Записи нет (P2025) -> 200 `{ ok: true }` (идемпотентно). Иначе 200 `{ ok: true }`.
- Критерии приемки:
  - `БАЗА` зеленая, `ТИРЕ` печатает 0.
  - `grep -n "deleteMany" src/app/api/admin/blocked-phones -r` ничего не выводит.
  - При запущенном сервере без cookie `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/api/admin/blocked-phones` печатает `401`.
  - Ручная проверка оркестратором после наката миграции AS-07: войти в админку, через AS-09 заблокировать и разблокировать номер.
- Модель: sonnet
- Зависимости: AS-01, AS-07.

### AS-09. Кнопка блокировки в карточке заказа и предупреждение об адресе

- Статус: DONE
- Цель: клиентка одним нажатием блокирует номер подозрительного заказа и видит, если адрес не был проверен.
- Файлы: `src/components/admin/BlockPhoneButton.tsx` (новый), `src/app/(admin)/admin/orders/[id]/page.tsx`.
- Входы и выходы:
  - `BlockPhoneButton` (клиентский): пропсы `{ phone: string; blocked: boolean; reason?: string | null }` (`phone` в виде `380XXXXXXXXX`).
    - Не заблокирован: кнопка "Заблокувати номер". Нажатие показывает поле "Причина (необов'язково)" (до 200 символов) и кнопки "Заблокувати" и "Скасувати". "Заблокувати" -> `POST /api/admin/blocked-phones`, затем `router.refresh()`.
    - Заблокирован: метка "Номер заблоковано" (и причина, если есть) и кнопка "Розблокувати" -> `window.confirm("Розблокувати цей номер?")` -> `DELETE /api/admin/blocked-phones/<phone>`, затем `router.refresh()`.
    - Под кнопкой мелкий текст: "З заблокованого номера не можна оформити замовлення з накладеним платежем." Ошибка запроса: короткий текст "Не вдалося зберегти. Спробуйте ще раз."
  - Страница заказа: `normalizeUaPhone(order.phone)`; если `null` (старый заказ с нестандартным номером) - кнопку не показывать. Иначе `prisma.blockedPhone.findUnique({ where: { phone } })` и рядом с телефоном вывести `BlockPhoneButton`.
  - Если `order.addressUnverified`: заметный блок (желтый фон) над адресом: "Адресу доставки не вдалося перевірити автоматично. Уточніть місто і відділення, коли телефонуватимете покупцю."
  - Другие части страницы не менять.
- Критерии приемки:
  - `БАЗА` зеленая, `npm run build` проходит, `ТИРЕ` печатает 0.
  - `grep -n "BlockPhoneButton\|addressUnverified" "src/app/(admin)/admin/orders/[id]/page.tsx"` находит обе вещи.
  - Ручная проверка оркестратором после наката миграции: заблокировать номер в карточке заказа, метка появилась, разблокировать, метка исчезла.
- Модель: sonnet
- Зависимости: AS-08.

### AS-10. Страница "Заблоковані номери" в админке

- Статус: DONE
- Цель: клиентка видит все заблокированные номера в одном месте, может снять блокировку или добавить номер вручную.
- Файлы: `src/app/(admin)/admin/blocked-phones/page.tsx` (новый), `src/components/admin/BlockedPhoneAddForm.tsx` (новый), `src/app/(admin)/admin/layout.tsx`.
- Входы и выходы:
  - Меню: пункт `{ href: "/admin/blocked-phones", label: "Заблоковані номери" }` сразу после "Замовлення".
  - Страница (серверная, `export const dynamic = "force-dynamic"`): заголовок "Заблоковані номери", одна строка пояснения "З цих номерів не можна оформити замовлення з накладеним платежем. Оплата карткою для них доступна." Таблица: номер (`formatUaPhone`), причина (или "-"), дата блокировки (`DD.MM.YYYY`), `BlockPhoneButton` (AS-09) с `blocked`. Пустой список: "Заблокованих номерів немає."
  - `BlockedPhoneAddForm` (клиентский) над таблицей: поля "Номер телефону" и "Причина (необов'язково)", кнопка "Заблокувати"; `POST /api/admin/blocked-phones`; при 400 показать текст ошибки из ответа; при успехе очистить поля и `router.refresh()`.
- Критерии приемки:
  - `БАЗА` зеленая, `npm run build` проходит и в выводе есть маршрут `/admin/blocked-phones`, `ТИРЕ` печатает 0.
  - `grep -n "Заблоковані номери" "src/app/(admin)/admin/layout.tsx"` находит строку.
- Модель: haiku
- Зависимости: AS-09.

### AS-11. Подключить защиту к POST /api/orders

- Статус: DONE
- Цель: сервер применяет все слои защиты в правильном порядке и отвечает кодами, которые понимает чекаут.
- Файлы: `src/app/api/orders/route.ts`.
- Входы и выходы:
  - Порядок проверок (существующие шаги не убирать):
    1. Rate limit по IP (как есть), JSON, `createOrderSchema` (как есть).
    2. `checkFormGuard({ honeypot: data.website, fillMs: data.fillMs })` (AS-06). Отказ -> 400 `{ error, code: "CHECK_FAILED" }`, `console.warn` с причиной, без персональных данных.
    3. `verifyTurnstileToken(data.turnstileToken, getClientIp(request))` (AS-05): `failed` -> 400 `CHECK_FAILED`; `unavailable` -> `console.error` и продолжить; `ok`/`disabled` -> продолжить.
    4. Проверка выключенной карты (как есть).
    5. Варианты и `buildOrderItems` (как есть).
    6. Только для `CASH_ON_DELIVERY`: параллельно `prisma.blockedPhone.findUnique({ where: { phone } })` и `prisma.order.count({ where: { paymentMethod: "CASH_ON_DELIVERY", status: "NEW", phone: { in: phoneLookupVariants(phone) }, createdAt: { gte: new Date(Date.now() - COD_WINDOW_MS) } } })`; затем `evaluateCod({ pairs: countPairs(orderItems), pendingCodOrders, isBlocked })` (AS-03). Отказ -> 422 `{ error: getCheckoutErrorMessage(code, { onlineEnabled: isOnlinePaymentEnabled() }), code }`, где `code = codReasonToCode(reason)`; `console.info` с причиной и маской номера (`380*****4567`).
    7. `verifyNovaPoshtaAddress(shippingCityRef, shippingWarehouseRef)` (AS-04) для любых способов оплаты: `invalid` -> 400 `{ error: <ADDRESS_INVALID>, code: "ADDRESS_INVALID" }`; `unavailable` -> продолжить с `addressUnverified = true`.
    8. Создание заказа: `phone: "+" + phone` (схема уже вернула `380XXXXXXXXX`), `addressUnverified`. Поля `website`, `fillMs`, `turnstileToken` в заказ не попадают.
  - Тексты всех новых ответов только через `getCheckoutErrorMessage` (AS-03). Остальное поведение (201, 409 по товарам, 502 по оплате, Telegram) не менять.
- Критерии приемки:
  - `БАЗА` зеленая, `npm run build` проходит, `ТИРЕ` печатает 0.
  - `npm run smoke` при запущенном сервере проходит (тело `{}` все еще 400).
  - При запущенном сервере с телом `B='{"customerName":"Марія Іваненко","phone":"0501234567","email":"","shippingCity":"Харків","shippingCityRef":"00000000-0000-0000-0000-000000000000","shippingWarehouse":"Відділення 1","shippingWarehouseRef":"00000000-0000-0000-0000-000000000000","paymentMethod":"CASH_ON_DELIVERY","comment":"","items":[{"variantId":"x","quantity":1}],"website":"spam","fillMs":10000}'` команда `curl -s -X POST http://localhost:3000/api/orders -H "Content-Type: application/json" -d "$B" | grep -c CHECK_FAILED` печатает 1; то же с `"website":""` и `"fillMs":100` печатает 1.
  - Сервер, запущенный с `TURNSTILE_SECRET_KEY=2x0000000000000000000000000000000AA`, на тело с `"website":""`, `"fillMs":10000`, `"turnstileToken":"x"` отвечает `CHECK_FAILED`.
  - Проверки лимитов, блокировки и адреса на реальных заказах проходит человек по `docs/acceptance.md` (AS-15): они пишут в БД.
- Модель: sonnet
- Зависимости: AS-02, AS-03, AS-04, AS-05, AS-06, AS-07.

### AS-12. Чекаут: поля, ловушка, время заполнения, понятные отказы

- Статус: DONE
- Цель: честная покупательница видит понятные подсказки и всегда получает путь к заказу через менеджера; конкурент не узнает, какое правило сработало.
- Файлы: `src/app/(public)/checkout/page.tsx`, `src/components/checkout/CheckoutBlockedNotice.tsx` (новый), `src/lib/site-config.ts`.
- Входы и выходы:
  - `site-config.ts`: добавить `viberUrl: "viber://chat?number=%2B380667901044"` (тот же номер, Viber на нем указан на сайте).
  - `CheckoutBlockedNotice` пропсы `{ message: string }`: блок с текстом и тремя ссылками-кнопками "Написати в Telegram" (`SITE.telegramUrl`), "Написати у Viber" (`SITE.viberUrl`), "Зателефонувати" (`SITE.phoneHref`, рядом `SITE.phoneDisplay`). Стиль как у прочих блоков чекаута.
  - Состояние формы типизировать `CheckoutFormInput` (AS-02). Атрибуты полей: имя `autoComplete="name"`, `maxLength={60}`; телефон `type="tel"`, `inputMode="tel"`, `autoComplete="tel"`, `maxLength={20}`, плейсхолдер `050 123 45 67`; email `maxLength={100}`; комментарий `maxLength={500}`.
  - Ловушка: отдельное состояние, `input name="website"`, `tabIndex={-1}`, `autoComplete="off"`, обертка `aria-hidden="true"` вне экрана (`absolute -left-[9999px] h-px w-px overflow-hidden`), не `display: none`. Значение отправлять как `website`.
  - Время: `useRef` с `Date.now()` при первом показе формы, в теле `fillMs: Date.now() - start`.
  - Пары: `totalPairs` = сумма `quantity` корзины. Если `totalPairs > COD_MAX_PAIRS` (AS-03): при включенной карте вариант "Накладений платіж" неактивен с подписью "Доступно для замовлень до 3 пар", выбрана карта; при выключенной карте вместо кнопки отправки показать `CheckoutBlockedNotice` с текстом `COD_TOO_MANY_PAIRS`.
  - Ответ сервера с `code`:
    - `COD_UNAVAILABLE`, `COD_TOO_MANY_PAIRS`: при включенной карте выбрать карту, скрыть вариант наложенного платежа до перезагрузки, показать текст из ответа; при выключенной карте показать `CheckoutBlockedNotice` с текстом из ответа и скрыть кнопку отправки.
    - `ADDRESS_INVALID`: очистить выбранное отделение, ошибку показать под полем отделения.
    - `CHECK_FAILED`: `CheckoutBlockedNotice` с текстом из ответа, кнопка отправки остается (после обновления страницы можно повторить).
    - Без `code`: как сейчас.
  - Корзину при любом отказе не очищать (как сейчас). Заменить длинные тире в файле `page.tsx` на дефисы.
- Критерии приемки:
  - `БАЗА` зеленая, `npm run build` проходит, `ТИРЕ` печатает 0.
  - `grep -c -e $'\xe2\x80\x94' -e $'\xe2\x80\x93' "src/app/(public)/checkout/page.tsx"` печатает 0.
  - `grep -n "website\|fillMs\|CheckoutBlockedNotice\|COD_MAX_PAIRS" "src/app/(public)/checkout/page.tsx"` находит все четыре.
  - `grep -rn "Telegram чи Viber" "src/app/(public)/checkout/page.tsx" src/components/checkout` ничего не выводит (тексты только в `checkout-errors.ts`).
  - Ручная проверка оркестратором: в корзине 4 пары при `NEXT_PUBLIC_ONLINE_PAYMENT_ENABLED=false` - вместо кнопки блок с тремя контактами.
- Модель: sonnet
- Зависимости: AS-02, AS-03.

### AS-13. Невидимый Cloudflare Turnstile на чекауте

- Статус: DONE
- Цель: бот без браузера не получит токен; живой покупатель ничего не замечает.
- Файлы: `src/components/checkout/TurnstileWidget.tsx` (новый), `src/types/turnstile.d.ts` (новый), `src/app/(public)/checkout/page.tsx`.
- Входы и выходы:
  - `turnstile.d.ts`: объявление `window.turnstile` (`render`, `execute`, `reset`, `remove`) в объеме, который используется.
  - `TurnstileWidget` (клиентский, `forwardRef`), ручка `{ getToken(): Promise<string | null>; reset(): void }`. Если `NEXT_PUBLIC_TURNSTILE_SITE_KEY` пустой: рендерит `null`, `getToken` сразу возвращает `null`, скрипт не грузится.
  - Скрипт `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit` через `next/script` (`afterInteractive`). Рендер в контейнер над кнопкой отправки с опциями `sitekey`, `action: "checkout"`, `execution: "execute"`, `appearance: "interaction-only"`, `language: "uk"`, колбэки `callback`, `error-callback`, `expired-callback`.
  - `getToken()`: вызвать `turnstile.execute`, дождаться `callback` до 10 секунд; ошибка, таймаут, скрипт не загрузился -> `null`. Токен одноразовый: после каждой отправки (успех или ошибка) вызывать `reset()`.
  - Чекаут: после клиентской валидации `const token = await turnstileRef.current?.getToken()`, в тело `turnstileToken: token ?? undefined`.
- Критерии приемки:
  - `БАЗА` зеленая, `ТИРЕ` печатает 0.
  - `npm run build` проходит без переменной и с `NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA`.
  - Ручная проверка оркестратором: сервер с `NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA` и `TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA`, в DevTools запрос `/api/orders` содержит непустой `turnstileToken`, сервер не отвечает `CHECK_FAILED`. Тестовый заказ после проверки отменить в админке.
- Модель: sonnet
- Зависимости: AS-12.

### AS-14. Telegram: отметка непроверенного адреса

- Статус: DONE
- Цель: клиентка сразу в Telegram видит, что адрес заказа надо уточнить.
- Файлы: `src/lib/notify/telegram.ts`, `src/lib/notify/telegram.test.ts`.
- Входы и выходы: в тип заказа для `formatNewOrderMessage` добавить `addressUnverified?: boolean`. Если `true`, после строки с адресом добавить строку "Увага: адресу не перевірено автоматично, уточніть місто і відділення". Иначе текст сообщения не меняется.
- Критерии приемки:
  - `npm test` зеленый: строка есть при `true`, нет при `false` и без поля; прежние тесты не меняются.
  - `БАЗА` зеленая, `ТИРЕ` печатает 0.
- Модель: haiku
- Зависимости: нет. Параллельная.

### AS-15. Переменные окружения и документация защиты

- Статус: DONE
- Цель: владелец и клиентка знают, как включить Turnstile, как работает черный список и как проверить защиту руками.
- Файлы: `.env.example`, `scripts/check-env.mjs`, `DEPLOY-CHECKLIST.md`, `CREDENTIALS.md`, `CLAUDE.md`, `docs/admin-guide.md`, `docs/acceptance.md`.
- Входы и выходы:
  - `.env.example`: `NEXT_PUBLIC_TURNSTILE_SITE_KEY=` и `TURNSTILE_SECRET_KEY=` с комментарием на украинском (пусто - захист вимкнено; `NEXT_PUBLIC_` вшивается при сборке, после изменения нужен Redeploy).
  - `check-env.mjs`: оба пустые - предупреждение; задан только один из двух - ошибка ("Turnstile: задайте обидва ключі або жодного").
  - `DEPLOY-CHECKLIST.md`: шаг "бэкап, затем `npm run prisma:deploy`" для миграции `add_checkout_antifraud`; переменные Turnstile для Production и Preview.
  - `CREDENTIALS.md`: раздел "Cloudflare Turnstile": dash.cloudflare.com -> Turnstile -> Add widget, режим Invisible, домены (боевой и временный адрес Vercel), где взять Site Key и Secret Key, куда вставить.
  - `CLAUDE.md`: в "Паттерни" один пункт "Захист чекауту" (слои, файлы `src/lib/phone.ts`, `src/lib/orders/cod-policy.ts`, `src/lib/checkout-errors.ts`, `src/lib/antibot/`, без ключей Turnstile вимкнено). Раздел "Рабочий процесс" не менять.
  - `docs/admin-guide.md`: раздел "Заблоковані номери" простыми словами: зачем, как заблокировать из карточки заказа, как снять блокировку, что заблокированная покупательница все равно может оплатить картой и написать в Telegram/Viber; что значит желтая плашка "Адресу не вдалося перевірити".
  - `docs/acceptance.md`: раздел "Защита чекаута" (на русском, с `[ ]`): третий заказ наложенным платежом с одного номера за сутки получает мягкий отказ с контактами; после перевода одного заказа в "Підтверджено" снова можно; 4 пары: отказ заранее на чекауте; заблокированный номер: тот же текст, что у лимита; разблокировка снимает отказ; `+380`, `380` и `0` одного номера считаются одним; поле-ловушка и быстрая отправка (через curl из AS-11) отклоняются; при выключенной карте покупатель видит кнопки Telegram, Viber, телефон и корзина сохраняется; все тестовые заказы отменить, тестовые номера разблокировать.
- Критерии приемки:
  - `grep -c "TURNSTILE" .env.example` печатает 2 или больше; `grep -c "Turnstile" CREDENTIALS.md DEPLOY-CHECKLIST.md` показывает не меньше 1 для каждого файла.
  - `env -i PATH="$PATH" NEXT_PUBLIC_TURNSTILE_SITE_KEY=x node scripts/check-env.mjs | grep -c "Turnstile"` печатает 1 или больше.
  - `grep -c "Заблоковані номери" docs/admin-guide.md` печатает 1 или больше; в `docs/acceptance.md` добавлено не меньше 8 пунктов `[ ]`.
  - `ТИРЕ` печатает 0.
- Модель: haiku
- Зависимости: AS-10, AS-11, AS-13.

---

## Делает человек (не задачи кода)

Решения и покупки (владелец проекта):

- [ ] Ответить на вопросы архитектора (список в отчете оркестратора).
- [x] Решить, на кого оформляются аккаунты: Vercel и Supabase на владельца, домен на клиентку.
- [x] Купить домен, настроить DNS на Vercel (2026-11-25: fortuna-shoes.com.ua на nic.ua, www -> apex 308).
- [x] Домен оплачен на год (подтвердил владелец 2026-11-27); продлить до окончания срока.
- [x] Vercel: создать проект из GitHub (2026-11-23, проект `la_mia_fortuna`; переход на Pro отдельным пунктом ниже, вместе с Firewall и GA4/Pixel), тариф для коммерческого сайта, регион функций Frankfurt, переменные окружения отдельно для Production и Preview (Preview = dev-БД).
- [x] Supabase: текущий проект на Pro-плане служит production (решение 2026-11-23, отдельной dev-БД нет; перед миграциями бэкап).
- [ ] Перед каждой миграцией на проде сделать бэкап; накатить `npm run prisma:deploy`, затем `npm run prisma:seed` (один раз, только добавляет).
- [x] Сгенерировать новые `ADMIN_SESSION_SECRET` и пароль админки для прода (хранятся у владельца).
- [ ] Monobank: тестовый токен для приемки, затем бизнес-счет и эквайринг на ФОП клиентки, боевой токен; уточнить у Monobank требования к сайту (оферта, контакты, логотипы платежных систем). 2026-12-11: боевой токен в Vercel (Production, Secret), оплата картой включена, Redeploy dpl_3VUs28b9, smoke 18/18; осталось уточнить требования Monobank к сайту и провести реальную оплату.
- [x] Ключ API Новой Почты.
- [x] Telegram: бот создан, группа "Заказы LaMiaFortuna", `chat_id` получен.
- [x] GA4 Measurement ID и Meta Pixel ID получены (один Pixel в общем бизнес-менеджере, подключен к обоим рекламным кабинетам).
- [x] Meta: подтверждение домена (после покупки домена); GA4: поменять URL потока на реальный домен (2026-11-25).
- [ ] Прямо перед запуском: Vercel Pro, Firewall rate limit (пункт ниже), `NEXT_PUBLIC_GA4_ID` и `NEXT_PUBLIC_META_PIXEL_ID` в Vercel + Redeploy, затем раздел 6 `docs/acceptance.md` (аналитика).
- [ ] Vercel Firewall: правило rate limit для `/api/orders` и `/api/admin/login` (POST, 5 в минуту на IP, fixed window). Отложено до Vercel Pro (2026-11-26): MCP читает конфиг, но запись дает 403; делать в дашборде вместе с GA4/Pixel.
- [x] GitHub: для F-05 токену нужен доступ `workflow`.
- [x] Пройти `docs/acceptance.md` на временном адресе, затем на домене (2026-11-27, fortuna-shoes.com.ua: серверные пункты, PageSpeed (главная 97, товар 99) и мобильный вид прошел оркестратор, остальное владелец с телефона; rate limit отложен до Vercel Pro).
- [x] Одна реальная оплата картой на минимальную сумму (2026-12-11: LMF-261211-W7YQ, 1 грн, PAID, вебхук принят после PAY-02; возврат делает владелец).
- [x] После приемки удалить тестовые заказы (2026-11-27: удалены LMF-261123-8THQ и LMF-261126-C3EE, остался заказ владельца LMF-261119-VGJW). 10 товаров без фото оставлены: клиентка дозаполняет их в админке.
- [x] Google Search Console: добавить сайт и sitemap (2026-11-25, доменный ресурс через TXT).
- [x] После 2026-11-16 сменить модель в `.claude/agents/architect.md` на `opus`.
- [x] Этап 8: перед накатом миграции AS-07 сделать бэкап БД в Supabase и сообщить оркестратору (2026-11-23, миграция накатана).
- [x] Этап 8 (2026-11-26, ключи только в Production): Cloudflare Turnstile. Создать бесплатный аккаунт Cloudflare (домен переносить не нужно), dash.cloudflare.com -> Turnstile -> Add widget, режим Invisible, домены: боевой домен и временный адрес Vercel. Вставить `NEXT_PUBLIC_TURNSTILE_SITE_KEY` и `TURNSTILE_SECRET_KEY` в Vercel (Production и Preview), затем Redeploy (публичный ключ вшивается при сборке). До этого шага защита Turnstile просто выключена, чекаут работает.

Контент от клиентки:

- [x] Тексты: Контакти (Про нас, Доставка та оплата, Повернення/обмін вставлены 2026-11-23; плашка-заглушка с контактов снята 2026-11-27).
- [x] Публичную оферту и политику конфиденциальности готовим мы (полные тексты на сайте, коммит ea0632d) (решение владельца), от клиентки нужны только реквизиты ФОП; разовая проверка юристом желательна.
- [x] Реквизиты ФОП (2026-11-26, в SITE.seller; IBAN на сайт не выводим): ФИО, РНОКПП, адрес, email, телефон (для оферты, контактов и Monobank).
- [x] Замеры для размерной сетки не нужны: единой сетки не будет, клиентка загружает фото своей сетки к каждому товару в админке (поле sizeChartImageUrl).
- [ ] 8-12 скриншотов отзывов.
- [ ] Новые обложки категорий (включая "Літнє взуття", у нее обложки нет) и фото баннера. Баннер клиентка загружает сама в "Головна сторінка"; обложки разработчик подставляет вручную (запись в БД, с подтверждением владельца).
- [ ] Реальные товары через админку (после гайда D-01): фото и своя размерная сетка к каждому товару; у 5 текущих карточек заменить временное описание и цену 2500 (передано клиентке 2026-11-27).

Блокеры запуска рекламы: C-04 выполнена для privacy, oferta, delivery, returns, contacts; пройден `docs/acceptance.md`; заданы ID Pixel и GA4.


---

## Этап 9. Доработки магазина (спроектировано 2026-11-27)

Обоснование решений: `docs/architecture.md`, раздел 9. Правила для исполнителей, `БАЗА` и `ТИРЕ` те же, что в начале файла (раздел "Правила для исполнителей" и этап 8). Промокоды не трогать. Миграций БД в этапе нет.

Важно до старта: U-13 выполнять только после ответа владельца на вопрос В-1 (остаток в проекте это флаг "є/немає", а не количество, см. архитектуру 9.6). U-05 учитывает ответ на В-2.

Сводка этапа:

| ID | Задача | Исполнитель / модель | Зависимости |
| --- | --- | --- | --- |
| U-01 | Страницы 404 и ошибки на украинском | implementer-lite / haiku | нет, параллельная |
| U-02 | Чистая логика сортировки и фильтра цены | implementer / sonnet | нет, параллельная |
| U-03 | Сортировка и цена на странице категории | implementer / sonnet | U-02 |
| U-04 | Модуль письма покупательнице (Resend) | implementer / sonnet | нет, параллельная |
| U-05 | Письмо в POST /api/orders | implementer / sonnet | U-04 |
| U-06 | Переменные и инструкции для писем | implementer-lite / haiku | U-04 |
| U-07 | Политика конфиденциальности: Resend и localStorage | implementer-lite / haiku (ревью opus) | нет, параллельная |
| U-08 | Сторы "Обране" и "Нещодавно переглянуті" | implementer-lite / haiku | нет, параллельная |
| U-09 | API карточек по id и клиентский хук | implementer / sonnet | нет, параллельная |
| U-10 | Сердечко на карточке и странице товара | implementer / sonnet | U-08 |
| U-11 | Иконка "Обране" в шапке и страница /favorites | implementer / sonnet | U-08, U-09, U-10 |
| U-12 | Блок "Ви нещодавно переглядали" | implementer / sonnet | U-08, U-09, U-10 |
| U-13 | Telegram: напоминание отметить проданный размер | implementer / sonnet | U-05, ответ на В-1 |
| U-14 | Чистая сборка CSV заказов | implementer / sonnet | нет, параллельная |
| U-15 | Выгрузка CSV: роут и кнопка в админке | implementer / sonnet | U-14 |
| U-16 | Документация этапа 9 | implementer-lite / haiku | все остальные задачи этапа |

Группы параллельности (файлы внутри группы не пересекаются):

- Волна 1: U-01, U-02, U-04, U-07, U-08, U-09, U-14.
- Волна 2: U-03, U-05, U-06, U-10, U-15.
- Волна 3: U-11, U-12 (U-13 отменена).
- Волна 4: U-16.

Цепочки по общим файлам (для оркестратора):

- `src/app/api/orders/route.ts`: U-05 -> U-13
- `src/app/(public)/product/[productSlug]/page.tsx`: U-10 -> U-12
- `src/app/robots.ts`: только U-11
- `CLAUDE.md`, `DEPLOY-CHECKLIST.md`, `CREDENTIALS.md`, `docs/acceptance.md`: U-06 -> U-16

### U-01. Страницы 404 и ошибки на украинском

- Статус: DONE (2026-11-27, ревью PASS; главная и скелетон перенесены в (public)/(home), чтобы 404 отдавал статус 404)
- Цель: вместо английской страницы Next.js покупательница видит страницу в стиле сайта (шапка, подвал) с понятным текстом и ссылками в каталог и на главную.
- Файлы: `src/components/errors/ErrorScreen.tsx` (новый), `src/app/(public)/not-found.tsx` (новый), `src/app/(public)/error.tsx` (новый), `src/app/(public)/[...slug]/page.tsx` (новый), `src/app/not-found.tsx` (новый), `src/app/global-error.tsx` (новый).
- Входы и выходы:
  - `ErrorScreen` (серверный, без хуков) пропсы `{ title: string; text: string; action?: React.ReactNode }`: заголовок `font-display` как на странице категории, текст `text-ink-soft`, две ссылки-кнопки "До каталогу" (`/catalog`) и "На головну" (`/`), стиль кнопок как у основных кнопок сайта (`bg-ink text-background` и обводка `border-ink`); `action` выводится перед ссылками.
  - `(public)/not-found.tsx`: `ErrorScreen` с заголовком "Сторінку не знайдено" и текстом "Можливо, товар уже продано або посилання застаріло. Перегляньте каталог, там багато іншого гарного взуття." Срабатывает на `notFound()` из страниц товара и категории и рендерится внутри шапки и подвала.
  - `(public)/[...slug]/page.tsx`: только `notFound()`. Нужен, чтобы любой несуществующий адрес тоже показывал страницу 404 с шапкой и подвалом (корневой `not-found.tsx` Next.js рендерит без layout группы `(public)`). Статические маршруты и `/` им не перехватываются.
  - `(public)/error.tsx`: клиентский (`"use client"`), пропсы `{ error, reset }`; `useEffect` с `console.error(error)`; `ErrorScreen` с заголовком "Щось пішло не так", текстом "Ми вже знаємо про проблему. Спробуйте оновити сторінку або поверніться пізніше." и кнопкой "Спробувати ще раз" (`reset()`). Так как `ErrorScreen` серверный и без хуков, его можно рендерить из клиентского компонента.
  - `src/app/not-found.tsx` (запасной, для `notFound()` вне группы `(public)`, например в админке): тот же `ErrorScreen`, без шапки.
  - `src/app/global-error.tsx`: клиентский, свои `<html lang="uk">` и `<body>`, импорт `./globals.css` (проверить точное имя файла стилей в `src/app/layout.tsx`), заголовок "Щось пішло не так", кнопка "Спробувати ще раз" и ссылка на главную обычным `<a href="/">`.
  - Метаданные `not-found`: `title: "Сторінку не знайдено"`. Тексты без длинных тире.
- Тесты: не нужны (разметка без логики).
- Критерии приемки:
  - `БАЗА` зеленая, `ТИРЕ` печатает 0, `npm run build` проходит.
  - При запущенном `npm run start`: `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/takoi-storinky-nemae` печатает `404`; `curl -s http://localhost:3000/takoi-storinky-nemae | grep -c "Сторінку не знайдено"` печатает 1 или больше; `curl -s http://localhost:3000/product/nemaie-takoho-tovaru | grep -c "Сторінку не знайдено"` печатает 1 или больше; `curl -s http://localhost:3000/takoi-storinky-nemae | grep -c "This page could not be found"` печатает 0.
  - `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/` и `.../catalog` печатают `200` (catch-all не перехватил существующие маршруты).
- Исполнитель: implementer-lite
- Модель: haiku
- Зависимости: нет. Параллельная.

### U-02. Чистая логика сортировки и фильтра цены

- Статус: DONE (2026-11-27, ревью PASS)
- Цель: вся логика разбора параметров, условия цены и сортировки по фактической цене в одном модуле с тестами, без Prisma-клиента и сети.
- Файлы: `src/lib/catalog-params.ts` (новый), `src/lib/catalog-params.test.ts` (новый).
- Входы и выходы:
  - Модуль без серверных импортов (только `import type { Prisma } from "@prisma/client"`), чтобы его мог импортировать клиентский компонент.
  - `CATALOG_SORTS = ["default", "price_asc", "price_desc", "new"] as const`, `type CatalogSort`.
  - `SORT_LABELS: Record<CatalogSort, string>`: `default` "Рекомендовані", `price_asc` "Спочатку дешевші", `price_desc` "Спочатку дорожчі", `new` "Новинки".
  - `parseSort(value: string | undefined): CatalogSort`: неизвестное или пустое -> `"default"`.
  - `parsePriceRange(min?: string, max?: string): { min?: number; max?: number }`: пробелы внутри убираются (`"2 300"` -> 2300); принимаются только целые числа из цифр от 0 до 1 000 000; пустое, нечисловое, отрицательное, дробное, больше лимита -> `undefined`; если заданы оба и `min > max`, значения меняются местами.
  - `buildEffectivePriceWhere(range): Prisma.ProductWhereInput | undefined`: фактическая цена = `discountPrice ?? price` (как в `build-order.ts` и `ProductOptions`). Без границ -> `undefined`. Иначе `{ OR: [{ discountPrice: null, price: R }, { discountPrice: R }] }`, где `R` = `{ gte?: min, lte?: max }` только с заданными границами.
  - `buildOrderBy(sort): Prisma.ProductOrderByWithRelationInput[] | null`: `default` -> `[{ createdAt: "desc" }]` (как сейчас на сайте; поля `sortOrder` у товара нет), `new` -> `[{ isNew: "desc" }, { createdAt: "desc" }]` (товары с отметкой "Новинка" первыми, см. вопрос В-4), `price_asc`/`price_desc` -> `null` (сортировка в JS, см. ниже).
  - `sortIdsByEffectivePrice(rows, direction: "asc" | "desc"): string[]`; `rows`: `{ id: string; price: DecimalLike; discountPrice: DecimalLike | null; createdAt: Date }[]`, `DecimalLike = number | string | { toString(): string }`, приведение через `Number(String(x))`. При равной цене порядок: `createdAt` по убыванию, затем `id` по возрастанию (стабильная пагинация).
  - `paginateIds(ids: string[], requestedPage: number, pageSize: number): { pageIds: string[]; page: number; totalPages: number }`: `totalPages >= 1`, страница зажимается в `[1, totalPages]`.
- Тесты (vitest, `catalog-params.test.ts`): `parseSort` для всех значений и мусора; `parsePriceRange` для `"2 300"`, `"abc"`, `"-5"`, `"10.5"`, `""`, перестановки min/max, лимита; `buildEffectivePriceWhere` для только min, только max, обоих, пустого; `sortIdsByEffectivePrice`: товар 3000 со скидкой 2000 стоит дешевле товара 2500, обе стороны, равные цены по дате; `paginateIds`: пустой список, страница за пределами, последняя неполная страница.
- Критерии приемки: `npm test` зеленый, `БАЗА` зеленая, `ТИРЕ` печатает 0.
- Исполнитель: implementer
- Модель: sonnet
- Зависимости: нет. Параллельная.

### U-03. Сортировка и фильтр цены на странице категории

- Статус: DONE (2026-11-27, ревью PASS)
- Цель: покупательница выбирает "Спочатку дешевші/дорожчі/Новинки", сортировка сохраняется при смене фильтров и страниц; фильтр цены учитывает акционную цену и не роняет страницу на мусорном вводе.
- Файлы: `src/app/(public)/catalog/[categorySlug]/page.tsx`, `src/components/catalog/CatalogFilters.tsx`, `src/components/catalog/CatalogSortSelect.tsx` (новый).
- Входы и выходы:
  - Страница: `searchParams` дополняется `sort?: string`. `sort = parseSort(...)`, цена через `parsePriceRange` и `buildEffectivePriceWhere` (U-02). Текущий `price: { gte, lte }` по полю `price` убрать (сейчас товар со скидкой фильтруется по старой цене, а `?minPrice=abc` дает `NaN` в запросе).
  - `filteredWhere` собирать как `{ AND: [baseWhere, ...условия] }`, а не через spread: сейчас при выборе и размера, и цвета второй ключ `variants` затирает первый, и фильтр по размеру пропадает. Размер и цвет объединить в одно условие `variants: { some: { ...(размеры ? { size: { value: { in } }, stock: { gt: 0 } } : {}), ...(цвета ? { color: { name: { in } } } : {}) } }` (выбранный размер должен быть в наличии, как в списке доступных размеров).
  - Сортировки `default` и `new`: как сейчас (`count` и `findMany` в одном `Promise.all`, повторный запрос при странице вне диапазона), `orderBy` из `buildOrderBy`.
  - Сортировки по цене: один запрос `findMany({ where: filteredWhere, select: { id, price, discountPrice, createdAt } })`, затем `sortIdsByEffectivePrice` и `paginateIds`, затем `findMany({ where: { id: { in: pageIds } }, include: как сейчас })` и упорядочить результат по `pageIds`. `totalCount` = длина списка id, отдельный `count` не нужен.
  - `CatalogSortSelect` (клиентский): `<label>` "Сортування" + `<select>` с `SORT_LABELS`, значение из `useSearchParams`. При смене: копия текущих параметров, `sort` ставится (для `default` удаляется), `page` удаляется, `router.push`. Размещение: в строке заголовка рядом с "N моделей", видно и на мобильном без раскрытия фильтров. Высота не меньше 44px.
  - `CatalogFilters`: "Скинути фільтри" сбрасывает фильтры, но сохраняет `sort`; `sort` не считается активным фильтром в счетчике. Поля цены: форма получает `key={minPrice + "|" + maxPrice}`, чтобы после сброса или смены URL значения обновлялись; `pattern="[0-9 ]*"`. Остальная разметка без изменений.
  - Пагинация уже переносит все параметры (`CatalogPagination`), ее не трогать. Канонический URL остается без параметров.
- Тесты: логика покрыта в U-02; новых тестов не нужно.
- Критерии приемки:
  - `БАЗА` зеленая, `ТИРЕ` печатает 0, `npm run build` проходит.
  - При запущенном сервере для существующей категории `S` (взять slug из `/catalog`): `curl -s -o /dev/null -w "%{http_code}"` для `/catalog/S?sort=price_asc`, `/catalog/S?sort=price_desc&page=99`, `/catalog/S?sort=zzz`, `/catalog/S?minPrice=abc&maxPrice=-1`, `/catalog/S?size=38&color=x&sort=new` печатает `200` в каждом случае.
  - Ручная проверка оркестратором: на категории с товарами разной цены `price_asc` дает возрастание фактической цены на карточках; при переходе на страницу 2 и смене размера `sort` остается в URL; товар со скидкой ниже `maxPrice` попадает в выдачу, хотя его старая цена выше.
- Исполнитель: implementer
- Модель: sonnet
- Зависимости: U-02.

### U-04. Модуль письма покупательнице (Resend)

- Статус: DONE (2026-11-27, ревью PASS)
- Цель: готовая функция, которая формирует и отправляет письмо о принятом заказе и никогда не ломает оформление заказа.
- Файлы: `src/lib/notify/email.ts` (новый), `src/lib/notify/email.test.ts` (новый).
- Входы и выходы:
  - Без новых зависимостей: Resend вызывается через `fetch` (`POST https://api.resend.com/emails`, заголовки `Authorization: Bearer <RESEND_API_KEY>`, `Content-Type: application/json`, `Idempotency-Key: order-<orderNumber>`), `signal: AbortSignal.timeout(4000)`.
  - Тип входа `OrderEmailData`: `orderNumber`, `customerName`, `email?: string | null`, `paymentMethod: string`, `shippingCity?`, `shippingWarehouse?`, `total: MoneyLike`, `items: { productName; size?; color?; quantity; price: MoneyLike; total: MoneyLike }[]`. Совместим с результатом `prisma.order.create({ include: { items: true } })`.
  - `formatOrderEmail(order): { subject: string; html: string; text: string }` (чистая функция):
    - Тема: `Замовлення <номер> прийнято | La Mia Fortuna Shoes`.
    - Содержание (украинский): обращение по имени; "Дякуємо за замовлення! Ми зв'яжемося з вами, щоб підтвердити його."; номер заказа; таблица товаров (название, розмір, колір, кількість, ціна, сума позиції); итог "Разом"; оплата: для `CASH_ON_DELIVERY` "Накладений платіж (оплата при отриманні у відділенні Нової Пошти)", иначе "Оплата карткою онлайн"; доставка "Нова Пошта: <місто>, <відділення>" и строка "Вартість доставки за тарифами Нової Пошти"; контакты магазина из `SITE` (`src/lib/site-config.ts`): телефон, Telegram, Viber, Instagram, адрес сайта `getSiteUrl()`; подпись `SITE.name`.
    - Деньги через `formatPrice`. Все значения от покупательницы и из БД экранируются в HTML (`& < > " '`). Простая табличная верстка с inline-стилями, без картинок и внешних шрифтов. `text` повторяет содержание обычным текстом.
  - `sendOrderEmail(order): Promise<void>`, никогда не кидает:
    - Нет `RESEND_API_KEY` или `EMAIL_FROM` -> одноразовый `console.warn("Email-листи вимкнені: не задано RESEND_API_KEY або EMAIL_FROM")`, выход.
    - Пустой `order.email` -> выход без логов.
    - Тело запроса: `from: EMAIL_FROM`, `to: [email]`, `reply_to: SITE.seller.email`, `subject`, `html`, `text`.
    - Ответ не 2xx -> `console.error("Email: не вдалося надіслати лист, статус <код>")`; исключение -> `console.error` с текстом ошибки, из которого вырезан ключ. Адрес покупательницы и ключ в логи не попадают.
  - `resetEmailWarningForTests()` по образцу `telegram.ts`.
- Тесты (vitest, `fetch` через `vi.stubGlobal`, переменные через `vi.stubEnv`): тема и номер; экранирование `<script>` в имени и названии товара; подпись оплаты для COD и карты; строки товаров с размером и цветом и без них; без переменных `fetch` не вызывается и предупреждение одно на два вызова; без email `fetch` не вызывается; тело и заголовки запроса (включая `Idempotency-Key`); `fetch` отклонен и ответ 500 -> промис резолвится, в `console.error` нет ключа и адреса.
- Критерии приемки: `npm test` зеленый, `БАЗА` зеленая, `ТИРЕ` печатает 0.
- Исполнитель: implementer
- Модель: sonnet
- Зависимости: нет. Параллельная.

### U-05. Письмо покупательнице из POST /api/orders

- Статус: DONE (2026-11-27, ревью PASS; живое письмо проверить после верификации домена в Resend)
- Цель: после успешного оформления покупательница с указанным email получает письмо; сбой Resend не влияет на ответ чекаута.
- Файлы: `src/app/api/orders/route.ts`, `src/app/(public)/checkout/page.tsx` (только подпись поля email).
- Входы и выходы:
  - В обеих ветках (наложенный платеж и карта после успешного создания счета) вместо `await notifyNewOrder()` вызвать `await Promise.all([notifyNewOrder(), sendOrderEmail(order)])`. При 502 (счет не создан) письмо не шлется, как и Telegram. Остальное поведение роута не меняется.
  - Чекаут: если по В-2 email остается необязательным (по умолчанию), подпись поля "Email (необов'язково, надішлемо деталі замовлення)". Валидацию и схему не менять. Если владелец решит сделать email обязательным, задача уточняется оркестратором до старта (тогда меняется `src/lib/checkout-schema.ts` и тесты к нему).
- Тесты: логика в U-04; новых тестов не нужно.
- Критерии приемки:
  - `БАЗА` зеленая, `ТИРЕ` печатает 0, `npm run build` проходит.
  - `npm run smoke` при запущенном сервере проходит.
  - `grep -c "sendOrderEmail" src/app/api/orders/route.ts` печатает 3 или больше (импорт и две ветки).
  - Ручная проверка оркестратором после U-06 и верификации домена: тестовый заказ с email владельца приходит письмом с верным составом и суммой; заказ без email оформляется как раньше; с неверным `RESEND_API_KEY` заказ оформляется, в логе `Email: не вдалося`. Тестовый заказ после проверки отменить.
- Исполнитель: implementer
- Модель: sonnet
- Зависимости: U-04.

### U-06. Переменные и инструкции для писем

- Статус: DONE (2026-11-27, ревью PASS)
- Цель: владелец знает, как включить письма, а `check:env` ловит неполную настройку.
- Файлы: `.env.example`, `scripts/check-env.mjs`, `CREDENTIALS.md`, `DEPLOY-CHECKLIST.md`, `CLAUDE.md`.
- Входы и выходы:
  - `.env.example`: блок "Листи покупцям про замовлення (Resend, необов'язково)" с `RESEND_API_KEY=` и `EMAIL_FROM=`; комментарий: пусто - листи вимкнені, замовлення працюють; приклад `EMAIL_FROM="La Mia Fortuna Shoes <orders@fortuna-shoes.com.ua>"`; домен відправника треба підтвердити в Resend.
  - `check-env.mjs`: оба пустые -> предупреждение "Resend не задано, листи покупцям вимкнені"; задан только один -> ошибка "Resend: задайте RESEND_API_KEY і EMAIL_FROM разом або жодного"; `EMAIL_FROM` без `@` -> ошибка; с `--prod` и адресом на `resend.dev` -> ошибка "EMAIL_FROM у продакшені має бути на власному домені".
  - `CREDENTIALS.md`: раздел "Resend (листи покупцям)": регистрация на resend.com, Domains -> Add Domain `fortuna-shoes.com.ua` (регион EU), добавить показанные DNS-записи (SPF/MX для поддомена `send`, DKIM, по желанию DMARC) там, где управляется DNS домена; дождаться статуса Verified; API Keys -> Create, права только "Sending access", домен `fortuna-shoes.com.ua`; вставить `RESEND_API_KEY` и `EMAIL_FROM` в Vercel (Production и Preview), затем Redeploy. Бесплатный тариф: 100 писем в день, 3000 в месяц. Ответы покупательниц приходят на `SITE.seller.email`.
  - `DEPLOY-CHECKLIST.md`: пункт про переменные Resend и проверку письма тестовым заказом.
  - `CLAUDE.md`: в "Паттерни" пункт "Лист покупцю (`src/lib/notify/email.ts`)": Resend через fetch, без `RESEND_API_KEY`/`EMAIL_FROM` вимкнено, сбой не ломает замовлення. Раздел "Рабочий процесс" не трогать.
- Тесты: не нужны.
- Критерии приемки:
  - `grep -c "RESEND_API_KEY\|EMAIL_FROM" .env.example` печатает 2 или больше; `grep -c "Resend" CREDENTIALS.md DEPLOY-CHECKLIST.md CLAUDE.md` показывает не меньше 1 для каждого файла.
  - `env -i PATH="$PATH" RESEND_API_KEY=x node scripts/check-env.mjs | grep -c "Resend"` печатает 1 или больше; `env -i PATH="$PATH" RESEND_API_KEY=x EMAIL_FROM=a@resend.dev node scripts/check-env.mjs --prod | grep -c "власному домені"` печатает 1.
  - `ТИРЕ` печатает 0.
- Исполнитель: implementer-lite
- Модель: haiku
- Зависимости: U-04.

### U-07. Политика конфиденциальности: Resend и данные в браузере

- Статус: DONE (2026-11-27, ревью PASS)
- Цель: политика честно описывает нового обработчика (Resend) и хранение "Обраного" и просмотренных товаров только в браузере.
- Файлы: `src/app/(public)/privacy/page.tsx`.
- Входы и выходы:
  - Раздел 5 "Кому передаються дані": пункт "Resend: надсилання листа з деталями замовлення на email, якщо покупець його вказав (email, ім'я, склад і сума замовлення)."
  - Раздел про cookie (раздел 6): абзац "Список «Обране» і нещодавно переглянуті товари зберігаються лише у вашому браузері (localStorage) і на сервер не передаються. Їх можна видалити, очистивши дані сайту в налаштуваннях браузера."
  - Остальной текст не менять. Юридический текст: ревью модель opus.
- Тесты: не нужны.
- Критерии приемки: `БАЗА` зеленая, `ТИРЕ` печатает 0; `grep -c "Resend" "src/app/(public)/privacy/page.tsx"` и `grep -c "localStorage" "src/app/(public)/privacy/page.tsx"` печатают 1 или больше.
- Исполнитель: implementer-lite
- Модель: haiku
- Зависимости: нет. Параллельная.

### U-08. Сторы "Обране" и "Нещодавно переглянуті"

- Статус: DONE (2026-11-27, ревью PASS)
- Цель: два маленьких Zustand-стора с persist в localStorage и хук, который убирает расхождение разметки сервера и клиента.
- Файлы: `src/lib/id-list.ts` (новый), `src/lib/id-list.test.ts` (новый), `src/lib/favorites-store.ts` (новый), `src/lib/recently-viewed-store.ts` (новый), `src/lib/use-hydrated.ts` (новый).
- Входы и выходы:
  - `id-list.ts` (чистые функции): `toggleId(ids, id, max)` (есть -> убрать; нет -> добавить в начало; длина не больше `max`, лишние с конца отбрасываются); `pushRecentId(ids, id, max)` (убрать дубль, поставить в начало, обрезать до `max`); `keepIds(ids, allowed: Set<string>)` (оставить только разрешенные, порядок сохранить). Входной массив не мутируется.
  - `favorites-store.ts`: `useFavoritesStore`, состояние `{ ids: string[] }`, действия `toggle(id)`, `remove(id)`, `prune(allowedIds: string[])`; `FAVORITES_MAX = 100`; `persist` с `name: "la-mia-fortuna-favorites"`, `version: 1`, `partialize` только `ids`. Хранятся id товаров (`Product.id`), не slug.
  - `recently-viewed-store.ts`: `useRecentlyViewedStore`, `{ ids }`, `add(id)`, `prune(allowedIds)`; `RECENT_MAX = 12` (хранится с запасом, показывается до 8 без текущего товара); `name: "la-mia-fortuna-recent"`, `version: 1`.
  - `use-hydrated.ts`: `useHydrated(): boolean`, `false` на сервере и при первом рендере клиента, `true` после монтирования (`useSyncExternalStore` с `getServerSnapshot = () => false` или `useEffect`). Правило для всех компонентов этапа: данные сторов показывать только при `useHydrated() === true`, до этого рендерить то же, что на сервере (пустое сердечко, без счетчика, без блока).
  - `cart-store.ts` не трогать.
- Тесты (vitest, `id-list.test.ts`): все три функции, включая лимит, повторное добавление, неизменность входа, пустые массивы.
- Критерии приемки: `npm test` зеленый, `БАЗА` зеленая, `ТИРЕ` печатает 0.
- Исполнитель: implementer-lite
- Модель: haiku
- Зависимости: нет. Параллельная.

### U-09. API карточек по id и клиентский хук

- Статус: DONE (2026-11-27, ревью PASS)
- Цель: "Обране" и "Нещодавно переглянуті" показывают актуальные цены и наличие из БД; удаленные и скрытые товары отбрасываются.
- Файлы: `src/lib/product-card-data.ts` (новый), `src/lib/product-card-data.test.ts` (новый), `src/app/api/products/by-ids/route.ts` (новый), `src/lib/use-products-by-ids.ts` (новый).
- Входы и выходы:
  - `product-card-data.ts`: `parseIdsParam(value: string | null, max = 50): string[]` (разделение по запятой, `trim`, только `/^[a-z0-9]{10,40}$/i`, без дублей, порядок сохраняется, не больше `max`); `toGridProduct(product)` с тем же маппингом, что в `catalog/[categorySlug]/page.tsx` (цены через `Number`, варианты отсортированы по `size.sortOrder`, поля `size`, `color`, `colorHex`, `stock`), тип результата `GridProduct` (импорт типа из `ProductGrid`); `orderByIds(products, ids)`. Страницы каталога на этот маппер не переводить (вне задачи).
  - `GET /api/products/by-ids?ids=a,b,c`: `parseIdsParam`; пустой список -> `{ products: [] }` без запроса к БД; иначе `findMany({ where: { id: { in }, isPublished: true }, include: { images: { orderBy: { position: "asc" }, take: 2 }, variants: { include: { size: true, color: true } } }, relationLoadStrategy: "join" })`, ответ `{ products: GridProduct[] }` в порядке запрошенных id, заголовок `Cache-Control: no-store`. `dynamic = "force-dynamic"`.
  - `use-products-by-ids.ts` (клиентский хук): `useProductsByIds(ids: string[], enabled: boolean): { status: "idle" | "loading" | "ready" | "error"; products: GridProduct[]; missingIds: string[] }`. Запрос только при `enabled` и непустом списке, повтор при изменении списка (ключ = `ids.join(",")`), отмена через `AbortController`. `missingIds` = запрошенные, но не вернувшиеся; считаются только при `status: "ready"` (при ошибке сети ничего не удаляем).
- Тесты (vitest, `product-card-data.test.ts`): `parseIdsParam` (мусор, дубли, лимит, `null`); `toGridProduct` на фиктивном объекте с Decimal-подобными ценами и несортированными размерами; `orderByIds` с отсутствующими id.
- Критерии приемки:
  - `npm test` зеленый, `БАЗА` зеленая, `ТИРЕ` печатает 0, `npm run build` проходит.
  - При запущенном сервере: `curl -s "http://localhost:3000/api/products/by-ids?ids="` печатает `{"products":[]}`; `curl -s "http://localhost:3000/api/products/by-ids?ids=<id опубликованного товара>,neiisnuyuchyi1234"` возвращает ровно один товар; `curl -sI "http://localhost:3000/api/products/by-ids?ids=x" | grep -ci "no-store"` печатает 1.
- Исполнитель: implementer
- Модель: sonnet
- Зависимости: нет. Параллельная.

### U-10. Сердечко на карточке и на странице товара

- Статус: DONE (2026-11-27, ревью PASS)
- Цель: покупательница одним нажатием добавляет и убирает товар из "Обраного" в каталоге и на странице товара.
- Файлы: `src/components/favorites/FavoriteButton.tsx` (новый), `src/components/catalog/ProductCard.tsx`, `src/components/catalog/ProductGrid.tsx`, `src/app/(public)/product/[productSlug]/page.tsx`.
- Входы и выходы:
  - `FavoriteButton` (клиентский) пропсы `{ productId: string; productName: string; variant: "card" | "page" }`. Состояние из `useFavoritesStore`, отображение только после `useHydrated()` (до этого пустое сердечко). SVG-сердечко: контур в обычном состоянии, заливка `accent` в выбранном. `aria-pressed`, `aria-label` "Додати в обране: <назва>" / "Прибрати з обраного: <назва>". Клик: `event.preventDefault()` и `event.stopPropagation()` (карточка обернута в `Link`), `toggle(productId)`. Область нажатия не меньше 44x44px.
  - `variant="card"`: круглая кнопка в правом верхнем углу фото (`absolute right-2 top-2`, полупрозрачный светлый фон), не перекрывает бейджи слева.
  - `variant="page"`: кнопка с иконкой и текстом "В обране" / "В обраному", рядом с заголовком товара или под кнопкой "Замовити в Telegram" (выбрать вариант, который не ломает мобильную верстку).
  - `ProductCard`: новый необязательный проп `productId?: string`; кнопка рендерится только если он задан. `ProductGrid` передает `productId={product.id}`.
  - Страница товара: `FavoriteButton` с `product.id`, `product.name`, `variant="page"`. Остальное не менять.
- Тесты: логика в U-08; новых тестов не нужно.
- Критерии приемки:
  - `БАЗА` зеленая, `ТИРЕ` печатает 0, `npm run build` проходит.
  - Ручная проверка оркестратором: клик по сердечку на карточке не открывает товар; после перезагрузки страницы сердечко остается заполненным; в консоли браузера нет предупреждений о hydration mismatch.
- Исполнитель: implementer
- Модель: sonnet
- Зависимости: U-08.

### U-11. Иконка "Обране" в шапке и страница /favorites

- Статус: DONE (2026-11-27, ревью PASS со 2 круга: переполнение шапки на 360px исправлено, логотип на мобильном 18/24px)
- Цель: из шапки видно, сколько товаров в "Обраному", и открывается страница с ними; удаленные и скрытые товары исчезают из списка сами.
- Файлы: `src/components/favorites/FavoritesLink.tsx` (новый), `src/components/favorites/FavoritesList.tsx` (новый), `src/app/(public)/favorites/page.tsx` (новый), `src/components/layout/Header.tsx`, `src/components/layout/MobileNav.tsx`, `src/app/robots.ts`.
- Входы и выходы:
  - `FavoritesLink` (клиентский): `Link` на `/favorites`, круглая кнопка того же размера и стиля, что `CartTriggerButton`, иконка сердечка, счетчик (`accent`, как у корзины) только после `useHydrated()` и при `ids.length > 0`. `aria-label` "Обране".
  - `Header`: `FavoritesLink` между `SearchInput` и `CartTriggerButton`.
  - `MobileNav`: пункт "Обране" со ссылкой на `/favorites` в конце списка разделов, счетчик в скобках после гидратации; меню закрывается при переходе, как другие пункты.
  - `/favorites/page.tsx` (серверный): метаданные `title: "Обране"`, `robots: { index: false }`; заголовок страницы "Обране" в стиле страницы категории; рендерит `FavoritesList`.
  - `FavoritesList` (клиентский): `useHydrated`, `useFavoritesStore`, `useProductsByIds(ids, hydrated)` (U-09). Состояния: до гидратации и при загрузке скелет-заглушка; пустой список -> текст "Тут поки порожньо. Натисніть на сердечко на товарі, щоб зберегти його." и ссылка "До каталогу"; ошибка -> "Не вдалося завантажити товари. Оновіть сторінку."; иначе `ProductGrid` (с сердечками из U-10, повторный клик убирает товар со страницы). При `status: "ready"` и непустом `missingIds` вызвать `prune` с вернувшимися id (один раз на ответ).
  - `robots.ts`: добавить `/favorites` в `disallow`.
- Тесты: логика в U-08 и U-09; новых тестов не нужно.
- Критерии приемки:
  - `БАЗА` зеленая, `ТИРЕ` печатает 0, `npm run build` проходит.
  - При запущенном сервере `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/favorites` печатает `200`; `curl -s http://localhost:3000/robots.txt | grep -c "/favorites"` печатает 1.
  - Ручная проверка оркестратором: счетчик в шапке меняется сразу при клике по сердечку; товар, скрытый в админке, пропадает из "Обраного" и из счетчика после открытия страницы; мобильное меню содержит "Обране"; нет предупреждений о hydration mismatch.
- Исполнитель: implementer
- Модель: sonnet
- Зависимости: U-08, U-09, U-10.

### U-12. Блок "Ви нещодавно переглядали"

- Статус: DONE (2026-11-27, ревью PASS)
- Цель: на странице товара и в корзине покупательница видит товары, которые уже смотрела, и легко к ним возвращается.
- Файлы: `src/components/product/RecentlyViewed.tsx` (новый), `src/app/(public)/product/[productSlug]/page.tsx`, `src/app/(public)/cart/page.tsx`.
- Входы и выходы:
  - `RecentlyViewed.tsx` экспортирует два клиентских компонента:
    - `TrackRecentlyViewed({ productId })`: в `useEffect` вызывает `add(productId)`, ничего не рендерит.
    - `RecentlyViewedSection({ excludeId?: string; limit: number })`: id из стора без `excludeId`, первые `limit`; загрузка через `useProductsByIds` после `useHydrated()`; `prune` по `missingIds` как в U-11; если товаров нет или идет загрузка, ничего не рендерит (без скачка верстки ниже фолда это допустимо). Заголовок "Ви нещодавно переглядали" в стиле блока "З цим дивляться", сетка `ProductGrid`.
  - Страница товара: `TrackRecentlyViewed` с `product.id`; `RecentlyViewedSection` с `excludeId={product.id}` и `limit={8}` после блока "З цим дивляться". Важно: текущий товар добавляется в стор при открытии, но в блоке на этой же странице не показывается.
  - Корзина: `RecentlyViewedSection` с `limit={4}` под списком товаров и в пустой корзине (вопрос В-8). Логику корзины не менять.
- Тесты: логика в U-08 и U-09; новых тестов не нужно.
- Критерии приемки:
  - `БАЗА` зеленая, `ТИРЕ` печатает 0, `npm run build` проходит.
  - Ручная проверка оркестратором: открыть 3 товара подряд; на третьем блок показывает два предыдущих, текущего нет; в корзине блок есть; после 10 просмотров на странице товара не больше 8 карточек; нет предупреждений о hydration mismatch.
- Исполнитель: implementer
- Модель: sonnet
- Зависимости: U-08, U-09, U-10.

### U-13. Telegram: напоминание отметить проданный размер

- Статус: CANCELLED (решение владельца 2026-11-27 по В-1: учета остатков нет, напоминание не нужно)
- Цель: после заказа клиентка сразу видит в Telegram, какие размеры проданы, и одной ссылкой открывает товар в админке, чтобы отметить "немає", если это была последняя пара. Модель остатков и админку не меняем: `stock` остается флагом "є/немає" (решение из этапа 2, `build-order.ts`).
- Файлы: `src/lib/notify/telegram.ts`, `src/lib/notify/telegram.test.ts`, `src/app/api/orders/route.ts`.
- Входы и выходы:
  - `NotifyOrderItem` дополняется `productId?: string | null`.
  - `formatNewOrderMessage(order, adminUrl, productAdminUrl?: (productId: string) => string)`: если третий аргумент передан и есть позиции с `productId`, в конце сообщения перед строкой "Замовлення в адмінці" блок:
    `Якщо це була остання пара, відмітьте розмір як «немає»:` и по одной строке на уникальный товар `- <назва>, розмір <р.>, колір <к.>: <ссылка>` (для одного товара с разными размерами одна ссылка, размеры через запятую). Без третьего аргумента текст сообщения не меняется (прежние тесты не трогать).
  - Роут: передать `(id) => \`${getSiteUrl()}/admin/products/${id}/edit\``. `order.items` уже содержит `productId`.
  - Порог остатка, env-переменные и новые поля в админке не нужны.
  - Если владелец выберет вариант "Б" (реальный учет количества), эта задача отменяется и проектируется отдельный этап (см. В-1).
- Тесты (vitest, `telegram.test.ts`): блок есть при переданной функции; товар с двумя размерами дает одну строку со ссылкой; позиции без `productId` пропускаются; без третьего аргумента сообщение совпадает с прежним.
- Критерии приемки: `npm test` зеленый, `БАЗА` зеленая, `ТИРЕ` печатает 0, `npm run build` проходит.
- Исполнитель: implementer
- Модель: sonnet
- Зависимости: U-05; ответ владельца на В-1.

### U-14. Чистая сборка CSV заказов

- Статус: DONE (2026-11-27, ревью PASS)
- Цель: функция, которая превращает заказы в CSV, корректно открывающийся двойным щелчком в украинском Excel.
- Файлы: `src/lib/admin/orders-csv.ts` (новый), `src/lib/admin/orders-csv.test.ts` (новый), `src/lib/admin/order-labels.ts` (новый).
- Входы и выходы:
  - `order-labels.ts`: `ORDER_STATUS_LABELS`, `PAYMENT_METHOD_LABELS`, `PAYMENT_STATUS_LABELS` (те же тексты, что на страницах заказов в админке; страницы на этот файл не переводить).
  - `buildOrdersCsv(orders): string`. Вход: заказы с `items` (поля как в Prisma). Выход: `"﻿"` + строки через `\r\n`, разделитель `;`.
  - Колонки (заголовки на украинском): "Номер", "Дата", "Статус", "Оплата", "Статус оплати", "Клієнт", "Телефон", "Email", "Місто", "Відділення", "Товари", "Кількість пар", "Сума, грн", "ТТН", "Коментар", "Джерело". Одна строка на заказ (вопрос В-7).
  - Форматы: дата `ДД.ММ.РРРР ГГ:ХХ` в часовом поясе `Europe/Kyiv`; сумма с запятой и двумя знаками без разделителя тысяч (`2500,00`); телефон в национальном виде `050 123 45 67`, если номер сохранен как `+380XXXXXXXXX`, иначе как есть; товары `Назва (розмір 38, колір чорний) x 1` через `; ` внутри ячейки; "Джерело" через `formatAttribution` из `src/lib/notify/telegram.ts`.
  - Экранирование: ячейка в кавычках, если содержит `;`, `"`, перевод строки; кавычки удваиваются; переводы строк внутри ячейки сохраняются. Защита от формул: если значение начинается с `=`, `+`, `-`, `@`, табуляции или `\r`, перед ним ставится `'`.
- Тесты (vitest, `orders-csv.test.ts`): BOM в начале; заголовок; разделитель и `\r\n`; кавычки и `;` в комментарии; перевод строки в комментарии; `=HYPERLINK(...)` в имени получает `'`; формат суммы и даты (заказ в 23:30 UTC попадает на следующий день по Киеву); телефон; пустой email и пустые поля; несколько товаров в одной ячейке.
- Критерии приемки: `npm test` зеленый, `БАЗА` зеленая, `ТИРЕ` печатает 0.
- Исполнитель: implementer
- Модель: sonnet
- Зависимости: нет. Параллельная.

### U-15. Выгрузка CSV: роут и кнопка в админке

- Статус: DONE (2026-11-27, ревью PASS)
- Цель: клиентка нажимает "Завантажити CSV" в списке заказов и получает файл с теми же заказами, что видит на экране.
- Файлы: `src/app/api/admin/orders/export/route.ts` (новый), `src/app/(admin)/admin/orders/page.tsx`.
- Входы и выходы:
  - `GET /api/admin/orders/export?status=<STATUS>`: роут защищен `src/middleware.ts` (префикс `/api/admin`), дополнительно в самом роуте проверить cookie сессии через `verifySessionToken` из `src/lib/admin-session.ts` (как в middleware), без сессии 401: в файле все персональные данные покупательниц. Фильтр статуса тот же, что на странице (`STATUS_VALUES`, неизвестный -> все заказы). `findMany({ where, include: { items: true }, orderBy: { createdAt: "desc" } })`, `buildOrdersCsv` (U-14).
  - Ответ: `Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="orders-<РРРР-ММ-ДД>[-<status>].csv"` (дата по Киеву, только латиница в имени), `Cache-Control: no-store`. `dynamic = "force-dynamic"`.
  - Страница заказов: кнопка-ссылка "Завантажити CSV" справа от заголовка, `href` на роут с текущим `status`, если он выбран; атрибут `download`. Стиль как у фильтров (`rounded-full border`), понятный без пояснений.
- Тесты: логика в U-14; новых тестов не нужно.
- Критерии приемки:
  - `БАЗА` зеленая, `ТИРЕ` печатает 0, `npm run build` проходит.
  - При запущенном сервере без cookie: `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/api/admin/orders/export` печатает `401`.
  - Ручная проверка оркестратором: после входа в админку кнопка на вкладке "Новий" скачивает файл только с новыми заказами; файл открывается в Excel двойным щелчком с колонками и кириллицей без "кракозябр".
- Исполнитель: implementer
- Модель: sonnet
- Зависимости: U-14.

### U-16. Документация этапа 9

- Статус: DONE
- Цель: клиентка знает про новые возможности админки и Telegram, владелец может проверить этап по чек-листу.
- Файлы: `docs/admin-guide.md`, `docs/acceptance.md`, `CLAUDE.md`.
- Входы и выходы:
  - `docs/admin-guide.md` (украинский, простыми словами): раздел про "Завантажити CSV" (что в файле, как открыть в Excel, что выгружаются заказы выбранной вкладки, файл содержит личные данные покупательниц, не пересылать посторонним); в разделе про Telegram абзац про напоминание "Якщо це була остання пара..." и как по ссылке отметить "немає" (если U-13 выполнена); абзац, что покупательница с email получает лист з деталями замовлення.
  - `docs/acceptance.md` (на русском, с `[ ]`): раздел "Этап 9": 404 на несуществующем адресе и товаре с шапкой; сортировки по цене с учетом скидки и сохранение при пагинации; фильтр цены со скидочным товаром; письмо на тестовый заказ (состав, сумма, контакты, ответ уходит на почту клиентки); заказ без email и при выключенном Resend; сердечко, счетчик, /favorites, скрытый товар пропадает; блок просмотренных без текущего товара, не больше 8; Telegram-напоминание со ссылкой; CSV открывается в Excel, фильтр по статусу, без входа 401; тестовые заказы отменить.
  - `CLAUDE.md`, "Карта ключових папок": `src/components/favorites/`, `src/lib/favorites-store.ts`, `src/lib/recently-viewed-store.ts`, `src/lib/catalog-params.ts`, `src/lib/admin/orders-csv.ts`, `src/app/(public)/favorites/`. Раздел "Рабочий процесс" не трогать.
- Тесты: не нужны.
- Критерии приемки: `grep -c "CSV" docs/admin-guide.md` печатает 1 или больше; в `docs/acceptance.md` добавлено не меньше 10 пунктов `[ ]`; `grep -c "favorites" CLAUDE.md` печатает 1 или больше; `ТИРЕ` печатает 0.
- Исполнитель: implementer-lite
- Модель: haiku
- Зависимости: U-01 - U-15 (U-13 только если не отменена).

### Делает человек (этап 9)

- [x] Ответить на вопросы В-1 - В-8 ниже. Решения владельца 2026-11-27: В-1 U-13 отменена (учета остатков нет); В-2 email необязательный; В-3 отправитель `orders@fortuna-shoes.com.ua`, ответы на почту клиентки, DNS домена у регистратора (NS `uadns.com`), записи Resend вносит владелец; В-4 по умолчанию по дате, "Новинки" сначала с флагом; В-5 письмо сразу при оформлении; В-6 `/favorites`; В-7 одна строка на заказ; В-8 до 4 карточек в корзине.
- [x] Resend: аккаунт, домен `fortuna-shoes.com.ua`, DNS-записи там, где управляется DNS домена, статус Verified, ключ "Sending access", переменные `RESEND_API_KEY` и `EMAIL_FROM` в Vercel (Production и Preview), Redeploy. До этого письма просто выключены, заказы работают.
- [x] После деплоя этапа пройти раздел "Этап 9" в `docs/acceptance.md`.

### Вопросы к владельцу (этап 9)

- В-1. Низкий остаток. Сейчас остаток это флаг "є/немає" (так договорились с клиенткой, в админке нет количества, сайт его не уменьшает), поэтому "остаток упал до порога" не наступает никогда. По умолчанию вариант "А" (U-13): в сообщении о новом заказе список проданных размеров со ссылкой на товар в админке, чтобы отметить "немає". Вариант "Б": настоящий учет пар (количество в админке, списание при заказе, возврат при отмене, уведомление при пороге 1) это отдельный этап с изменением админки, логики заказа и гайда, без миграции, но сложнее для клиентки.
- В-2. Email на чекауте сейчас необязательный. По умолчанию оставить необязательным (меньше отказов на телефоне), подпись "Email (необов'язково, надішлемо деталі замовлення)".
- В-3. Адрес отправителя и ответов. По умолчанию `La Mia Fortuna Shoes <orders@fortuna-shoes.com.ua>`, ответы на почту клиентки из `SITE.seller.email`. Кто добавит DNS-записи (где управляется DNS: Vercel или nic.ua)?
- В-4. Порядок "по умолчанию". Поля `sortOrder` у товара нет, сейчас каталог идет от новых к старым. По умолчанию так и оставить, а "Новинки" показывают первыми товары с отметкой "Новинка". Ручной порядок товаров потребовал бы миграции и поля в админке, не рекомендую.
- В-5. Письмо при оплате картой. По умолчанию письмо уходит сразу при оформлении (как Telegram), с текстом "Оплата карткою онлайн". Сейчас карта выключена, вопрос станет актуален при ее включении.
- В-6. Адрес страницы "Обране". По умолчанию `/favorites` (остальные адреса сайта английские: `/catalog`, `/cart`).
- В-7. CSV: по умолчанию одна строка на заказ, все товары в одной ячейке. Альтернатива: строка на каждый товар (удобнее считать пары, но суммы повторяются).
- В-8. Просмотренные в корзине: по умолчанию да, до 4 карточек (на странице товара до 8).

---

## Этап 10. Правки после первой боевой оплаты (2026-12-11)

### PAY-01. Оплата картой: корзина до оплаты, уведомления после оплаты
- Статус: готово (PASS ревьюера opus 2026-12-11; в письме покупательнице пока нет пометки "оплачено")
- Проблема: при оплате картой чекаут очищает корзину сразу после создания счета (`src/app/(public)/checkout/page.tsx`, `clear()` перед редиректом), а Telegram и письмо уходят в момент создания счета (`src/app/api/orders/route.ts`). Возврат "назад" со страницы Monobank дает пустую корзину; клиентка получает уведомление о неоплаченном заказе.
- Сделать:
  1. Чекаут: для `paymentInit` (redirect/form) корзину НЕ очищать. Для накладного платежа поведение прежнее (очистка и `/thank-you`).
  2. `/thank-you`: если заказ оплачен (`PAID`) или это накладной платеж, очистить корзину на клиенте (маленький клиентский компонент). При `FAILED` и `PENDING` корзину не трогать; при `FAILED` показать кнопку "Повернутися до оформлення" на `/checkout` (корзина сохранена).
  3. `POST /api/orders` для `ONLINE_CARD`: не слать Telegram и письмо при создании заказа.
  4. Когда заказ с картой впервые становится `PAID` (в `applyPaymentWebhook` и в любом другом месте, где статус оплаты переводится в `PAID`, например сверка Monobank на `/thank-you`), отправить одно полное сообщение о новом заказе (как `formatNewOrderMessage`, с пометкой, что оплачено карткою) и письмо покупательнице. Ровно один раз: опираться на условное обновление `updateMany` (count === 1). Отдельное короткое `formatPaidMessage` для этого случая больше не нужно.
  5. Неоплаченные заказы с картой остаются в БД и админке как есть (статус оплаты PENDING/FAILED).
- Критерии приемки: тесты на то, что `POST /api/orders` с `ONLINE_CARD` не вызывает Telegram и email, а переход в `PAID` вызывает их ровно один раз (повторный вебхук не дублирует); накладной платеж шлет как раньше; `npm test`, `npm run typecheck` зеленые; длинных тире нет.

### HOME-01. Галочка "на головній" всегда выводит товар на главную
- Статус: готово (PASS ревьюера 2026-12-11)
- Проблема: на главной только подборка "Новинки" (фильтр `isNew`), поэтому товар с `showOnHomepage` без отметки "Новинка" не появляется.
- Сделать: в `src/app/(public)/(home)/page.tsx` для подборки с `kind === "NEW_ARRIVALS"` закрепленные товары брать как `showOnHomepage: true, isPublished: true` независимо от `isNew`; добор до 4 по-прежнему из `isNew`. Для обычных категорий логика прежняя. В `ProductForm` у галочки подпись простыми словами: товар з'явиться на головній у блоці "Новинки" першим.
- Критерии приемки: `npm run typecheck` и `npm test` зеленые; длинных тире нет.

### PAY-02. Вебхук Monobank: ключ подписи в формате PEM
- Статус: готово (PASS ревьюера opus 2026-12-11)
- Проблема: на боевом токене каждый вебхук падал `ERR_OSSL_ASN1_WRONG_TAG`: ключ из `/api/merchant/pubkey` это base64 от PEM, а код читал его как DER. Оплата отмечалась только через сверку на `/thank-you`.
- Сделано: `importPublicKey` в `src/lib/payment/monobank.ts` (PEM или DER), ошибка импорта закешированного ключа ведет к повторному запросу ключа; +3 теста. Формат PEM подтвержден на настоящем ключе Monobank.

### ADM-01. Кнопка "назад" на страницах просмотра и редактирования в админке
- Статус: готово (PASS ревьюера 2026-12-11, со второго круга: трекер навигации вместо referrer)
- Проблема: со страницы заказа (и товара, категории) нельзя вернуться к списку, только снова через меню.
- Сделать: клиентский компонент `AdminBackLink` (`src/components/admin/`): ссылка вида "← До списку замовлень" над заголовком. По клику: если предыдущая страница это тот же список (`document.referrer` того же сайта начинается с адреса списка), `router.back()`, чтобы сохранились фильтры и прокрутка; иначе переход на адрес списка. Поставить на страницы заказа (`/admin/orders`), редактирования и создания товара (`/admin/products`), редактирования и создания категории (`/admin/categories`) и другие подобные страницы деталей в админке, если есть.
- Критерии приемки: `npm run typecheck`, `npm test` зеленые; длинных тире нет.


---

## Этап 11. Админка внутри Telegram (этап 1)

Цель: веб-админка открывается кнопкой меню бота (Mini App), вход без пароля только для Telegram-аккаунтов из `TELEGRAM_ADMIN_IDS`. Добавление товара и статусы заказов кнопками в чате не входят в этот этап.

Для всех задач: менять только файлы из списка; без новых npm-зависимостей, миграций и webhook; тексты интерфейса на украинском; без длинных тире; секреты и `initData` не логировать; тесты не ходят в сеть и БД. Поддерживаются приложения Telegram на телефоне и компьютере, не web.telegram.org: `X-Frame-Options` и `next.config.mjs` не менять.

### TG-01. Вход в админку через Telegram: проверка, API, страница /tg
- Статус: готово (PASS ревьюера opus 2026-12-22)
- Цель: открыв `/tg` в Telegram, разрешенный аккаунт сразу попадает в `/admin`.
- Файлы (все новые): `src/lib/telegram/init-data.ts`, `src/lib/telegram/init-data.test.ts`, `src/app/api/telegram/auth/route.ts`, `src/app/api/telegram/auth/route.test.ts`, `src/app/(admin-auth)/tg/page.tsx`, `src/components/admin/TelegramAuth.tsx`.
- Входы и выходы: `POST /api/telegram/auth` с телом `{ initData: string }`; успех `200 { ok: true }` и cookie, ошибка `{ error }` на украинском.
- Сделать:
  1. `init-data.ts` (Node, `node:crypto`), чистые функции:
     - `verifyInitData(initData, botToken, now?)` возвращает `{ userId: string }` или `null`. Разобрать через `URLSearchParams`; повтор ключа или строка длиннее 4096 символов дают `null`. Убрать только `hash` (поле `signature`, если есть, остается), остальные пары `key=value` отсортировать по ключу и соединить через `\n`. `secret = HMAC_SHA256(key="WebAppData", data=botToken)`, `expected = HMAC_SHA256(key=secret, data=строка)`. `hash` обязан быть 64 hex-символа, сравнение через `timingSafeEqual`.
     - `auth_date` (секунды): не старше 10 минут и не более 60 секунд в будущем. `user` это JSON с целым положительным `id`. Любой некорректный ввод дает `null`, не исключение.
     - `parseAdminIds(raw)`: список через запятую, пробелы убрать, оставить только `^\d+$`. Пустой список = вход выключен.
  2. `route.ts` (`runtime = "nodejs"`), порядок: `rateLimit("tg-auth:" + getClientIp(request), 10, 15 * 60 * 1000)` из `@/lib/rate-limit` (429 с `Retry-After`, до разбора тела); нет `TELEGRAM_BOT_TOKEN` или пустой список id: 403; `initData` не строка или пустая: 400; проверка не прошла: 401; id не в списке: 403; нет `ADMIN_SESSION_SECRET`: 500; `prisma.adminUser.findFirst({ where: { isActive: true }, orderBy: { createdAt: "asc" } })` ничего не нашел: 403.
  3. При успехе `createSessionToken(admin.email, secret, 86400 * 1000)` и cookie `ADMIN_SESSION_COOKIE` (оба из `@/lib/admin-session`) с `httpOnly: true`, `secure` в production, `sameSite: "lax"`, `path: "/"`, `maxAge: 86400`. Образец: `src/app/api/admin/login/route.ts`, сам файл не менять.
  4. Страница `/tg`: серверная, `metadata.robots = { index: false, follow: false }`, рендерит `TelegramAuth`. Держать ее именно в `(admin-auth)`: GA4 и Meta Pixel подключены в `src/app/(public)/layout.tsx` и сюда не попадают. Не импортировать ничего из `components/analytics`.
  5. `TelegramAuth` (клиентский): `next/script` с `https://telegram.org/js/telegram-web-app.js`; в `onReady` вызвать `ready()`, `expand()` и один раз отправить `initData`. При успехе `window.location.replace("/admin")` (полный переход, hash с данными не переносится). Состояния: "Входимо...", нет `initData` ("Відкрийте цю сторінку кнопкою в Telegram-боті"), ошибка скрипта или сервера с текстом и советом закрыть и открыть окно заново. Для ошибок дать ссылку на `/admin/login`.
- `src/middleware.ts` менять не нужно: `/tg` и `/api/telegram/auth` не входят в его matcher, а `/admin` принимает ту же cookie.
- Критерии приемки:
  - тесты `init-data`: верная подпись (подписать в тесте поддельным токеном), с полем `signature`, измененные данные, чужой токен, битый `hash`, старый и будущий `auth_date`, повтор ключа, битый `user`, разбор списка id;
  - тесты route (prisma замокана, `resetRateLimitStore` в `beforeEach`): 200 и атрибуты cookie, токен принимает `verifySessionToken`; 400, 401, 403 (чужой id, пустой список, нет активного админа), 429, 500;
  - `npm run typecheck`, `npm run lint`, `npm test` зеленые;
  - при `npm run dev` ответ `curl -s localhost:3000/tg` содержит `noindex` и не содержит `googletagmanager` и `fbevents`.
- Модель: sonnet (ревьюер opus: безопасность)
- Зависимости: нет. Параллельная.

### TG-02. Скрипт кнопки меню, переменные, инструкция
- Статус: готово (PASS ревьюера sonnet 2026-12-22)
- Цель: владелец одной ручной командой ставит боту кнопку, открывающую `/tg`.
- Файлы: `scripts/telegram-menu.mjs` (новый), `scripts/check-env.mjs`, `.env.example`, `docs/admin-guide.md`.
- Входы и выходы: читает `TELEGRAM_BOT_TOKEN`, `TELEGRAM_ADMIN_IDS`, `NEXT_PUBLIC_SITE_URL`; выводит результат по каждому id.
- Сделать:
  1. Скрипт: запуск `node --env-file=.env scripts/telegram-menu.mjs`, в `.env` должен быть боевой адрес сайта. До любых запросов проверить: токен задан, список id (через запятую, только цифры) не пуст, адрес начинается с `https://`; иначе понятная ошибка на украинском и код 1. Убрать `/` в конце адреса.
  2. Для каждого id `POST https://api.telegram.org/bot<TOKEN>/setChatMenuButton`, JSON `{ chat_id: Number(id), menu_button: { type: "web_app", text: "Адмінка", web_app: { url: "<адрес>/tg" } } }`. Ошибка одного id не останавливает остальные, в конце код 1. При ошибке подсказать: человек должен сначала открыть бота и нажать "Start". Токен и URL запроса не выводить.
  3. `.env.example`: после `TELEGRAM_CHAT_ID` добавить пустую `TELEGRAM_ADMIN_IDS=` с комментарием на украинском: личные числовые Telegram id через запятую (не id группы), пусто = вход через Telegram выключен. В `check-env.mjs` добавить имя в `OPTIONAL`.
  4. `docs/admin-guide.md` (украинский, простыми словами, без технических терминов): раздел "## 14. Адмінка в Telegram" в конец файла и пункт в "Зміст". Содержание: открыть бота, нажать "Start" в первый раз, затем кнопку "Адмінка" возле поля ввода; пароль не нужен; вход действует до суток, потом закрыть окно и открыть снова кнопкой; работает в приложении на телефоне и компьютере, не в браузерной версии Telegram; если CSV не скачивается, открыть админку в обычном браузере.
- Скрипт с настоящим токеном НЕ запускать.
- Критерии приемки: `node --check scripts/telegram-menu.mjs`; `env -u TELEGRAM_BOT_TOKEN node scripts/telegram-menu.mjs` дает код 1 и понятную ошибку без сетевых запросов; `grep -n TELEGRAM_ADMIN_IDS .env.example scripts/check-env.mjs` находит оба файла; `npm run typecheck` и `npm test` зеленые.
- Модель: haiku (ревьюер sonnet)
- Зависимости: нет. Параллельная.

### TG-03. Списки заказов и товаров на узком экране
- Статус: готово (PASS ревьюера sonnet 2026-12-22)
- Цель: на ширине 360px списки читаются карточками, без горизонтальной прокрутки.
- Файлы: `src/app/(admin)/admin/orders/page.tsx`, `src/components/admin/AdminProductsTable.tsx`.
- Входы и выходы: данные, запросы, тексты, ссылки и обработчики прежние, меняется только верстка.
- Сделать:
  1. Ниже `md` каждая строка таблицы выглядит карточкой, от `md` вид прежний. Делать адаптивными классами Tailwind на той же таблице (`block`/`grid` ниже `md`, `md:table-row`/`md:table-cell` и т. д.; `thead` скрыт ниже `md`). Не рендерить вторую копию списка: у `ProductFeaturedToggle` свое состояние, копии разойдутся.
  2. Карточка заказа: номер и статус, клиент, телефон, сумма, оплата, дата, "Деталі".
  3. Карточка товара: название и артикул, категория, цена, остаток, статус публикации, "На головній" с подписью (заголовка колонки на телефоне не видно), действия с переносом строк.
  4. Длинные имена и названия переносятся (`break-words`, `min-w-0`). Ссылки и кнопки действий, которые лежат в этих двух файлах, на телефоне высотой не меньше 40px. Строки "Замовлень ще немає", "Товарів ще немає" и "не знайдено" видны на обоих размерах.
- Критерии приемки: `npm run typecheck`, `npm run lint`, `npm test` зеленые; при `npm run dev` на `/admin/orders` и `/admin/products` при ширине 360px `document.documentElement.scrollWidth <= window.innerWidth` и список внутри своего блока не прокручивается вбок; на 1280px вид прежний; поиск, фильтр, галочка "На головній", копирование ссылки и удаление на месте.
- Модель: sonnet (ревьюер sonnet)
- Зависимости: нет. Параллельная.

### Делает человек (этап 11)
1. Узнать числовые Telegram id тех, кому нужен доступ, и задать `TELEGRAM_ADMIN_IDS` в Vercel (Production) и локальном `.env`, затем Redeploy.
2. Каждому из них открыть бота и нажать "Start".
3. После деплоя запустить `node --env-file=.env scripts/telegram-menu.mjs` с боевыми `NEXT_PUBLIC_SITE_URL` и токеном.
4. Проверить на телефоне и компьютере: вход, загрузку фото товара, удаление с подтверждением, смену статуса заказа; с чужого аккаунта вход должен быть отклонен.
5. Учесть: удаление id из списка закрывает новые входы, но уже открытая сессия живет до суток.

# Задачи этапа 12

## Этап 12. Бот в чате (этап 2)

Цель: клиентка добавляет товар пошагово в личке бота, а статус заказа меняет кнопками под уведомлением в группе. Всё работает внутри того же Next-приложения на Vercel.

### Порядок

| Задача | Что делает | Зависит от | Параллельность |
| --- | --- | --- | --- |
| TG-04 | Основа: таблица, клиент Bot API, webhook, включение из админки | нет | Параллельная (вместе с TG-05) |
| TG-05 | Вынос создания товара и загрузки фото в `src/lib` | нет | Параллельная (вместе с TG-04) |
| TG-06 | Диалог добавления товара | TG-04, TG-05 | вместе с TG-07 |
| TG-07 | Кнопки статуса заказа | TG-04 | вместе с TG-06 |

Файлы параллельных задач не пересекаются. Ревьюер для всех задач: opus (БД, безопасность, заказы).

### Правила для всех задач

1. Менять только файлы из списка. Нужен другой файл: остановиться и сообщить.
2. Никаких новых npm-зависимостей и переменных окружения. Тесты (`src/**/*.test.ts`, vitest) не ходят в сеть и БД.
3. К БД ничего не применять: запрещены `prisma migrate dev`, `migrate deploy`, `migrate reset`, `db push`. Разрешены `npx prisma validate` и `npx prisma generate`. `DATABASE_URL` в окружении может вести на боевую базу.
4. `setWebhook`, `deleteWebhook` и любые другие методы Telegram с настоящим токеном не вызывать.
5. Токен, URL с токеном, секрет webhook, тело апдейта и данные клиентов не логировать.
6. Тексты интерфейса на украинском, короткие и простые, без технических слов. Длинных тире нет ни в коде, ни в текстах. Сообщения бота отправлять без `parse_mode`.
7. `БАЗА` = `npm run typecheck && npm run lint && npm test`, всё зеленое.

### Решения (почему так)

- **Миграции и сборка.** `npm run build` это только `next build`, `postinstall` это `prisma generate`, в `vercel.json` нет `buildCommand`. По коду репозитория сборка миграции не применяет. Переопределение Build Command в панели Vercel из репозитория не видно, его проверяет человек. Скрипты сборки не менять.
- **Состояние** хранится в `TelegramDialog`, одна строка на пару (чат, пользователь). Каждое изменение идет в короткой транзакции с `SELECT ... FOR UPDATE`, поэтому параллельные фото альбома не затирают друг друга.
- **Повторы апдейтов.** Последние 50 `update_id` хранятся в той же строке и пишутся той же транзакцией, что и изменение.
- **Второй товар невозможен.** `Product.id` равен `draftId` черновика, повторная попытка упирается в первичный ключ и возвращает уже созданный товар.
- **Фото** в диалоге хранятся как `file_id`. Скачивание и загрузка в Supabase идут только при публикации: отмена не оставляет мусора в хранилище.
- **Заказы от таблицы не зависят.** Повтор безопасен благодаря условному `updateMany` по текущему статусу. ТТН бот узнает из ответа на свое же сообщение с номером заказа.
- **Уведомление о заказе** сначала уходит обычным текстом, как сейчас, кнопки добавляются вторым шагом. Сбой кнопок уведомление не ломает и не дублирует.

---

### TG-04. Основа бота: таблица, webhook, включение из админки

- Статус: готово (PASS ревьюера opus 2026-12-22)
- Цель: сервер принимает апдейты только от Telegram и только от разрешенных людей; админ включает и выключает бота кнопкой.
- Файлы:
  - `prisma/schema.prisma`, `prisma/migrations/20261222120000_add_telegram_dialog/migration.sql` (новый)
  - новые: `src/lib/telegram/types.ts`, `src/lib/telegram/bot-api.ts`, `src/lib/telegram/bot-api.test.ts`, `src/lib/telegram/webhook-config.ts`, `src/lib/telegram/webhook-config.test.ts`
  - новые: `src/app/api/telegram/webhook/route.ts`, `src/app/api/telegram/webhook/route.test.ts`
  - новые: `src/app/api/admin/telegram-bot/route.ts`, `src/app/api/admin/telegram-bot/route.test.ts`
  - новые заглушки: `src/lib/telegram/product-dialog/handle.ts`, `src/lib/telegram/order-actions.ts`
  - `src/components/admin/TelegramBotControl.tsx` (новый), `src/app/(admin)/admin/page.tsx`
- Входы и выходы:
  - `POST /api/telegram/webhook`: апдейт Telegram, ответ `{ ok: true }`.
  - `GET/POST/DELETE /api/admin/telegram-bot`: `{ configured, enabled, hasError }` или `{ error }` на украинском.
- Сделать:
  1. Модель и SQL (написать вручную, только добавление):
     ```prisma
     model TelegramDialog {
       chatId    String
       userId    String
       data      Json     @default("{}")
       createdAt DateTime @default(now())
       updatedAt DateTime @updatedAt

       @@id([chatId, userId])
     }
     ```
     SQL по образцу `20261123180000_add_checkout_antifraud`: `data JSONB NOT NULL DEFAULT '{}'`, `updatedAt TIMESTAMP(3) NOT NULL`, составной ключ `TelegramDialog_pkey`. В конце `ALTER TABLE "TelegramDialog" ENABLE ROW LEVEL SECURITY;` и комментарий: политик нет намеренно, Supabase Data API доступа не имеет, Prisma ходит владельцем таблицы. `FORCE` не добавлять.
  2. `types.ts`: минимальные типы `TelegramUpdate`, `TelegramMessage` (включая `photo`, `document`, `media_group_id`, `reply_to_message`), `TelegramCallbackQuery` (`message` может отсутствовать), `InlineKeyboard`.
  3. `bot-api.ts`, функции никогда не бросают исключений:
     - `callTelegram<T>(method, params, { timeoutMs = 5000 })` возвращает `{ ok: true, result }` или `{ ok: false, status?, description? }`. Токен во всех текстах ошибок заменять на `***`.
     - `downloadTelegramFile(fileId)`: `getFile`, затем скачивание с `https://api.telegram.org/file/bot<TOKEN>/<file_path>`, таймаут 15 секунд, максимум 5 МБ (проверить и `file_size`, и реальную длину). Возвращает `Uint8Array` или `null`.
  4. `webhook-config.ts`:
     - `getWebhookSecret(token)`: `HMAC_SHA256(key=token, data="lmf-telegram-webhook-v1")` в hex.
     - `isValidWebhookSecret(header, token)`: через `timingSafeEqual`, разная длина или пустой заголовок дают `false` без исключения.
     - `getWebhookUrl()`: `getSiteUrl() + "/api/telegram/webhook"`.
     - `isWebhookEnabled({ timeoutMs })`: `getWebhookInfo`, `true` только если `url` равен `getWebhookUrl()`; любая ошибка дает `false`.
  5. Webhook route: `runtime = "nodejs"`, `dynamic = "force-dynamic"`, `maxDuration = 60`. Порядок:
     - нет токена или неверный `X-Telegram-Bot-Api-Secret-Token`: 401, до разбора тела;
     - битый JSON или нет целого `update_id`: 200, ничего не делать;
     - `from.id` берется из `callback_query.from` или `message.from`. Нет в `parseAdminIds(process.env.TELEGRAM_ADMIN_IDS)` (`@/lib/telegram/init-data`), нет `from` или это бот: 200 без единого вызова Telegram и БД;
     - `handleOrderUpdate(update)`, если вернул `false`, то `handleProductUpdate(update)`;
     - исключение из обработчика: в лог только `update_id` и имя ошибки, ответ 500, чтобы Telegram прислал апдейт снова.
  6. Заглушки: `handleOrderUpdate(update): Promise<boolean>` и `handleProductUpdate(update): Promise<boolean>` возвращают `false`. TG-06 и TG-07 заменят содержимое, сигнатуры не менять.
  7. Админский route (доступ уже закрывает `src/middleware.ts`, его не менять):
     - `GET`: состояние через `getWebhookInfo`; `hasError` равен наличию `last_error_date` за последний час.
     - `POST`: по порядку отказать 409 с понятным текстом, если `process.env.VERCEL_ENV !== "production"`; нет токена или пустой `TELEGRAM_ADMIN_IDS`; адрес не `https://`; `prisma.telegramDialog.count()` упал ("База ще не готова. Напишіть тому, хто підтримує сайт"). Затем `setWebhook` с `url`, `secret_token`, `allowed_updates: ["message", "callback_query"]`, `max_connections: 10`, `drop_pending_updates: true`. Отказ Telegram: 502.
     - `DELETE`: такая же проверка `VERCEL_ENV`, затем `deleteWebhook` с `drop_pending_updates: true`.
  8. `TelegramBotControl` на странице "Огляд" под карточками: заголовок "Бот у Telegram", состояние "Увімкнено" / "Вимкнено" / "Не налаштовано", одна кнопка "Увімкнути" или "Вимкнути" (выключение с подтверждением), кнопка неактивна во время запроса, ошибка текстом рядом. Состояние грузится из браузера после открытия страницы, чтобы Telegram не тормозил "Огляд".
- Критерии приемки:
  - тесты webhook route: 401 без заголовка и с неверным; чужой id дает 200, обработчики и `fetch` не вызваны; пустой список id никого не пускает; порядок обработчиков; исключение дает 500 и лог без текста апдейта;
  - тесты админского route: не production дает 409 без `fetch`; ошибка таблицы дает 409; параметры `setWebhook`; ответ не содержит ни токена, ни секрета;
  - тесты `bot-api` и `webhook-config`: токен скрыт в логах, файл больше 5 МБ отклонен, секрет подходит под `^[A-Za-z0-9_-]{1,256}$`;
  - `npx prisma validate` проходит; `grep -n "ENABLE ROW LEVEL SECURITY" prisma/migrations/20261222120000_add_telegram_dialog/migration.sql` находит строку;
  - `БАЗА`.
- Модель: sonnet
- Зависимости: нет. Параллельная.

### TG-05. Общая логика создания товара и загрузки фото

- Статус: готово (PASS ревьюера opus 2026-12-22)
- Цель: админка и бот создают товар одним кодом. Поведение админки не меняется.
- Файлы:
  - новые: `src/lib/admin/create-product.ts`, `src/lib/admin/create-product.test.ts`, `src/lib/admin/product-image-storage.ts`, `src/lib/admin/product-image-storage.test.ts`
  - `src/app/api/admin/products/route.ts`, `src/app/api/admin/upload/route.ts`
- Входы и выходы:
  - `createProduct(values: ProductFormValues, options?: { id?: string })` возвращает `{ ok: true, product, alreadyExisted: boolean }` или `{ ok: false, reason: "conflict" }`; прочие ошибки бросает.
  - `uploadProductImage({ body, contentType, path?, upsert? })` возвращает `{ ok: true, url }` или `{ ok: false, reason: "not_configured" | "unsupported_type" | "too_large" | "storage", message? }`.
- Сделать:
  1. Перенести из products route `generateSlug`, `generateSku`, цикл из 5 попыток и `prisma.product.create` без изменения логики. Разбор `productFormSchema` остается у вызывающего кода.
  2. Если передан `id`, создать товар с ним. При `P2002` сначала `findUnique` по этому `id` (с `images` и `variants`): нашелся, вернуть его с `alreadyExisted: true`; не нашелся, продолжить обычную логику повтора slug и SKU.
  3. Перенести из upload route клиент Supabase, bucket `product-images`, список MIME, лимит 5 МБ. По умолчанию путь `randomUUID` плюс расширение и `upsert: false`. `path` и `upsert: true` нужны боту, чтобы повтор публикации не плодил файлы.
  4. Оба route становятся тонкими. HTTP-коды и тексты ошибок прежние: 201, 400, 409 у товаров; 400, 500 и `{ url }` у фото.
- Критерии приемки:
  - тесты `createProduct` (prisma замокана): обычное создание; позиции фото; повтор при занятом slug; `conflict` при явно заданном занятом SKU и slug; повтор с тем же `id` возвращает существующий товар и `alreadyExisted: true`; неизвестная ошибка бросается;
  - тесты хранилища (`@supabase/supabase-js` замокан): каждый `reason`, свой `path`, `upsert`;
  - `grep -n "product.create\|createClient" src/app/api/admin/products/route.ts src/app/api/admin/upload/route.ts` ничего не находит;
  - `БАЗА`.
- Модель: sonnet
- Зависимости: нет. Параллельная.

### TG-06. Добавление товара в личке бота

- Статус: готово (PASS ревьюера opus 2026-12-22)
- Цель: человек, который плохо дружит с компьютером, публикует товар с телефона, следуя подсказкам.
- Файлы:
  - `src/lib/telegram/product-dialog/handle.ts` (заменить заглушку)
  - новые в `src/lib/telegram/product-dialog/`: `state.ts`, `state.test.ts`, `store.ts`, `store.test.ts`, `messages.ts`, `publish.ts`, `publish.test.ts`, `handle.test.ts`
  - `docs/admin-guide.md` (раздел 14 и короткая ссылка на него в разделе 10)
- Входы и выходы: `handleProductUpdate(update): Promise<boolean>`; `true`, если апдейт из личного чата (`chat.type === "private"`), иначе `false` без действий. Права уже проверил route.
- Готово из других задач: `callTelegram`, `downloadTelegramFile` (`@/lib/telegram/bot-api`), `createProduct` (`@/lib/admin/create-product`), `uploadProductImage` (`@/lib/admin/product-image-storage`), `productFormSchema`, `getSiteUrl`, модель `TelegramDialog`.
- Сделать:
  1. **Состояние** (`state.ts`, чистая функция `reduce(state, event, catalog)` возвращает новое состояние и список ответов). Поле `data`: `step`, `draftId`, `photos: { fileId, messageId }[]`, `albumIds`, `name`, `categoryId`, `price`, `colorIds`, `sizesByColor`, `colorIndex`, `description`, `publishStartedAt`, `recentUpdateIds`. Прочитанное из БД проверять Zod; битое состояние равно пустому.
     - `draftId = randomUUID()` без дефисов (32 символа). Это важно: `ID_RE` в `src/lib/product-card-data.ts` принимает только `[a-z0-9]{10,40}`, с дефисами товар выпал бы из избранного.
  2. **Хранилище** (`store.ts`): `withDialog(chatId, userId, updateId, fn)`. В `prisma.$transaction(..., { maxWait: 10000, timeout: 10000 })`: `createMany` с `skipDuplicates`, `SELECT ... FOR UPDATE` через параметризованный `$queryRaw`, проверка `updateId` в `recentUpdateIds`, `fn`, запись. Повторный апдейт: ничего не менять и ничего не отправлять.
     - Внутри транзакции использовать только `tx`, не глобальный `prisma`: на проде `connection_limit=1`, иначе взаимная блокировка. Каталог читать до транзакции, Telegram вызывать после нее.
     - Ошибка БД уходит наверх (route ответит 500, Telegram повторит). Ошибка отправки ответа после записи только логируется.
  3. **Начало.** `/start` или "Додати товар" (постоянная кнопка под полем ввода): если есть черновик, спросить "Продовжити" / "Почати спочатку", иначе шаг фото. Фото без черновика само начинает новый.
  4. **Шаги:**
     | Шаг | Что делает человек | Правила |
     | --- | --- | --- |
     | Фото | шлет фото, жмет "Далі" | от 1 до 6 |
     | Назва | текст | от 2 до 120 символов |
     | Категорія | кнопка: раздел, затем подкатегория | только `kind = REGULAR` и `isVisible`; раздел без подкатегорий выбирается сразу |
     | Ціна | текст | понимать `1500`, `1 500`, `1500 грн`, `1500,50`; больше 0 и не больше 100000 |
     | Кольори | кнопки с отметкой, "Далі" | хотя бы один; порядок по имени; не больше 90 кнопок |
     | Розміри | кнопки с отметкой, "Далі" | отдельно для каждого цвета, в тексте имя цвета; хотя бы один размер |
     | Опис | текст или "Пропустити" | до 2000 символов |
     | Перевірка | "Опублікувати" / "Скасувати" | фото, затем текст со всеми полями |
  5. **Фото и альбомы.** Брать самый большой вариант из `photo`. Добавлять, если такого `messageId` еще нет, сортировать по `messageId`, оставлять первые 6; про лишние сказать один раз. На альбом отвечать один раз ("Отримую фото. Коли всі завантажаться, натисніть «Далі»"), на одиночное фото: "Додано фото: 2 з 6". Опоздавшее фото уже известного альбома принимать на любом шаге до публикации. Файл вместо фото: "Надішліть, будь ласка, як фото, а не як файл".
  6. **Кнопки.** `callback_data` вида `p:<первые 8 символов draftId>:<действие>:<id>`, не длиннее 64 байт. Кнопка старого черновика или другого шага: "Ця кнопка вже не діє" и показать текущий шаг. На каждый callback вызывать `answerCallbackQuery`. Отметки цветов и размеров менять через `editMessageReplyMarkup`, без нового сообщения.
  7. **Назад и отмена.** На всех шагах после фото есть "Назад" (введенное сохраняется), в размерах он ведет к предыдущему цвету. "Скасувати" есть везде и переспрашивает "Так, скасувати" / "Ні, продовжити". Неподходящий ввод: коротко объяснить, что ожидается, и дать пример.
  8. **Публикация** (`publish.ts`):
     - Под блокировкой: шаг "Перевірка" сменить на `publishing`, записать `publishStartedAt`. Повторное нажатие: "Публікую, зачекайте хвилинку". Если прошло больше 90 секунд, разрешить новую попытку (процесс оборвался; `maxDuration` 60).
     - Вне транзакции: параллельно скачать фото, проверить сигнатуру JPEG, загрузить с путем `tg-<draftId>-<номер>.jpg` и `upsert: true`. Не удалось хоть одно фото: товар не создавать.
     - Значения как у новой формы: `isPublished: true`, остальные флаги `false`, `discountPrice: null`, `alt` равен названию. Варианты: для каждого выбранного цвета все размеры, `stock` 1 у выбранных и 0 у остальных. Проверить `productFormSchema.safeParse`, затем `createProduct(values, { id: draftId })`; `alreadyExisted` считать успехом.
     - Успех: очистить черновик (сохранив `recentUpdateIds`), прислать "Готово! Товар на сайті", ссылку `/product/<slug>` и кнопку "Додати ще товар". Ошибка: вернуть шаг "Перевірка", данные сохранить, написать "Не вдалося опублікувати. Натисніть «Опублікувати» ще раз".
  9. **Превью.** Одно фото через `sendPhoto`, несколько через `sendMediaGroup`, по `file_id`. Если фото не отправились, текст с кнопками прислать все равно. Описание в превью обрезать, чтобы сообщение было не длиннее 4096 символов.
  10. **Инструкция** в разделе 14 `docs/admin-guide.md`: как добавить товар через бота по шагам; как менять статус заказа кнопками "Підтвердити", "Відправлено" (бот просит ТТН, отвечать именно на его сообщение), "Доставлено", "Скасувати"; кнопки действуют только у людей с доступом; исправить ошибку или вернуть статус можно в админке.
- Критерии приемки:
  - `state.test`: полный путь; каждый неверный ввод; назад с каждого шага; отмена; два цвета с разными размерами; старая кнопка; альбом из 8 фото в случайном порядке дает 6 первых по `messageId` и один ответ;
  - `store.test` (prisma замокана): есть `FOR UPDATE` и передан `tx`; повтор `updateId` не вызывает `fn`; шесть параллельных фото через тестовое хранилище с мьютексом сохраняются все;
  - `publish.test`: два нажатия подряд и повтор апдейта дают один вызов создания; сбой фото не создает товар и сохраняет черновик; попытка после обрыва использует тот же `draftId`; варианты содержат нулевые остатки;
  - `handle.test`: сообщение из группы возвращает `false`; все `callback_data` не длиннее 64 байт;
  - `БАЗА`.
- Модель: sonnet
- Зависимости: TG-04, TG-05. Параллельно с TG-07.

### TG-07. Кнопки статуса под уведомлением о заказе

- Статус: готово (PASS ревьюера opus 2026-12-22)
- Цель: статус заказа меняется из группы без входа в админку.
- Файлы:
  - `src/lib/telegram/order-actions.ts` (заменить заглушку), `src/lib/telegram/order-actions.test.ts` (новый)
  - новые: `src/lib/telegram/order-keyboard.ts`, `src/lib/telegram/order-keyboard.test.ts`
  - `src/lib/notify/telegram.ts`, `src/lib/notify/telegram.test.ts`
  - `src/app/api/orders/route.ts`, `src/app/api/orders/route.test.ts`
  - `src/lib/orders/notify-paid-order.ts`, `src/lib/orders/notify-paid-order.test.ts`
- Входы и выходы: `handleOrderUpdate(update): Promise<boolean>`; `true`, если это кнопка `o:` или ответ с ТТН. `sendTelegramMessage(text, options?: { order?: { id: string; status: string } }): Promise<void>`.
- Готово из TG-04: `callTelegram`, `isWebhookEnabled({ timeoutMs })` из `@/lib/telegram/webhook-config`, типы. Подписи статусов: `ORDER_STATUS_LABELS` из `@/lib/admin/order-labels`.
- Сделать:
  1. **Клавиатура** `buildOrderKeyboard(orderId, status)`, `callback_data` вида `o:<действие>:<orderId>`, не длиннее 64 байт:
     | Статус | Кнопки |
     | --- | --- |
     | NEW | Підтвердити, Відправлено, Скасувати |
     | CONFIRMED | Відправлено, Скасувати |
     | SHIPPED | Доставлено, Скасувати |
     | DELIVERED, CANCELED | нет |
  2. **Уведомление.** Без `options` поведение и тело запроса прежние. С `order`: параллельно отправить текст как сейчас и вызвать `isWebhookEnabled({ timeoutMs: 1500 })`. Если сообщение ушло, получен `message_id` и webhook включен, добавить кнопки через `editMessageReplyMarkup` (таймаут 1500 мс). Любой сбой здесь только логируется, текст повторно не отправлять, исключений не бросать. Оба места вызова передают `order.id` и `order.status`: у оплаченного картой заказа статус уже может быть `CONFIRMED`.
  3. **Права и место.** Route уже проверил `from.id`; в обработчике проверить еще раз через `parseAdminIds`. Действовать только в чате `TELEGRAM_CHAT_ID`, в других чатах ничего не менять. Посторонних молча игнорировать.
  4. **Переходы** только через `prisma.order.updateMany({ where: { id, status: { in: [...] } }, data })`:
     | Действие | Из статусов | В статус |
     | --- | --- | --- |
     | Підтвердити | NEW | CONFIRMED |
     | Відправлено (после ТТН) | NEW, CONFIRMED | SHIPPED и `trackingNumber` |
     | Доставлено | SHIPPED | DELIVERED |
     | Скасувати (после подтверждения) | NEW, CONFIRMED, SHIPPED | CANCELED |

     `count === 1`: обновить клавиатуру и написать в группу "Замовлення LMF-...: Підтверджено (Ім'я)". `count === 0`: прочитать заказ, ответить на callback "Уже: <статус>" и обновить клавиатуру, без сообщения в группу. Заказ не найден: "Замовлення не знайдено".
     `paymentStatus`, остатки и письма не трогать, как и в админке.
  5. **Отмена.** "Скасувати" меняет клавиатуру на "Так, скасувати" / "Ні". "Ні" возвращает клавиатуру по текущему статусу. Если заказ оплачен (`paymentStatus = PAID`), после отмены дописать: "Гроші покупцю бот не повертає, зробіть це окремо".
  6. **ТТН.** "Відправлено" статус не меняет, а отправляет сообщение с `force_reply: true`: "Напишіть номер ТТН для замовлення LMF-... у відповідь на це повідомлення". Ответ принимать, только если `reply_to_message.from.id` равен id бота (часть токена до двоеточия) и весь текст исходного сообщения подходит под этот шаблон (регулярное выражение с `^` и `$`). Именно ответ, потому что в группе бот с обычными настройками приватности не видит других сообщений.
     - Из номера убрать пробелы и дефисы, должно быть ровно 14 цифр. Иначе объяснить и отправить тот же запрос снова.
     - После успеха прислать сообщение с ТТН и кнопками для статуса `SHIPPED`.
     - Заказ уже отправлен: тот же ТТН повторно не обрабатывать (без ответа); другой ТТН не записывать, ответить "ТТН уже збережено. Змінити його можна в адмінці".
  7. На каждый callback вызывать `answerCallbackQuery`. `callback_query.message` может отсутствовать, тогда клавиатуру не менять. Ошибку БД бросать наверх (route ответит 500), ошибки Telegram после записи только логировать.
- Критерии приемки:
  - тесты действий (prisma и `fetch` замоканы): каждый переход; недопустимый переход; повтор того же апдейта не меняет заказ и не пишет в группу; чужой `from.id`; чужой чат; отмена с "Так" и "Ні"; верный и неверный ТТН; ответ на поддельное сообщение не от бота игнорируется;
  - тесты уведомления: прежние тесты без `options` проходят без правок; webhook выключен, таймаут `getWebhookInfo` или ошибка `editMessageReplyMarkup` дают ровно один `sendMessage` и не бросают исключений; токена в логах нет;
  - тесты `orders` и `notify-paid-order` проверяют переданные id и статус;
  - `БАЗА`.
- Модель: sonnet
- Зависимости: TG-04. Параллельно с TG-06.

---

### Делает человек (этап 12)

Порядок важен: сначала таблица, затем код, затем включение бота. Миграция только добавляет таблицу, старая версия сайта ее не замечает.

**До выкатки**
1. В Vercel, Settings, Build and Deployment, проверить, что Build Command не переопределен и не содержит `prisma migrate`. Если содержит, сборка любой ветки с доступом к боевой базе применит миграцию сама: остановиться и сначала убрать.
2. Проверить, какая база задана для Preview. `DEPLOY-CHECKLIST.md` требует отдельную dev-базу. Если там боевая, тестовые заказы и товары в preview попадут в настоящий магазин: лучше задать dev-базу, а до этого в preview ничего не создавать.
3. Убедиться, что в Vercel включена передача системных переменных (нужна `VERCEL_ENV`), а в Production заданы `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `TELEGRAM_ADMIN_IDS`, `NEXT_PUBLIC_SITE_URL`. Адрес сайта должен открываться сразу, без перенаправления (например, с `www` и обратно).

**Миграция**
4. Сделать бэкап боевой базы в Supabase.
5. С локальной машины, с боевыми `DATABASE_URL` и `DIRECT_URL`, выполнить `npx prisma migrate status`. В списке неприменённых должна быть только `20261222120000_add_telegram_dialog`. Если есть другие или база сообщает о расхождении, остановиться.
6. Выполнить `npm run prisma:deploy`, вернуть dev-значения в `.env`. `npm run prisma:migrate` на боевой базе не запускать.
7. В Supabase проверить, что у `TelegramDialog` включен RLS и нет политик.

**Выкатка и включение**
8. Влить ветку и дождаться боевого деплоя. Пока бот не включен, уведомления приходят как раньше, без кнопок.
9. Открыть админку, "Огляд", "Бот у Telegram", нажать "Увімкнути".

**Проверка на телефоне**
10. Добавить тестовый товар с альбомом из 6 фото, дважды быстро нажать "Опублікувати": на сайте должен быть один товар со всеми фото. Затем удалить его. Блокировку строк в настоящей базе автотесты не проверяют, поэтому этот шаг обязателен.
11. Оформить тестовый заказ, пройти "Підтвердити", "Відправлено" с ТТН, "Доставлено"; на втором заказе проверить "Скасувати". С аккаунта не из списка кнопки не должны ничего менять.

**Если что-то пошло не так**
12. Нажать "Вимкнути": уведомления продолжат приходить без кнопок, старые кнопки перестанут действовать. При необходимости откатить деплой в Vercel. Таблицу не удалять, она никому не мешает.
13. После смены токена бота в Vercel и Redeploy снова нажать "Увімкнути": секрет webhook зависит от токена.

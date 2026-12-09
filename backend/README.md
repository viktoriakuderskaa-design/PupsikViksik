# Backend (Cloudflare Worker)

Щоденний збір вакансій → оцінка збігу → база D1 → Telegram-дайджест.

## Перший деплой (з Mac, у папці `~/Projects/PupsikViksik/backend`)
```bash
npm install
npx wrangler login                      # відкриє браузер, увійти в Cloudflare
npx wrangler d1 create offer            # скопіювати database_id з виводу
# вставити database_id у wrangler.toml замість REPLACE_AFTER_wrangler_d1_create
npm run db:migrate                      # створює таблиці в D1
npm run deploy                          # викладає Worker з розкладом
```

## Кабінет (дизайн з прототипу: вакансії, заявки, календар, нетворкінг, калькулятор, статистика, профіль)
Адреса: https://offer.thenose.workers.dev (вхід за паролем).
Після `git pull` один раз:
```bash
npm run db:migrate                      # нові таблиці: settings, поля нетворкінгу
npx wrangler secret put BOARD_PASSWORD  # придумати пароль; вводиться в терміналі, не в чат
npm run deploy
```
Змінити пароль: ще раз `npx wrangler secret put BOARD_PASSWORD` (усі сесії розлогіняться).

## Перевірка
```bash
npm test                                # тести оцінки збігу
npx wrangler tail                       # живі логи Worker
npx wrangler d1 execute offer --remote --command "SELECT source, found, added, error FROM runs ORDER BY id DESC LIMIT 5"
```
Ручний запуск збору локально: `npm run dev`, потім відкрити `http://localhost:8787/__scheduled?cron=0+5+*+*+*`.

## Telegram (пізніше)
Токен ніколи не комітити і не писати в чат:
```bash
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put TELEGRAM_CHAT_ID
npx wrangler secret put TELEGRAM_WEBHOOK_SECRET
```

## Розклад
- `0 5 * * *`: збір + ранковий дайджест (6:00 за Варшавою взимку).
- `0 17 * * SUN`: тижневий підсумок.

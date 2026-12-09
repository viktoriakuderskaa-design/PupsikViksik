---
name: offer-deploy
description: Deploy the Оффер Cloudflare Worker and D1 migrations from GitHub Actions without her Mac, and check that it worked. Use when backend code changes or she says «деплой».
---

# Deploy Оффер (cloud, no Mac)

- **How it runs**:
  - Pushing to `main` with changes under `backend/` runs `.github/workflows/deploy.yml`.
  - The workflow runs `npm ci`, typecheck and tests, then `wrangler d1 migrations apply offer --remote`, then `wrangler deploy`.
  - To run it by hand: `gh api -X POST repos/viktoriakuderskaa-design/PupsikViksik/actions/workflows/deploy.yml/dispatches -f ref=main`.
- **Secrets she sets once** in GitHub → repo Settings → Secrets and variables → Actions. Never ask for them in chat.
  - `CLOUDFLARE_API_TOKEN`: create it in Cloudflare dashboard → My Profile → API Tokens from the «Edit Cloudflare Workers» template, and add the permission Account → D1 → Edit.
  - `CLOUDFLARE_ACCOUNT_ID`: shown on the Workers & Pages overview page.
- **Check the run**:
  - Find it with `gh api 'repos/viktoriakuderskaa-design/PupsikViksik/actions/runs?per_page=5'`, then read its jobs and logs.
  - Afterwards, with the D1 tool: `SELECT source, found, added, error FROM runs ORDER BY id DESC LIMIT 10`.
- **New migration**: add the next `backend/migrations/000N_*.sql`. CI applies it. Never run DDL through the connector.
- **Worker secrets** (`BOARD_PASSWORD`, `TELEGRAM_*`) are set with `wrangler secret put` and survive deploys. She types them herself, never in chat.
- **Fallback** if CI is broken: deploy from her Mac in `~/Projects/PupsikViksik/backend` with `npm run db:migrate && npm run deploy`.
- After a change, update `docs/SYSTEM.md` and the Claude Doc (see `offer-platform`).

---
name: offer-calendar-sync
description: Sync the Оффер board with Viktoria's Google Calendar - push interviews and Luma events (never follow-ups), read her busy times back into D1. Use for the scheduled calendar sync or when she says «синхронізуй календар».
---

# Оффер ↔ Google Calendar

Tools: Google Calendar connector (list_events, create_event, update_event) on her primary calendar, and
`mcp__Cloudflare_Developer_Platform__d1_database_query` on D1 `4ae0244c-01ab-4652-af5d-a0093cbd4dce`.
Calendar times are local Europe/Warsaw, no offset, no trailing Z. Data fixes only; no DDL through the connector.

## 1. What to push (board → calendar)
- Events: settings key `events`, a JSON list of `{id,title,start,end,place,url}`, start/end ISO UTC. Convert them to Warsaw time.
  Item key: `ev:<id>`.
- Interviews only (she asked on 2026-12-18 to keep follow-ups OUT of her calendar; they stay on the board):
  `SELECT v.id, v.title, v.company, v.url, v.status, a.next_step, a.next_at FROM applications a JOIN vacancies v ON v.id = a.vacancy_id WHERE a.next_at IS NOT NULL AND a.next_at >= date('now','-1 day') AND v.status IN ('recruiter','tech')`.
  `next_at` is already local Warsaw time (`YYYY-MM-DDTHH:MM`). Item key: `app:<vacancy id>`.
  - Skip the row if `next_step` mentions a follow-up (`фоллоуап`, `follow`): that is not an interview.
  - Otherwise an interview, 60 minutes, titled `<next_step or "Співбесіда"> · <company or title>`.
  - Never create a follow-up event. If a `[offer:app:` event titled `Фоллоуап…` is found, delete it and drop its key from `gcal_synced`.

## 2. No duplicates
- Settings key `gcal_synced` holds a JSON map `{ "<item key>": {"gcal": "<event id>", "start": "<local start>"} }`.
- Every event you create has the tag `[offer:<item key>]` on the last line of its description (plus the vacancy or Luma URL above it).
- For each item:
  - Key in the map with the same start: skip it.
  - Key in the map with a different start: `update_event` that event's times.
  - Not in the map: search with `list_events fullText "[offer:<key>]"` first, in case an earlier run crashed. Create the event only if none is found.
- Create with `notificationLevel NONE` and no attendees. Never invite anyone and never send anything on her behalf.
- Never delete or edit events without the `[offer:` tag: those are hers.
- Write the updated map back to `gcal_synced`.

## 3. Read her busy times (calendar → board)
- `list_events` for today 00:00 through 14 days ahead, ordered by startTime.
- Leave out:
  - events tagged `[offer:`, because the board shows them already;
  - events she declined;
  - all-day events;
  - events whose availability is FREE.
- Save to settings `gcal_busy` as `{"synced_at":"<now ISO UTC>","items":[{"start":"YYYY-MM-DDTHH:MM","end":"YYYY-MM-DDTHH:MM","title":"<summary>"}]}` in Warsaw local time.
- Upsert with `INSERT INTO settings (key, value, updated_at) VALUES (?1, ?2, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`, passing values as params.
- The board's «Календар» reads this. Free slots are weekdays 10:00–13:00 minus busy times, and «Скопіювати вільні слоти» copies them.

## 4. Finish
Say in one line what you created, updated and read. Do not message her unless something failed.

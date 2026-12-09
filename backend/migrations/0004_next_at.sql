-- Date and time of the next step (interview, follow-up), shown in the calendar and synced to Google Calendar.
ALTER TABLE applications ADD COLUMN next_at TEXT;

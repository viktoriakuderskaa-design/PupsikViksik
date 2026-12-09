export interface Env {
  DB: D1Database;
  TIMEZONE: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
  TELEGRAM_WEBHOOK_SECRET?: string;
  BOARD_PASSWORD?: string;
}

export interface RawVacancy {
  source: string;
  externalId: string;
  url: string;
  title: string;
  company?: string;
  location?: string;
  remote?: boolean;
  salary?: string;
  description?: string;
  publishedAt?: string;
}

export interface Scored {
  score: number;          // 0..100
  tier: 'A' | 'B' | null;
  reasons: string[];
  excluded?: string;      // reason if filtered out
}

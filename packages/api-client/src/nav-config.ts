const isProd = process.env.NODE_ENV === 'production';

/** The parent-facing Upllyft hub. "Back to Upllyft" links and cross-app hand-offs go here. */
const MAIN_URL =
  process.env.NEXT_PUBLIC_APP_MAIN_URL ||
  (isProd ? '' : 'http://localhost:3000');

/** This app's own origin, for absolute links (invitation emails, metadata). */
const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL || (isProd ? '' : 'http://localhost:3010');

export const APP_URLS = {
  main: MAIN_URL,
  organisations: APP_URL,
} as const;

export type AppName = keyof typeof APP_URLS;

/** Where the organisations app sends people who have no organisation to work in. */
export const HUB_FALLBACK_HREF = MAIN_URL || '/';

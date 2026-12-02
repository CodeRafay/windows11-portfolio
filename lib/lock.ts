// Shared by the visitor store (client) and the boot script in app/layout.tsx
// (server-rendered, runs before paint), so it must stay a plain module.

/** localStorage: the last GitHub user, offered on the lock screen. */
export const REMEMBER_KEY = 'visitor';
/** sessionStorage: 'guest' | 'user' while this tab is unlocked. */
export const SESSION_KEY = 'unlocked';

/**
 * Crawlers, link-preview fetchers and audit tools. They skip the lock screen
 * and go straight to the desktop as a guest; people always see it. Inlined
 * into the boot script, so keep it a plain literal.
 */
export const BOT_UA =
	/bot|crawl|spider|slurp|lighthouse|headless|facebookexternalhit|embedly|whatsapp|telegram|preview|pagespeed/i;

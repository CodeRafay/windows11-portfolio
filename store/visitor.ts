import { useSyncExternalStore } from 'react';
import { BOT_UA, REMEMBER_KEY, SESSION_KEY } from '../lib/lock';

export type GitHubVisitor = { login: string; name: string; avatar: string };
/** null = locked, 'guest' = skipped sign-in. */
export type Visitor = GitHubVisitor | 'guest' | null;

// The last GitHub user is remembered across visits so the lock screen can
// offer them, but being signed in lasts only for this tab, like a PC that
// locks between sessions.

const listeners = new Set<() => void>();
// Fallbacks when storage is blocked, so sign-in still works for this visit.
const memory: { remembered: string | null; session: string | null } = {
	remembered: null,
	session: null,
};

const read = (storage: 'local' | 'session') => {
	try {
		return storage === 'local'
			? localStorage.getItem(REMEMBER_KEY)
			: sessionStorage.getItem(SESSION_KEY);
	} catch {
		return storage === 'local' ? memory.remembered : memory.session;
	}
};

const parseUser = (raw: string | null): GitHubVisitor | null => {
	try {
		const v = JSON.parse(raw ?? 'null');
		if (
			typeof v?.login === 'string' &&
			typeof v?.name === 'string' &&
			typeof v?.avatar === 'string' &&
			v.avatar.startsWith('https://avatars.githubusercontent.com/')
		)
			return { login: v.login, name: v.name, avatar: v.avatar };
	} catch {}
	return null;
};

type Snapshot = { visitor: Visitor; remembered: GitHubVisitor | null };

let cache: { key: string; value: Snapshot } | null = null;

const snapshot = (): Snapshot => {
	const remembered = read('local');
	const session = read('session');
	const key = `${remembered}\n${session}`;
	if (cache?.key === key) return cache.value;
	const user = parseUser(remembered);
	const bot = BOT_UA.test(navigator.userAgent);
	const visitor: Visitor =
		bot || session === 'guest' ? 'guest' : session === 'user' ? user : null;
	cache = { key, value: { visitor, remembered: user } };
	return cache.value;
};

const subscribe = (onChange: () => void) => {
	listeners.add(onChange);
	return () => listeners.delete(onChange);
};

const write = (storage: 'local' | 'session', value: string | null) => {
	if (storage === 'local') memory.remembered = value;
	else memory.session = value;
	try {
		const store = storage === 'local' ? localStorage : sessionStorage;
		const key = storage === 'local' ? REMEMBER_KEY : SESSION_KEY;
		if (value === null) store.removeItem(key);
		else store.setItem(key, value);
	} catch {}
};

/** Unlocks this tab, remembering a GitHub user for next time. */
export const signIn = (visitor: GitHubVisitor | 'guest') => {
	if (visitor !== 'guest') write('local', JSON.stringify(visitor));
	write('session', visitor === 'guest' ? 'guest' : 'user');
	listeners.forEach((l) => l());
};

/** Back to the lock screen; the remembered user stays on offer. */
export const lock = () => {
	write('session', null);
	listeners.forEach((l) => l());
};

/** undefined on the server and during hydration, before storage is read. */
export const useVisitor = () =>
	useSyncExternalStore<Visitor | undefined>(
		subscribe,
		() => snapshot().visitor,
		() => undefined,
	);

/** The GitHub user who signed in last, offered on the lock screen. */
export const useRememberedVisitor = () =>
	useSyncExternalStore(
		subscribe,
		() => snapshot().remembered,
		() => null,
	);

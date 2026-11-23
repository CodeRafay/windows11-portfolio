import { useSyncExternalStore } from 'react';

export type GitHubVisitor = { login: string; name: string; avatar: string };
/** null = locked, 'guest' = skipped sign-in. */
export type Visitor = GitHubVisitor | 'guest' | null;

const KEY = 'visitor';
const listeners = new Set<() => void>();
// Fallback when storage is blocked, so sign-in still works for this visit.
let memory: string | null = null;
let cache: { raw: string | null; value: Visitor } = { raw: null, value: null };

const readRaw = () => {
	try {
		return localStorage.getItem(KEY);
	} catch {
		return memory;
	}
};

const parse = (raw: string | null): Visitor => {
	if (raw === 'guest') return 'guest';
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

const getSnapshot = (): Visitor => {
	const raw = readRaw();
	if (raw !== cache.raw) cache = { raw, value: parse(raw) };
	return cache.value;
};

const subscribe = (onChange: () => void) => {
	listeners.add(onChange);
	return () => listeners.delete(onChange);
};

export const setVisitor = (visitor: Visitor) => {
	const raw =
		visitor === null
			? null
			: visitor === 'guest'
				? 'guest'
				: JSON.stringify(visitor);
	memory = raw;
	try {
		if (raw === null) localStorage.removeItem(KEY);
		else localStorage.setItem(KEY, raw);
	} catch {}
	listeners.forEach((l) => l());
};

/** undefined on the server and during hydration, before storage is read. */
export const useVisitor = () =>
	useSyncExternalStore<Visitor | undefined>(
		subscribe,
		getSnapshot,
		() => undefined,
	);

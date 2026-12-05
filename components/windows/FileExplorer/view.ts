import { useSyncExternalStore } from 'react';
import { ITEMS } from './search';

// Explorer's View › layouts, in menu order (Ctrl+Shift+1..8 follow it).
export const VIEWS = [
	'extra-large',
	'large',
	'medium',
	'small',
	'list',
	'details',
	'tiles',
	'content',
] as const;
export type View = (typeof VIEWS)[number];

export type Sort = { column: string; descending: boolean };

const UNITS: Record<string, number> = { B: 1, KB: 1e3, MB: 1e6, GB: 1e9 };

/** "18.4 MB" -> bytes; blank (folders) sorts before every file, like Windows. */
export const sizeValue = (text: string) => {
	const m = /^([\d.,]+)\s*([KMG]?B)$/i.exec(text.trim());
	return m
		? parseFloat(m[1].replace(',', '')) * UNITS[m[2].toUpperCase()]
		: -1;
};

/**
 * Orders the folder's items with CSS `order`, so the pages' own markup is
 * untouched. `columns` are the header labels, matching each row's cells; a
 * cell's `data-sort` (a timestamp) wins over its text. Null restores the
 * page's own order.
 */
export function sortItems(
	root: HTMLElement,
	sort: Sort | null,
	columns: string[],
) {
	const items = [...root.querySelectorAll<HTMLElement>(ITEMS)];
	if (!sort) {
		items.forEach((item) => (item.style.order = ''));
		return;
	}
	const index = columns.indexOf(sort.column);
	const name = (item: HTMLElement) =>
		item.querySelector('p')?.textContent ?? '';
	const value = (item: HTMLElement): string | number => {
		const cell = index > 0 ? item.children[index] : null;
		if (!(cell instanceof HTMLElement)) return name(item);
		const stamp = Number(cell.dataset.sort);
		if (cell.dataset.sort && !Number.isNaN(stamp)) return stamp;
		const text = cell.textContent ?? '';
		return /size/i.test(sort.column) ? sizeValue(text) : text;
	};
	const text = (a: string, b: string) =>
		a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
	const keyed = items.map((item, i) => ({
		item,
		i,
		v: value(item),
		n: name(item),
	}));
	keyed.sort((a, b) => {
		const by =
			typeof a.v === 'number' && typeof b.v === 'number'
				? a.v - b.v
				: text(String(a.v), String(b.v));
		return (sort.descending ? -by : by) || text(a.n, b.n) || a.i - b.i;
	});
	keyed.forEach(({ item }, rank) => (item.style.order = String(rank)));
}

// Per-browser view preferences. Storage can be blocked, so the value also
// lives in memory and a failed write still changes the view for this visit.
const memory = new Map<string, string>();
const listeners = new Set<() => void>();

const read = (key: string) => {
	if (memory.has(key)) return memory.get(key)!;
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
};

export function writePref(key: string, value: string) {
	memory.set(key, value);
	try {
		localStorage.setItem(key, value);
	} catch {
		// Remembered for this visit only.
	}
	listeners.forEach((l) => l());
}

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => listeners.delete(listener);
};

/** A remembered string setting; `fallback` on the server and when unset or invalid. */
export function usePref<T extends string>(
	key: string,
	fallback: T,
	valid: readonly T[],
) {
	const value = useSyncExternalStore(
		subscribe,
		() => read(key),
		() => null,
	);
	return valid.includes(value as T) ? (value as T) : fallback;
}

if (process.env.NODE_ENV !== 'production') {
	console.assert(
		sizeValue('18.4 MB') === 18.4e6 && sizeValue('1 KB') === 1e3,
	);
	console.assert(sizeValue('') === -1 && sizeValue('12 B') === 12);
}

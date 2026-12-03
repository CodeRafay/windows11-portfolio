import grid from '../../../styles/utils/GridList.module.css';
import list from '../../../styles/utils/List.module.css';
import media from '../../../styles/utils/MediaGrid.module.css';

// Every folder page renders its items with one of these, name in the first <p>,
// so the explorer can filter any folder without the pages knowing about search.
export const ITEMS = [list.listItem, grid.item, media.mediaItem]
	.map((c) => `.${c}`)
	.join(', ');

const HIGHLIGHT = 'explorer-search';

/** A Range over [start, start + length) of el's text, across its text nodes. */
function textRange(el: Element, start: number, length: number) {
	const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
	const range = document.createRange();
	const end = start + length;
	let offset = 0;
	let started = false;
	for (let node = walker.nextNode(); node; node = walker.nextNode()) {
		const size = (node as Text).length;
		if (!started && start < offset + size) {
			range.setStart(node, start - offset);
			started = true;
		}
		if (started && end <= offset + size) {
			range.setEnd(node, end - offset);
			return range;
		}
		offset += size;
	}
	return null;
}

/**
 * Hides the items in root whose name doesn't contain the query, highlights
 * the match in the rest and returns how many matched. An empty query shows
 * everything. Only touches `hidden`, which React doesn't manage here.
 */
export function filterItems(root: HTMLElement, raw: string) {
	const query = raw.trim().toLowerCase();
	const ranges: Range[] = [];
	let matches = 0;

	root.querySelectorAll<HTMLElement>(ITEMS).forEach((item) => {
		const name = item.querySelector('p');
		const at = (name?.textContent ?? '').toLowerCase().indexOf(query);
		item.hidden = at < 0;
		if (at < 0) return;
		matches++;
		const range = query && name && textRange(name, at, query.length);
		if (range) ranges.push(range);
	});

	// Home's "Folders (6)" style headers, once nothing under them matches.
	root.querySelectorAll<HTMLElement>(`.${grid.dropdownNav}`).forEach(
		(nav) => {
			nav.hidden =
				!!query &&
				!nav.nextElementSibling?.querySelector(
					`:is(${ITEMS}):not([hidden])`,
				);
		},
	);

	if ('highlights' in CSS) {
		if (ranges.length)
			CSS.highlights.set(HIGHLIGHT, new Highlight(...ranges));
		else CSS.highlights.delete(HIGHLIGHT);
	}
	return matches;
}

export const clearHighlight = () => {
	if ('highlights' in CSS) CSS.highlights.delete(HIGHLIGHT);
};

const HISTORY_KEY = 'explorer-searches';
const HISTORY_SIZE = 5;

// Per-browser convenience only: storage can be blocked or cleared, so every
// access is guarded and a failure just means no history.
export function readHistory(): string[] {
	try {
		const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]');
		return Array.isArray(saved)
			? saved.filter((s) => typeof s === 'string').slice(0, HISTORY_SIZE)
			: [];
	} catch {
		return [];
	}
}

function writeHistory(entries: string[]) {
	try {
		localStorage.setItem(HISTORY_KEY, JSON.stringify(entries));
	} catch {
		// Storage unavailable; history is optional.
	}
}

/** Moves a search to the top of the history, without duplicates. */
export function rememberSearch(raw: string) {
	const search = raw.trim();
	if (!search) return;
	const rest = readHistory().filter(
		(s) => s.toLowerCase() !== search.toLowerCase(),
	);
	writeHistory([search, ...rest].slice(0, HISTORY_SIZE));
}

export const clearHistory = () => writeHistory([]);

// Pure text helpers for Notepad: no React, no DOM.

/** 1-based line and column of a caret position, as Notepad's status bar. */
export function lineCol(text: string, index: number) {
	const before = text.slice(0, index);
	const line = before.split('\n').length;
	const col = index - (before.lastIndexOf('\n') + 1) + 1;
	return { line, col };
}

/** Caret index at the start of a 1-based line, or null past the end. */
export function lineStart(text: string, line: number) {
	if (line < 1) return null;
	let index = 0;
	for (let n = 1; n < line; n++) {
		const next = text.indexOf('\n', index);
		if (next < 0) return null;
		index = next + 1;
	}
	return index;
}

/**
 * Case-insensitive search from `from`, wrapping around like Notepad.
 * Forwards finds the first match at or after `from`; backwards the last
 * match that starts before it.
 */
export function findText(
	text: string,
	query: string,
	from: number,
	backwards = false,
) {
	if (!query) return -1;
	const hay = text.toLowerCase();
	const needle = query.toLowerCase();
	if (backwards) {
		const before = from > 0 ? hay.lastIndexOf(needle, from - 1) : -1;
		return before >= 0 ? before : hay.lastIndexOf(needle);
	}
	const after = hay.indexOf(needle, from);
	return after >= 0 ? after : hay.indexOf(needle);
}

/** Replaces every case-insensitive match; returns the new text and count. */
export function replaceAll(text: string, query: string, replacement: string) {
	if (!query) return { text, count: 0 };
	const pattern = new RegExp(
		query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
		'gi',
	);
	let count = 0;
	const result = text.replace(pattern, () => {
		count++;
		return replacement;
	});
	return { text: result, count };
}

/** A safe download name: no path separators, .txt unless it has a type. */
export function fileName(raw: string) {
	const name = raw.trim().replace(/[\\/:*?"<>|]/g, '') || 'Untitled';
	return /\.[a-z0-9]+$/i.test(name) ? name : `${name}.txt`;
}

// Self-check in development: cheap, and catches off-by-ones in the caret maths.
if (process.env.NODE_ENV !== 'production') {
	const t = 'ab\ncde\n\nf';
	console.assert(lineCol(t, 0).line === 1 && lineCol(t, 0).col === 1);
	console.assert(lineCol(t, 4).line === 2 && lineCol(t, 4).col === 2);
	console.assert(lineStart(t, 3) === 7 && lineStart(t, 9) === null);
	console.assert(findText(t, 'C', 0) === 4);
	console.assert(findText(t, 'a', 5) === 0, 'wraps around');
	console.assert(findText(t, 'd', 5, true) === 4);
	console.assert(replaceAll('Aa a', 'a', 'x').count === 3);
	console.assert(fileName('my/notes') === 'mynotes.txt');
}

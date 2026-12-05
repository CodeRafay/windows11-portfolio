'use client';

import Image from 'next/image';
import {
	type ChangeEvent,
	type KeyboardEvent,
	type ReactNode,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from 'react';
import { LuArrowDown, LuArrowUp, LuReplace, LuX } from 'react-icons/lu';
import { useWindowActions } from '../../../hooks/useWindowManager';
import { useWindowStore } from '../../../store/windows';
import {
	type MenuItem,
	useContextMenu,
} from '../../modules/ContextMenu/ContextMenu';
import DraggableWindow from '../../utils/DraggableWindow/DraggableWindow';
import { DialogPortal } from '../ConfirmDialog/ConfirmDialog';
import Dialog from '../Dialog/Dialog';
import styles from './Notepad.module.css';
import { fileName, findText, lineCol, lineStart, replaceAll } from './text';

type Props = {
	/** Shown on the first tab, like Windows 11 Notepad. */
	fileName: string;
	initialText: string;
};

type Doc = {
	id: string;
	name: string;
	text: string;
	/** Text as last saved (or opened); differs while there are changes. */
	saved: string;
	/** Undo and redo snapshots, newest last / first. */
	past: string[];
	future: string[];
	/** Caret, restored when switching back to the tab. */
	sel: [number, number];
};

type Settings = {
	wrap: boolean;
	statusBar: boolean;
	zoom: number;
	family: string;
	size: number;
};

type Modal =
	| { kind: 'save'; docId: string; then: () => void }
	| { kind: 'saveAs'; docId: string; then?: () => void }
	| { kind: 'goto' }
	| { kind: 'font' }
	| { kind: 'error'; message: string };

type Find = {
	replace: boolean;
	query: string;
	with: string;
	status: string;
	/** Start of the match the highlight marks as current. */
	current: number;
};

type MenuId = 'file' | 'edit' | 'view';

const ICON = '/icons/notepad/notepad.png';
const FONTS = [
	'Consolas',
	'Cascadia Mono',
	'Lucida Console',
	'Courier New',
	'Segoe UI',
	'Arial',
];
const SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36];
const DEFAULTS: Settings = {
	wrap: true,
	statusBar: true,
	zoom: 100,
	family: 'Consolas',
	size: 14,
};
const HISTORY = 200;
const MAX_OPEN = 1_000_000;
const MENUS: MenuId[] = ['file', 'edit', 'view'];
const noop = () => {};

const makeDoc = (id: string, name: string, text: string): Doc => ({
	id,
	name,
	text,
	saved: text,
	past: [],
	future: [],
	sel: [0, 0],
});

const isDirty = (d: Doc) => d.text !== d.saved;

/** Downloads text as a file, with Windows line endings like real Notepad. */
function download(name: string, text: string) {
	const blob = new Blob([text.replace(/\r?\n/g, '\r\n')], {
		type: 'text/plain;charset=utf-8',
	});
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = name;
	a.click();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Prints only the text, in the current font, from a throwaway iframe. */
function printText(text: string, family: string, size: number) {
	const frame = document.createElement('iframe');
	frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
	document.body.append(frame);
	const doc = frame.contentDocument!;
	const pre = doc.createElement('pre');
	pre.textContent = text;
	pre.style.cssText = `font: ${size}px ${family}, monospace; white-space: pre-wrap; margin: 0`;
	doc.body.append(pre);
	frame.contentWindow!.focus();
	frame.contentWindow!.print();
	setTimeout(() => frame.remove(), 1000);
}

function Notepad({ fileName: firstName, initialText }: Props) {
	// Keyed on the window session so a relaunched Notepad shows the file
	// again instead of the tabs and edits from before it was closed.
	const session = useWindowStore((s) => s.windows.notepad.session);
	const fresh = () => ({
		session,
		docs: [makeDoc('d0', firstName, initialText)],
		active: 'd0',
	});
	const [state, setState] = useState(fresh);
	if (state.session !== session) setState(fresh());
	const { docs, active } = state;
	const doc = docs.find((d) => d.id === active) ?? docs[0];
	const dirty = isDirty(doc);

	const [settings, setSettings] = useState(DEFAULTS);
	const [modal, setModal] = useState<Modal | null>(null);
	const [find, setFind] = useState<Find | null>(null);
	const { closeWindow } = useWindowActions();
	const menu = useContextMenu();

	const area = useRef<HTMLTextAreaElement>(null);
	const mirror = useRef<HTMLDivElement>(null);
	const fileInput = useRef<HTMLInputElement>(null);
	const menuButtons = useRef<Partial<Record<MenuId, HTMLButtonElement>>>({});
	const pendingSel = useRef<[number, number] | null>(null);
	const lastEdit = useRef(0);
	const nextId = useRef(1);

	const updateDoc = (id: string, change: (d: Doc) => Doc) =>
		setState((s) => ({
			...s,
			docs: s.docs.map((d) => (d.id === id ? change(d) : d)),
		}));

	// Put the caret where an edit or a tab switch left it, after React
	// has written the new value.
	useLayoutEffect(() => {
		const sel = pendingSel.current;
		if (!sel || !area.current) return;
		pendingSel.current = null;
		area.current.setSelectionRange(sel[0], sel[1]);
	});

	const focusArea = () => area.current?.focus({ preventScroll: true });
	const selection = (): [number, number] => {
		const el = area.current;
		return el ? [el.selectionStart, el.selectionEnd] : doc.sel;
	};

	/**
	 * Every edit goes through here. A pause of a second or a typed space or
	 * newline starts a new undo step, so Undo removes words, not letters.
	 */
	const commit = (text: string, sel: [number, number], typedAt?: number) => {
		// Typing passes the event's timestamp and groups; anything else
		// (menu commands, find/replace, paste) is always its own step.
		// A new word (a letter typed after a space) also starts a step, so
		// Undo takes back "world" and leaves "Hello there ".
		const before = text.slice(0, sel[0]);
		const step =
			typedAt === undefined ||
			typedAt - lastEdit.current > 1000 ||
			(/\s\S$/.test(before) && before.length > 1);
		if (typedAt !== undefined) lastEdit.current = typedAt;
		updateDoc(doc.id, (d) =>
			d.text === text
				? { ...d, sel }
				: {
						...d,
						text,
						sel,
						future: [],
						past: step
							? [...d.past, d.text].slice(-HISTORY)
							: d.past,
					},
		);
		pendingSel.current = sel;
	};

	const replaceSelection = (insert: string) => {
		const [a, b] = selection();
		const pos = a + insert.length;
		commit(doc.text.slice(0, a) + insert + doc.text.slice(b), [pos, pos]);
		focusArea();
	};

	const onChange = (e: ChangeEvent<HTMLTextAreaElement>) =>
		commit(
			e.target.value,
			[e.target.selectionStart, e.target.selectionEnd],
			e.timeStamp,
		);

	const trackCaret = () => {
		const [a, b] = selection();
		if (a !== doc.sel[0] || b !== doc.sel[1]) {
			updateDoc(doc.id, (d) => ({ ...d, sel: [a, b] }));
		}
	};

	// ---------- undo ----------

	const caretAtChange = (from: string, to: string) => {
		let i = 0;
		while (i < from.length && i < to.length && from[i] === to[i]) i++;
		return i;
	};

	const undo = () => {
		if (!doc.past.length) return;
		const prev = doc.past.at(-1)!;
		const at = caretAtChange(doc.text, prev);
		updateDoc(doc.id, (d) => ({
			...d,
			text: prev,
			past: d.past.slice(0, -1),
			future: [d.text, ...d.future].slice(0, HISTORY),
		}));
		pendingSel.current = [at, at];
		focusArea();
	};

	const redo = () => {
		if (!doc.future.length) return;
		const next = doc.future[0];
		const at = caretAtChange(doc.text, next);
		updateDoc(doc.id, (d) => ({
			...d,
			text: next,
			past: [...d.past, d.text].slice(-HISTORY),
			future: d.future.slice(1),
		}));
		pendingSel.current = [at, at];
		focusArea();
	};

	// ---------- tabs and files ----------

	const switchTo = (id: string) => {
		const target = docs.find((d) => d.id === id);
		if (!target || id === active) return;
		setState((s) => ({ ...s, active: id }));
		pendingSel.current = target.sel;
		setFind(null);
		focusArea();
	};

	const newTab = () => {
		const id = `d${nextId.current++}`;
		setState((s) => ({
			...s,
			docs: [...s.docs, makeDoc(id, 'Untitled', '')],
			active: id,
		}));
		pendingSel.current = [0, 0];
		focusArea();
	};

	/** Windows' "Do you want to save changes?" before losing work. */
	const confirmDiscard = (d: Doc, then: () => void) => {
		if (!isDirty(d)) return then();
		if (d.id !== active) setState((s) => ({ ...s, active: d.id }));
		setModal({ kind: 'save', docId: d.id, then });
	};

	const newFile = () =>
		confirmDiscard(doc, () => {
			updateDoc(doc.id, () => makeDoc(doc.id, 'Untitled', ''));
			pendingSel.current = [0, 0];
			focusArea();
		});

	const closeTab = (id: string) => {
		const d = docs.find((x) => x.id === id);
		if (!d) return;
		confirmDiscard(d, () => {
			if (docs.length === 1) return closeWindow('notepad');
			const index = docs.findIndex((x) => x.id === id);
			const rest = docs.filter((x) => x.id !== id);
			const next = rest[Math.min(index, rest.length - 1)];
			setState((s) => ({
				...s,
				docs: s.docs.filter((x) => x.id !== id),
				active: s.active === id ? next.id : s.active,
			}));
			if (active === id) pendingSel.current = next.sel;
		});
	};

	const exit = () => {
		const unsaved = docs.filter(isDirty);
		const step = (i: number): void =>
			i >= unsaved.length
				? closeWindow('notepad')
				: confirmDiscard(unsaved[i], () => step(i + 1));
		step(0);
	};

	const writeFile = (d: Doc, name: string) => {
		download(name, d.text);
		updateDoc(d.id, (x) => ({ ...x, name, saved: x.text }));
	};

	const save = (d: Doc = doc, then?: () => void) => {
		if (d.name === 'Untitled') {
			setModal({ kind: 'saveAs', docId: d.id, then });
			return;
		}
		writeFile(d, d.name);
		then?.();
	};

	const onFileChosen = async (e: ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		e.target.value = '';
		if (!file) return;
		if (file.size > MAX_OPEN) {
			setModal({
				kind: 'error',
				message: `${file.name} is too large to open here. Notepad on this site opens files up to 1 MB.`,
			});
			return;
		}
		const raw = await file.text();
		if (raw.includes('\0')) {
			setModal({
				kind: 'error',
				message: `${file.name} doesn't look like a text file.`,
			});
			return;
		}
		const text = raw.replace(/\r\n?/g, '\n');
		// Like Notepad: an untouched blank tab is reused, otherwise a new tab.
		const reuse = doc.name === 'Untitled' && !doc.text && !dirty;
		const id = reuse ? doc.id : `d${nextId.current++}`;
		setState((s) => ({
			...s,
			active: id,
			docs: reuse
				? s.docs.map((d) =>
						d.id === id ? makeDoc(id, file.name, text) : d,
					)
				: [...s.docs, makeDoc(id, file.name, text)],
		}));
		pendingSel.current = [0, 0];
		focusArea();
	};

	// ---------- edit ----------

	const selectedText = () => {
		const [a, b] = selection();
		return doc.text.slice(a, b);
	};

	const copy = async (cut: boolean) => {
		const text = selectedText();
		if (!text) return;
		try {
			await navigator.clipboard.writeText(text);
			if (cut) replaceSelection('');
		} catch {
			setModal({
				kind: 'error',
				message: `The browser blocked clipboard access. Use Ctrl+${cut ? 'X' : 'C'} instead.`,
			});
		}
	};

	const paste = async () => {
		try {
			replaceSelection(await navigator.clipboard.readText());
		} catch {
			setModal({
				kind: 'error',
				message:
					'The browser blocked clipboard access. Use Ctrl+V instead.',
			});
		}
	};

	const timeDate = () => {
		const now = new Date();
		replaceSelection(
			`${now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} ${now.toLocaleDateString()}`,
		);
	};

	// ---------- find and replace ----------

	const openFind = (replace: boolean) =>
		setFind((f) => ({
			replace,
			query: selectedText().split('\n')[0] || f?.query || '',
			with: f?.with ?? '',
			status: '',
			current: -1,
		}));

	/** Scrolls the textarea so a match is in view, using the mirror's layout. */
	const reveal = (index: number) => {
		requestAnimationFrame(() => {
			const mark = mirror.current?.querySelector<HTMLElement>(
				`[data-at="${index}"]`,
			);
			const el = area.current;
			if (!mark || !el) return;
			if (
				mark.offsetTop < el.scrollTop ||
				mark.offsetTop + mark.offsetHeight >
					el.scrollTop + el.clientHeight
			) {
				el.scrollTop = mark.offsetTop - el.clientHeight / 3;
			}
			el.scrollLeft = Math.max(0, mark.offsetLeft - el.clientWidth / 2);
		});
	};

	const findNext = (backwards = false) => {
		if (!find?.query) return openFind(false);
		const [a, b] = selection();
		const from = backwards ? a : find.current >= 0 ? find.current + 1 : b;
		const at = findText(doc.text, find.query, from, backwards);
		if (at < 0) {
			setFind({
				...find,
				status: `Can't find "${find.query}"`,
				current: -1,
			});
			return;
		}
		const end = at + find.query.length;
		area.current?.setSelectionRange(at, end);
		updateDoc(doc.id, (d) => ({ ...d, sel: [at, end] }));
		setFind({ ...find, status: '', current: at });
		reveal(at);
	};

	const replaceOne = () => {
		if (!find?.query) return;
		const [a, b] = selection();
		if (doc.text.slice(a, b).toLowerCase() === find.query.toLowerCase()) {
			const text = doc.text.slice(0, a) + find.with + doc.text.slice(b);
			const pos = a + find.with.length;
			commit(text, [pos, pos]);
			const at = findText(text, find.query, pos);
			setFind({ ...find, status: '', current: at });
			if (at >= 0) {
				pendingSel.current = [at, at + find.query.length];
				reveal(at);
			}
			return;
		}
		findNext();
	};

	const replaceEvery = () => {
		if (!find?.query) return;
		const result = replaceAll(doc.text, find.query, find.with);
		if (result.count) commit(result.text, [0, 0]);
		setFind({
			...find,
			current: -1,
			status: result.count
				? `Replaced ${result.count} ${result.count === 1 ? 'match' : 'matches'}`
				: `Can't find "${find.query}"`,
		});
	};

	// ---------- view ----------

	const zoomBy = (delta: number) =>
		setSettings((s) => ({
			...s,
			zoom: Math.min(500, Math.max(10, s.zoom + delta)),
		}));

	// Ctrl+wheel zooms the text, as in Notepad. Needs a non-passive listener
	// to stop the browser zooming the whole page instead. A callback ref, not
	// an effect: the textarea only mounts once the window first opens.
	const attachArea = useCallback((el: HTMLTextAreaElement | null) => {
		area.current = el;
		if (!el) return;
		const onWheel = (e: WheelEvent) => {
			if (!e.ctrlKey) return;
			e.preventDefault();
			const delta = e.deltaY < 0 ? 10 : -10;
			setSettings((s) => ({
				...s,
				zoom: Math.min(500, Math.max(10, s.zoom + delta)),
			}));
		};
		el.addEventListener('wheel', onWheel, { passive: false });
		return () => el.removeEventListener('wheel', onWheel);
	}, []);

	// ---------- menus ----------

	const [selA, selB] = doc.sel;
	const hasSelection = selA !== selB;
	const menuItems: Record<MenuId, MenuItem[]> = {
		file: [
			{ label: 'New tab', onSelect: newTab },
			{ label: 'New', onSelect: newFile },
			{ label: 'New window', onSelect: noop, disabled: true },
			{
				label: 'Open…',
				shortcut: 'Ctrl+O',
				onSelect: () => fileInput.current?.click(),
			},
			{ label: 'Save', shortcut: 'Ctrl+S', onSelect: () => save() },
			{
				label: 'Save as…',
				shortcut: 'Ctrl+Shift+S',
				onSelect: () => setModal({ kind: 'saveAs', docId: doc.id }),
			},
			'separator',
			{ label: 'Page setup', onSelect: noop, disabled: true },
			{
				label: 'Print…',
				shortcut: 'Ctrl+P',
				onSelect: () =>
					printText(doc.text, settings.family, settings.size),
			},
			'separator',
			{ label: 'Close tab', onSelect: () => closeTab(doc.id) },
			{ label: 'Exit', onSelect: exit },
		],
		edit: [
			{
				label: 'Undo',
				shortcut: 'Ctrl+Z',
				onSelect: undo,
				disabled: !doc.past.length,
			},
			{
				label: 'Redo',
				shortcut: 'Ctrl+Y',
				onSelect: redo,
				disabled: !doc.future.length,
			},
			'separator',
			{
				label: 'Cut',
				shortcut: 'Ctrl+X',
				onSelect: () => copy(true),
				disabled: !hasSelection,
			},
			{
				label: 'Copy',
				shortcut: 'Ctrl+C',
				onSelect: () => copy(false),
				disabled: !hasSelection,
			},
			{ label: 'Paste', shortcut: 'Ctrl+V', onSelect: paste },
			{
				label: 'Delete',
				shortcut: 'Del',
				onSelect: () => replaceSelection(''),
				disabled: !hasSelection,
			},
			'separator',
			{
				label: 'Find…',
				shortcut: 'Ctrl+F',
				onSelect: () => openFind(false),
			},
			{
				label: 'Find next',
				shortcut: 'F3',
				onSelect: () => findNext(false),
				disabled: !find?.query,
			},
			{
				label: 'Find previous',
				shortcut: 'Shift+F3',
				onSelect: () => findNext(true),
				disabled: !find?.query,
			},
			{
				label: 'Replace…',
				shortcut: 'Ctrl+H',
				onSelect: () => openFind(true),
			},
			{
				label: 'Go to…',
				shortcut: 'Ctrl+G',
				onSelect: () => setModal({ kind: 'goto' }),
			},
			'separator',
			{
				label: 'Select all',
				shortcut: 'Ctrl+A',
				onSelect: () => {
					focusArea();
					area.current?.select();
				},
			},
			{ label: 'Time/Date', shortcut: 'F5', onSelect: timeDate },
			'separator',
			{ label: 'Font…', onSelect: () => setModal({ kind: 'font' }) },
		],
		view: [
			{
				label: 'Zoom in',
				shortcut: 'Ctrl+Plus',
				onSelect: () => zoomBy(10),
			},
			{
				label: 'Zoom out',
				shortcut: 'Ctrl+Minus',
				onSelect: () => zoomBy(-10),
			},
			{
				label: 'Restore default zoom',
				shortcut: 'Ctrl+0',
				onSelect: () => setSettings((s) => ({ ...s, zoom: 100 })),
			},
			'separator',
			{
				label: 'Status bar',
				checked: settings.statusBar,
				onSelect: () =>
					setSettings((s) => ({ ...s, statusBar: !s.statusBar })),
			},
			{
				label: 'Word wrap',
				checked: settings.wrap,
				onSelect: () => setSettings((s) => ({ ...s, wrap: !s.wrap })),
			},
		],
	};

	const openMenu = (id: MenuId) => {
		const button = menuButtons.current[id];
		if (!button) return;
		const r = button.getBoundingClientRect();
		menu.open({
			x: r.left,
			y: r.bottom + 2,
			placement: 'below',
			items: menuItems[id],
			owner: button,
			id,
			onArrow: (dir) =>
				openMenu(
					MENUS[
						(MENUS.indexOf(id) + dir + MENUS.length) % MENUS.length
					],
				),
		});
	};

	// ---------- keyboard ----------

	// Only shortcuts the browser lets a page take; Ctrl+N/T/W/Tab stay the
	// browser's, so New tab and Close tab live in the menu and tab strip.
	const onKeyDown = (e: KeyboardEvent) => {
		const key = e.key.toLowerCase();
		const ctrl = e.ctrlKey || e.metaKey;
		const run = (action: () => unknown) => {
			e.preventDefault();
			e.stopPropagation();
			action();
		};
		if (e.altKey && !ctrl) {
			const id = ({ f: 'file', e: 'edit', v: 'view' } as const)[
				key as 'f' | 'e' | 'v'
			];
			if (id) run(() => openMenu(id));
			return;
		}
		if (e.key === 'F3') return run(() => findNext(e.shiftKey));
		if (e.key === 'F5') return run(timeDate);
		if (!ctrl) return;
		if (key === 's')
			return run(() =>
				e.shiftKey
					? setModal({ kind: 'saveAs', docId: doc.id })
					: save(),
			);
		if (key === 'o') return run(() => fileInput.current?.click());
		if (key === 'p')
			return run(() =>
				printText(doc.text, settings.family, settings.size),
			);
		if (key === 'z' && !e.shiftKey) return run(undo);
		if (key === 'y' || (key === 'z' && e.shiftKey)) return run(redo);
		if (key === 'f') return run(() => openFind(false));
		if (key === 'h') return run(() => openFind(true));
		if (key === 'g') return run(() => setModal({ kind: 'goto' }));
		if (key === '=' || key === '+') return run(() => zoomBy(10));
		if (key === '-') return run(() => zoomBy(-10));
		if (key === '0')
			return run(() => setSettings((s) => ({ ...s, zoom: 100 })));
	};

	// ---------- render ----------

	const fontSize = (settings.size * settings.zoom) / 100;
	const textStyle = {
		fontFamily: `${settings.family}, Consolas, monospace`,
		fontSize: `${fontSize}px`,
	};
	const { line, col } = lineCol(doc.text, selA);

	// Highlights drawn under the transparent textarea while finding.
	const highlights = (): ReactNode[] => {
		const q = find?.query.toLowerCase();
		if (!q) return [doc.text];
		const out: ReactNode[] = [];
		const hay = doc.text.toLowerCase();
		let last = 0;
		for (
			let at = hay.indexOf(q);
			at >= 0;
			at = hay.indexOf(q, at + q.length)
		) {
			out.push(doc.text.slice(last, at));
			out.push(
				<mark
					key={at}
					data-at={at}
					className={
						at === find!.current ? styles.current : undefined
					}
				>
					{doc.text.slice(at, at + q.length)}
				</mark>,
			);
			last = at + q.length;
		}
		out.push(doc.text.slice(last));
		return out;
	};

	const modalDoc =
		modal && 'docId' in modal
			? docs.find((d) => d.id === modal.docId)
			: undefined;

	return (
		<DraggableWindow
			windowId="notepad"
			tabbed
			topTitle={dirty ? `*${doc.name}` : doc.name}
			topIcon={<Image src={ICON} alt="ico" width={20} height={20} />}
			tabs={{
				tabs: docs.map((d) => ({
					id: d.id,
					title: d.name,
					dirty: isDirty(d),
				})),
				active: doc.id,
				onSelect: switchTo,
				onClose: closeTab,
				onNew: newTab,
			}}
		>
			<div className={styles.notepad} onKeyDown={onKeyDown}>
				<nav className={styles.menuBar} aria-label="Menu bar">
					{MENUS.map((id) => (
						<button
							key={id}
							type="button"
							ref={(el) => {
								if (el) menuButtons.current[id] = el;
							}}
							className={
								menu.openId === id ? styles.menuOpen : ''
							}
							aria-haspopup="menu"
							aria-expanded={menu.openId === id}
							onClick={() =>
								menu.openId === id ? menu.close() : openMenu(id)
							}
							onMouseEnter={() => {
								if (menu.openId && menu.openId !== id)
									openMenu(id);
							}}
						>
							{id[0].toUpperCase() + id.slice(1)}
						</button>
					))}
				</nav>

				<section
					className={`${styles.textarea} ${settings.statusBar ? '' : styles.noStatus}`}
				>
					{find?.query && (
						<div
							ref={mirror}
							className={`${styles.mirror} ${settings.wrap ? '' : styles.nowrap}`}
							style={textStyle}
							aria-hidden
						>
							{highlights()}
							{'\n'}
						</div>
					)}
					<textarea
						ref={attachArea}
						name="notepad"
						aria-label={doc.name}
						spellCheck={false}
						value={doc.text}
						wrap={settings.wrap ? 'soft' : 'off'}
						className={settings.wrap ? '' : styles.nowrap}
						style={textStyle}
						onChange={onChange}
						onSelect={trackCaret}
						onScroll={(e) => {
							if (!mirror.current) return;
							mirror.current.scrollTop =
								e.currentTarget.scrollTop;
							mirror.current.scrollLeft =
								e.currentTarget.scrollLeft;
						}}
					/>

					{find && (
						<div className={styles.findBar} role="search">
							<div className={styles.findRow}>
								<input
									autoFocus
									value={find.query}
									placeholder="Find"
									aria-label="Find"
									onChange={(e) =>
										setFind({
											...find,
											query: e.target.value,
											status: '',
											current: -1,
										})
									}
									onKeyDown={(e) => {
										if (e.key === 'Enter') {
											e.preventDefault();
											findNext(e.shiftKey);
										} else if (e.key === 'Escape') {
											setFind(null);
											focusArea();
										}
									}}
								/>
								<button
									type="button"
									aria-label="Find previous"
									title="Find previous (Shift+F3)"
									onClick={() => findNext(true)}
								>
									<LuArrowUp />
								</button>
								<button
									type="button"
									aria-label="Find next"
									title="Find next (F3)"
									onClick={() => findNext(false)}
								>
									<LuArrowDown />
								</button>
								<button
									type="button"
									aria-label={
										find.replace
											? 'Hide replace'
											: 'Show replace'
									}
									aria-pressed={find.replace}
									onClick={() =>
										setFind({
											...find,
											replace: !find.replace,
										})
									}
								>
									<LuReplace />
								</button>
								<button
									type="button"
									aria-label="Close find"
									onClick={() => {
										setFind(null);
										focusArea();
									}}
								>
									<LuX />
								</button>
							</div>
							{find.replace && (
								<div className={styles.findRow}>
									<input
										value={find.with}
										placeholder="Replace"
										aria-label="Replace with"
										onChange={(e) =>
											setFind({
												...find,
												with: e.target.value,
											})
										}
										onKeyDown={(e) => {
											if (e.key === 'Enter') {
												e.preventDefault();
												replaceOne();
											}
										}}
									/>
									<button
										type="button"
										className={styles.textButton}
										onClick={replaceOne}
									>
										Replace
									</button>
									<button
										type="button"
										className={styles.textButton}
										onClick={replaceEvery}
									>
										Replace all
									</button>
								</div>
							)}
							{find.status && (
								<p className={styles.findStatus} role="status">
									{find.status}
								</p>
							)}
						</div>
					)}
				</section>

				{settings.statusBar && (
					<footer className={styles.footer}>
						<div>
							<p>
								Ln {line}, Col {col}
							</p>
							<p>
								{doc.text.length.toLocaleString()}{' '}
								{doc.text.length === 1
									? 'character'
									: 'characters'}
							</p>
						</div>
						<div>
							<p>{settings.zoom}%</p>
							<p>Windows (CRLF)</p>
							<p>UTF-8</p>
						</div>
					</footer>
				)}

				<input
					ref={fileInput}
					type="file"
					accept=".txt,.md,.log,.csv,.json,.xml,.html,.css,.js,.ts,text/*"
					hidden
					onChange={onFileChosen}
				/>
			</div>
			{menu.element}
			{modal && (
				<NotepadModal
					modal={modal}
					doc={modalDoc}
					settings={settings}
					text={doc.text}
					onClose={() => setModal(null)}
					onSave={(d, then) => {
						setModal(null);
						save(d, then);
					}}
					onSaveAs={(d, name, then) => {
						setModal(null);
						writeFile(d, fileName(name));
						then?.();
					}}
					onGoto={(index) => {
						setModal(null);
						pendingSel.current = [index, index];
						focusArea();
						updateDoc(doc.id, (d) => ({
							...d,
							sel: [index, index],
						}));
					}}
					onFont={(family, size) => {
						setModal(null);
						setSettings((s) => ({ ...s, family, size }));
					}}
				/>
			)}
		</DraggableWindow>
	);
}

/** Notepad's dialogs, all in the Windows message-box style. */
function NotepadModal({
	modal,
	doc,
	settings,
	text,
	onClose,
	onSave,
	onSaveAs,
	onGoto,
	onFont,
}: {
	modal: Modal;
	doc?: Doc;
	settings: Settings;
	text: string;
	onClose: () => void;
	onSave: (d: Doc, then: () => void) => void;
	onSaveAs: (d: Doc, name: string, then?: () => void) => void;
	onGoto: (index: number) => void;
	onFont: (family: string, size: number) => void;
}) {
	const [name, setName] = useState(
		doc?.name === 'Untitled' ? 'Untitled.txt' : (doc?.name ?? ''),
	);
	const [line, setLine] = useState('1');
	const [error, setError] = useState('');
	const [family, setFamily] = useState(settings.family);
	const [size, setSize] = useState(settings.size);
	// The dialog autofocuses its primary button; a form wants its field.
	const field = useRef<HTMLInputElement & HTMLSelectElement>(null);
	useEffect(() => field.current?.focus(), []);

	let content: ReactNode;
	let title = 'Notepad';
	let buttons: { label: string; onClick: () => void; primary?: boolean }[];

	if (modal.kind === 'save' && doc) {
		content = <p>Do you want to save changes to {doc.name}?</p>;
		buttons = [
			{
				label: 'Save',
				primary: true,
				onClick: () => onSave(doc, modal.then),
			},
			{
				label: "Don't save",
				onClick: () => {
					onClose();
					modal.then();
				},
			},
			{ label: 'Cancel', onClick: onClose },
		];
	} else if (modal.kind === 'saveAs' && doc) {
		title = 'Save as';
		const submit = () => onSaveAs(doc, name, modal.then);
		content = (
			<label className={styles.field}>
				File name
				<input
					ref={field}
					value={name}
					onChange={(e) => setName(e.target.value)}
					onFocus={(e) =>
						e.target.setSelectionRange(
							0,
							e.target.value.lastIndexOf('.'),
						)
					}
					onKeyDown={(e) => e.key === 'Enter' && submit()}
				/>
			</label>
		);
		buttons = [
			{ label: 'Save', primary: true, onClick: submit },
			{ label: 'Cancel', onClick: onClose },
		];
	} else if (modal.kind === 'goto') {
		title = 'Go to line';
		const lines = text.split('\n').length;
		const submit = () => {
			const index = lineStart(text, Number(line));
			if (index === null)
				setError('The line number is beyond the total number of lines');
			else onGoto(index);
		};
		content = (
			<>
				<label className={styles.field}>
					Line number (1–{lines})
					<input
						ref={field}
						type="number"
						min={1}
						max={lines}
						value={line}
						onChange={(e) => {
							setLine(e.target.value);
							setError('');
						}}
						onKeyDown={(e) => e.key === 'Enter' && submit()}
					/>
				</label>
				{error && <p className={styles.fieldError}>{error}</p>}
			</>
		);
		buttons = [
			{ label: 'Go to', primary: true, onClick: submit },
			{ label: 'Cancel', onClick: onClose },
		];
	} else if (modal.kind === 'font') {
		title = 'Font';
		content = (
			<>
				<label className={styles.field}>
					Family
					<select
						ref={field}
						value={family}
						onChange={(e) => setFamily(e.target.value)}
					>
						{FONTS.map((f) => (
							<option key={f}>{f}</option>
						))}
					</select>
				</label>
				<label className={styles.field}>
					Size
					<select
						value={size}
						onChange={(e) => setSize(Number(e.target.value))}
					>
						{SIZES.map((s) => (
							<option key={s} value={s}>
								{s}
							</option>
						))}
					</select>
				</label>
				<p
					className={styles.fontPreview}
					style={{
						fontFamily: `${family}, monospace`,
						fontSize: size,
					}}
				>
					The quick brown fox jumps over the lazy dog
				</p>
			</>
		);
		buttons = [
			{ label: 'OK', primary: true, onClick: () => onFont(family, size) },
			{ label: 'Cancel', onClick: onClose },
		];
	} else {
		content = <p>{modal.kind === 'error' ? modal.message : ''}</p>;
		buttons = [{ label: 'OK', primary: true, onClick: onClose }];
	}

	return (
		<DialogPortal>
			<Dialog
				title={title}
				icon={ICON}
				onClose={onClose}
				buttons={buttons}
			>
				{content}
			</Dialog>
		</DialogPortal>
	);
}

export default Notepad;

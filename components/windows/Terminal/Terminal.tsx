'use client';

import Image from 'next/image';
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import {
	usePendingItem,
	useRunAction,
	useWindowActions,
} from '../../../hooks/useWindowManager';
import { GITHUB_USER } from '../../../lib/metadata';
import { getWallpaper, setWallpaper } from '../../../store/wallpaper';
import { useWindowStore } from '../../../store/windows';
import DraggableWindow from '../../utils/DraggableWindow/DraggableWindow';
import { complete, execute } from './commands';
import { displayPath, HOME, type Line, type Seg } from './fs';
import styles from './Terminal.module.css';

type Entry = {
	id: number;
	/** The prompt and what was typed; omitted for plain output. */
	prompt?: { cwd: string; input: string };
	lines: Line[];
};

type Screen = {
	session: number;
	entries: Entry[];
	cwd: string;
	prevCwd: string;
};

const WELCOME: Entry = {
	id: 0,
	lines: [
		[
			{ text: 'Type ', tone: 'muted' },
			{ text: 'help', tone: 'accent', run: 'help' },
			{ text: ' to see available commands.', tone: 'muted' },
		],
	],
};

const freshScreen = (session: number): Screen => ({
	session,
	entries: [WELCOME],
	cwd: HOME,
	prevCwd: HOME,
});

// ~/.bash_history: kept per browser, like a real shell. Storage can be
// blocked, so a failure just means history isn't saved.
const HISTORY_KEY = 'bash_history';
const HISTORY_SIZE = 100;

function readHistory(): string[] {
	try {
		const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]');
		return Array.isArray(saved)
			? saved.filter((s) => typeof s === 'string')
			: [];
	} catch {
		return [];
	}
}

function saveHistory(history: string[]) {
	try {
		localStorage.setItem(
			HISTORY_KEY,
			JSON.stringify(history.slice(-HISTORY_SIZE)),
		);
	} catch {
		// History is a convenience; nothing to do.
	}
}

function Terminal() {
	// Keyed on the window session so a relaunched terminal starts fresh.
	const session = useWindowStore((s) => s.windows.terminal.session);
	const focused = useWindowStore((s) => s.focused === 'terminal');
	const [screen, setScreen] = useState(() => freshScreen(session));
	if (screen.session !== session) setScreen(freshScreen(session));
	const { entries, cwd, prevCwd } = screen;

	const [input, setInput] = useState('');
	const runAction = useRunAction();
	const { closeWindow } = useWindowActions();

	const inputRef = useRef<HTMLInputElement>(null);
	const scrollRef = useRef<HTMLDivElement>(null);
	const nextId = useRef(1);
	// Loaded on first use, never during render, so SSR output is unaffected.
	const history = useRef<string[] | null>(null);
	// Where ↑/↓ is in the history, and the line typed before browsing.
	const browsing = useRef<{ index: number; draft: string } | null>(null);
	// The line at the last Tab that had several matches; a second Tab lists them.
	const lastTab = useRef<string | null>(null);

	const getHistory = () => (history.current ??= readHistory());

	const append = (entry: Omit<Entry, 'id'>) => {
		const id = nextId.current++;
		setScreen((s) => ({ ...s, entries: [...s.entries, { ...entry, id }] }));
	};

	const run = (raw: string) => {
		const past = getHistory();
		let line = raw;
		const echo: Line[] = [];
		// Bash's !!: the previous command, echoed once expanded.
		if (line.includes('!!')) {
			const last = past.at(-1);
			if (!last) {
				append({
					prompt: { cwd, input: raw },
					lines: [
						[{ text: 'bash: !!: event not found', tone: 'error' }],
					],
				});
				return;
			}
			line = line.replaceAll('!!', last);
			echo.push([{ text: line }]);
		}
		if (line.trim() && past.at(-1) !== line) {
			past.push(line);
			saveHistory(past);
		}

		const result = execute(line, {
			cwd,
			prevCwd,
			history: past,
			startedAt: performance.timeOrigin,
			wallpaper: getWallpaper(),
		});
		if (result.clearHistory) {
			past.length = 0;
			saveHistory(past);
		}

		const id = nextId.current++;
		setScreen((s) => ({
			...s,
			cwd: result.cwd ?? s.cwd,
			prevCwd: result.prevCwd ?? s.prevCwd,
			entries: result.clear
				? result.lines.length
					? [{ id, lines: result.lines }]
					: []
				: [
						...s.entries,
						{
							id,
							prompt: { cwd: s.cwd, input: raw },
							lines: [...echo, ...result.lines],
						},
					],
		}));
		if (result.action) runAction(result.action);
		if (result.close) closeWindow('terminal');
		if (result.wallpaper) setWallpaper(result.wallpaper);
	};

	const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
		const el = e.currentTarget;
		const key = e.key.toLowerCase();
		if (e.key !== 'Tab') lastTab.current = null;

		if (e.key === 'Enter') {
			e.preventDefault();
			browsing.current = null;
			run(input);
			setInput('');
		} else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
			e.preventDefault();
			const past = getHistory();
			if (!past.length) return;
			const from = browsing.current ?? {
				index: past.length,
				draft: input,
			};
			const index = Math.min(
				Math.max(from.index + (e.key === 'ArrowUp' ? -1 : 1), 0),
				past.length,
			);
			browsing.current = { ...from, index };
			setInput(index === past.length ? from.draft : past[index]);
		} else if (e.key === 'Tab') {
			e.preventDefault();
			const { line, options } = complete(input, cwd);
			if (line !== input) {
				setInput(line);
				lastTab.current = null;
			} else if (options.length && lastTab.current === input) {
				append({
					prompt: { cwd, input },
					lines: [[{ text: options.join('  ') }]],
				});
				lastTab.current = null;
			} else {
				lastTab.current = input;
			}
		} else if (e.ctrlKey && key === 'c') {
			// Copy wins when text is selected, as in Windows Terminal.
			if (
				el.selectionStart !== el.selectionEnd ||
				window.getSelection()?.toString()
			) {
				return;
			}
			e.preventDefault();
			append({ prompt: { cwd, input: `${input}^C` }, lines: [] });
			setInput('');
			browsing.current = null;
		} else if (e.ctrlKey && key === 'l') {
			e.preventDefault();
			setScreen((s) => ({ ...s, entries: [] }));
		} else if (e.ctrlKey && key === 'u') {
			e.preventDefault();
			setInput(input.slice(el.selectionStart ?? 0));
		}
	};

	// "Open in Terminal" (desktop, taskbar, File Explorer) asks for a folder;
	// it runs as a visible cd, as if typed.
	usePendingItem('terminal', (path) =>
		run(`cd ${/\s/.test(path) ? JSON.stringify(path) : path}`),
	);

	const focusInput = () => inputRef.current?.focus({ preventScroll: true });

	// Typing while the terminal window is focused goes to the prompt.
	useEffect(() => {
		const onKey = (e: globalThis.KeyboardEvent) => {
			const { focused, windows } = useWindowStore.getState();
			if (focused !== 'terminal' || windows.terminal.minimized) return;
			if (e.ctrlKey || e.metaKey || e.altKey) return;
			const target = e.target as HTMLElement;
			if (target.closest('input, textarea, [contenteditable="true"]')) {
				return;
			}
			inputRef.current?.focus({ preventScroll: true });
		};
		document.addEventListener('keydown', onKey);
		return () => document.removeEventListener('keydown', onKey);
	}, []);

	useEffect(() => {
		if (focused) inputRef.current?.focus({ preventScroll: true });
	}, [focused]);

	// Keep the prompt in view as output grows.
	useEffect(() => {
		const el = scrollRef.current;
		if (el) el.scrollTop = el.scrollHeight;
	}, [entries]);

	const segment = (seg: Seg, i: number) => {
		const tone = seg.tone ? styles[seg.tone] : '';
		if (seg.href) {
			const external = /^https?:/.test(seg.href);
			return (
				<a
					key={i}
					href={seg.href}
					className={`${styles.href} ${tone}`}
					{...(external && {
						target: '_blank',
						rel: 'noopener noreferrer',
					})}
				>
					{seg.text}
				</a>
			);
		}
		if (seg.run) {
			const command = seg.run;
			return (
				<button
					key={i}
					type="button"
					className={`${styles.run} ${tone}`}
					onClick={() => {
						run(command);
						focusInput();
					}}
					title={`Run '${command}'`}
				>
					{seg.text}
				</button>
			);
		}
		return (
			<span key={i} className={tone}>
				{seg.text}
			</span>
		);
	};

	const prompt = (dir: string) => (
		<p className={styles.terminalTitle}>
			{GITHUB_USER}@PC <span>MINGW64</span>{' '}
			<span>{displayPath(dir)}</span>
		</p>
	);

	return (
		<DraggableWindow
			windowId="terminal"
			tabbed
			tabMenu
			topTitle={`MINGW64:${cwd}`}
			topIcon={
				<Image
					src={`/icons/terminal/terminal.png`}
					alt="ico"
					width={20}
					height={20}
				/>
			}
		>
			<div
				className={`${styles.main} terminal`}
				ref={scrollRef}
				// Click anywhere to type, unless the click selected some text.
				onMouseUp={() => {
					if (!window.getSelection()?.toString()) focusInput();
				}}
			>
				{entries.map((entry) => (
					<div
						key={entry.id}
						className={
							entry.prompt ? styles.historyItem : styles.output
						}
					>
						{entry.prompt && (
							<>
								{prompt(entry.prompt.cwd)}
								<p className={styles.line}>
									$ {entry.prompt.input}
								</p>
							</>
						)}
						{entry.lines.map((line, i) => (
							<p key={i} className={styles.line}>
								{line.some((seg) => seg.text)
									? line.map(segment)
									: ' '}
							</p>
						))}
					</div>
				))}
				<div className={styles.historyItem}>
					{prompt(cwd)}
					<div className={styles.promt}>
						<p>$</p>
						<input
							ref={inputRef}
							type="text"
							className="prompt"
							value={input}
							onChange={(e) => {
								setInput(e.target.value);
								browsing.current = null;
							}}
							onKeyDown={onKeyDown}
							aria-label="Terminal command"
							autoComplete="off"
							autoCapitalize="off"
							autoCorrect="off"
							spellCheck={false}
						/>
					</div>
				</div>
			</div>
			<div className={styles.background} />
		</DraggableWindow>
	);
}

export default Terminal;

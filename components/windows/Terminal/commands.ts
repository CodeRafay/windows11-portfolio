import { EVENTS_NEWEST_FIRST, formatRange } from '../../../lib/experience';
import {
	CV_URL,
	DISCORD_ID,
	DISCORD_USERNAME,
	EMAIL,
	GITHUB_USER,
	LINKEDIN_URL,
	LINKS,
	ROLE,
	SITE_URL,
} from '../../../lib/metadata';
import { PROJECT_FOLDERS, PROJECTS, repoUrl } from '../../../lib/projects';
import { searchStart, type StartAction } from '../../../lib/startMenu';
import {
	isWallpaperId,
	WALLPAPERS,
	type WallpaperId,
} from '../../../lib/wallpapers';
import {
	ALIASES,
	type DirNode,
	displayPath,
	explorerRoute,
	HOME,
	type Line,
	lookup,
	type Node,
	type Seg,
	sortedNames,
	type Tone,
	walk,
} from './fs';

export type Ctx = {
	cwd: string;
	prevCwd: string;
	/** Past commands, oldest first, for `history`. */
	history: string[];
	/** When this terminal started, for `uptime`. */
	startedAt: number;
	/** The current desktop wallpaper, for `wallpaper`. */
	wallpaper: WallpaperId;
};

export type Result = {
	lines: Line[];
	/** Exit status: `&&` stops after a non-zero one. */
	status: number;
	cwd?: string;
	prevCwd?: string;
	clear?: boolean;
	clearHistory?: boolean;
	action?: StartAction;
	close?: boolean;
	/** A wallpaper to switch the desktop to. */
	wallpaper?: WallpaperId;
};

type Group = 'Portfolio' | 'Files' | 'Shell';

type Command = {
	group: Group;
	usage: string;
	summary: string;
	run: (args: string[], ctx: Ctx) => Result;
};

const ok = (lines: Line[] = [], extra: Partial<Result> = {}): Result => ({
	lines,
	status: 0,
	...extra,
});

const text = (s: string, tone?: Tone): Line => [{ text: s, tone }];
const plain = (s: string): Line[] => s.split('\n').map((l) => text(l));
const blank: Line = [];

const fail = (message: string, status = 1): Result => ({
	lines: message.split('\n').map((l) => text(l, 'error')),
	status,
});

const USER = GITHUB_USER;
const PATH = '/mingw64/bin:/usr/local/bin:/usr/bin:/bin';

const ENV = (ctx: Ctx): Record<string, string> => ({
	HOME,
	HOSTNAME: 'PC',
	LANG: 'en_US.UTF-8',
	MSYSTEM: 'MINGW64',
	OLDPWD: ctx.prevCwd,
	PATH,
	PWD: ctx.cwd,
	SHELL: '/usr/bin/bash',
	TERM: 'xterm-256color',
	USER,
});

// ---------- formatting helpers ----------

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const pad2 = (n: number) => String(n).padStart(2, '0');

/** ls -l's date: "Nov 14 18:22" this year, "Jun  1  2025" otherwise. */
const lsDate = (iso: string) => {
	const d = new Date(iso);
	const tail =
		d.getFullYear() === new Date().getFullYear()
			? `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
			: ` ${d.getFullYear()}`;
	return `${MONTHS[d.getMonth()]} ${String(d.getDate()).padStart(2)} ${tail}`;
};

const sizeOf = (node: Node) =>
	node.kind === 'dir' ? 0 : (node.size ?? node.content().length);

/** GNU ls quotes names with spaces. */
const quoted = (name: string) => (/\s/.test(name) ? `'${name}'` : name);

const nameSeg = (name: string, node: Node): Seg => ({
	text: quoted(name),
	tone: node.kind === 'file' ? undefined : node.linkTo ? 'link' : 'dir',
});

const uptimeText = (ctx: Ctx) => {
	const mins = Math.floor((Date.now() - ctx.startedAt) / 60_000);
	return mins < 60
		? `${mins} min`
		: `${Math.floor(mins / 60)}:${pad2(mins % 60)}`;
};

/** Short deterministic hash, so `git log` shows stable commit ids. */
const shortHash = (s: string) => {
	let h = 2166136261;
	for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
	return (h >>> 0).toString(16).padStart(8, '0').slice(0, 7);
};

const globToRegExp = (glob: string, flags = '') =>
	new RegExp(
		`^${glob
			.replace(/[.+^${}()|[\]\\]/g, '\\$&')
			.replace(/\*/g, '.*')
			.replace(/\?/g, '.')}$`,
		flags,
	);

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Splits a line around regex matches, marking the matches. */
const highlight = (line: string, re: RegExp): Seg[] => {
	const segs: Seg[] = [];
	let last = 0;
	for (const m of line.matchAll(re)) {
		if (!m[0]) break;
		if (m.index > last) segs.push({ text: line.slice(last, m.index) });
		segs.push({ text: m[0], tone: 'match' });
		last = m.index + m[0].length;
	}
	if (last < line.length) segs.push({ text: line.slice(last) });
	return segs;
};

const findProject = (query: string) => {
	const q = query.toLowerCase();
	return (
		PROJECTS.find(
			(p) => p.file.toLowerCase() === q || p.name.toLowerCase() === q,
		) ??
		PROJECTS.find(
			(p) =>
				p.file.toLowerCase().startsWith(q) ||
				p.name.toLowerCase().includes(q),
		)
	);
};

const projectAction = (file: string): StartAction => ({
	kind: 'item',
	windowId: 'vscode',
	id: file,
	href: '/vscode',
});

// ---------- portfolio commands ----------

function projectList(projects: typeof PROJECTS, title?: string): Result {
	const lines: Line[] = title ? [text(title, 'muted'), blank] : [];
	for (const folder of PROJECT_FOLDERS) {
		const inFolder = projects.filter((p) => p.folder === folder.id);
		if (!inFolder.length) continue;
		lines.push(text(`${folder.name}/`, 'dir'));
		for (const p of inFolder) {
			lines.push([
				{ text: '  ' },
				{ text: p.name, tone: 'accent', run: `projects ${p.file}` },
				{ text: ' '.repeat(Math.max(1, 30 - p.name.length)) },
				{
					text: `${p.year}  ${p.stack.slice(0, 3).join(', ')}`,
					tone: 'muted',
				},
			]);
		}
		lines.push(blank);
	}
	lines.push([
		{
			text: "Click a name, or run 'projects <name>' for details and ",
			tone: 'muted',
		},
		{ text: "'code <file>'", tone: 'muted' },
		{ text: ' to open it in VS Code.', tone: 'muted' },
	]);
	return ok(lines);
}

function projectDetail(p: (typeof PROJECTS)[number]): Result {
	const lines: Line[] = [
		[
			{ text: p.name, tone: 'accent' },
			{ text: `  ${p.file} · ${p.year}`, tone: 'muted' },
		],
		blank,
		...plain(p.summary),
	];
	if (p.highlights?.length) {
		lines.push(blank, ...p.highlights.map((h) => text(`  • ${h}`)));
	}
	lines.push(blank, [
		{ text: 'Stack   ', tone: 'muted' },
		{ text: p.stack.join(', ') },
	]);
	if (p.live) {
		lines.push([
			{ text: 'Live    ', tone: 'muted' },
			{ text: p.live, href: p.live },
		]);
	}
	lines.push(
		[
			{ text: 'Source  ', tone: 'muted' },
			{ text: repoUrl(p.repo), href: repoUrl(p.repo) },
		],
		blank,
		[
			{ text: 'Open it in VS Code: ', tone: 'muted' },
			{ text: `code ${p.file}`, tone: 'accent', run: `code ${p.file}` },
		],
	);
	return ok(lines);
}

function projects(args: string[]): Result {
	const q = args.join(' ').trim();
	if (!q) return projectList(PROJECTS);
	const folder = PROJECT_FOLDERS.find(
		(f) => f.name === q.toLowerCase() || f.id === q.toLowerCase(),
	);
	if (folder) {
		return projectList(PROJECTS.filter((p) => p.folder === folder.id));
	}
	const exact = PROJECTS.find(
		(p) =>
			p.file.toLowerCase() === q.toLowerCase() ||
			p.name.toLowerCase() === q.toLowerCase(),
	);
	if (exact) return projectDetail(exact);
	const byTech = PROJECTS.filter((p) =>
		p.stack.some((s) => s.toLowerCase() === q.toLowerCase()),
	);
	if (byTech.length) {
		return projectList(byTech, `${byTech.length} projects use ${q}:`);
	}
	const partial = findProject(q);
	if (partial) return projectDetail(partial);
	return fail(
		`projects: nothing matches '${q}'. Try 'projects' for the list.`,
	);
}

function skills(): Result {
	const counts = new Map<string, number>();
	for (const p of PROJECTS) {
		for (const s of p.stack) counts.set(s, (counts.get(s) ?? 0) + 1);
	}
	const sorted = [...counts].sort(
		(a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
	);
	const shown = sorted.slice(0, 18);
	const max = shown[0]?.[1] ?? 1;
	const width = Math.max(...shown.map(([s]) => s.length)) + 2;
	return ok([
		text(`Tech used across ${PROJECTS.length} projects:`, 'muted'),
		blank,
		...shown.map(([skill, n]): Line => [
			{ text: skill, run: `projects ${skill}` },
			{ text: ' '.repeat(width - skill.length) },
			{
				text: '█'.repeat(Math.max(1, Math.round((n / max) * 24))),
				tone: 'green',
			},
			{ text: ` ${n}`, tone: 'muted' },
		]),
		blank,
		text(
			`…and ${sorted.length - shown.length} more. Click a skill to see the projects that use it.`,
			'muted',
		),
	]);
}

function experience(): Result {
	const width =
		Math.max(...EVENTS_NEWEST_FIRST.map((e) => formatRange(e).length)) + 3;
	return ok([
		...EVENTS_NEWEST_FIRST.map((e): Line => {
			const range = formatRange(e);
			return [
				{
					text: range + ' '.repeat(width - range.length),
					tone: 'muted',
				},
				{ text: e.title, tone: 'accent' },
				{ text: ` · ${e.org}${e.where ? ` (${e.where})` : ''}` },
			];
		}),
		blank,
		[
			{ text: 'See the details in the Calendar: ', tone: 'muted' },
			{ text: 'open calendar', tone: 'accent', run: 'open calendar' },
		],
	]);
}

function contact(): Result {
	return ok([
		[
			{ text: 'Email     ', tone: 'muted' },
			{ text: EMAIL, href: `mailto:${EMAIL}` },
		],
		[
			{ text: 'LinkedIn  ', tone: 'muted' },
			{ text: LINKEDIN_URL, href: LINKEDIN_URL },
		],
		[
			{ text: 'GitHub    ', tone: 'muted' },
			{
				text: `https://github.com/${GITHUB_USER}`,
				href: `https://github.com/${GITHUB_USER}`,
			},
		],
		[
			{ text: 'Discord   ', tone: 'muted' },
			{
				text: DISCORD_USERNAME,
				href: `https://discord.com/users/${DISCORD_ID}`,
			},
		],
		blank,
		[
			{ text: 'Or write to me from here: ', tone: 'muted' },
			{ text: 'open mail', tone: 'accent', run: 'open mail' },
		],
	]);
}

function open(args: string[], ctx: Ctx): Result {
	const target = args.join(' ').trim();
	if (!target)
		return fail('usage: open <app | file | folder | project | url>', 2);
	const found = lookup(ctx.cwd, target);
	if (found) {
		const { node, path } = found;
		if (node.kind === 'dir') {
			return ok(
				[
					text(
						`Opening ${displayPath(path)} in File Explorer…`,
						'muted',
					),
				],
				{
					action: { kind: 'route', href: explorerRoute(path) },
				},
			);
		}
		if (node.action) {
			return ok([text(`Opening ${target}…`, 'muted')], {
				action: node.action,
			});
		}
		return fail(
			`open: no application is associated with '${target}'. Try 'cat ${target}'.`,
		);
	}
	if (
		/^https?:\/\//i.test(target) ||
		/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(target)
	) {
		const href = /^https?:\/\//i.test(target)
			? target
			: `https://${target}`;
		return ok([text(`Opening ${href}…`, 'muted')], {
			action: { kind: 'url', href },
		});
	}
	const best = searchStart(target).best;
	if (best) {
		return ok([text(`Opening ${best.name}…`, 'muted')], {
			action: best.action,
		});
	}
	return fail(`open: '${target}': no app, file or project by that name`);
}

function code(args: string[], ctx: Ctx): Result {
	const target = args.join(' ').trim();
	if (!target || target === '.') {
		return ok([text('Opening Visual Studio Code…', 'muted')], {
			action: { kind: 'window', id: 'vscode' },
		});
	}
	const found = lookup(ctx.cwd, target);
	const file =
		found?.node.kind === 'file' && found.node.action?.kind === 'item'
			? found.node.action.id
			: findProject(target)?.file;
	if (!file) return fail(`code: no project matching '${target}'`);
	return ok([text(`Opening ${file} in Visual Studio Code…`, 'muted')], {
		action: projectAction(file),
	});
}

function explorer(args: string[], ctx: Ctx): Result {
	const target = args[0] ?? '.';
	const found = lookup(ctx.cwd, target);
	if (!found) return fail(`explorer: '${target}': No such file or directory`);
	const path =
		found.node.kind === 'dir'
			? found.path
			: found.path.replace(/\/[^/]*$/, '');
	return ok([], { action: { kind: 'route', href: explorerRoute(path) } });
}

const LOGO = [
	...Array(7).fill('███████████████  ███████████████'),
	'',
	...Array(7).fill('███████████████  ███████████████'),
];

function neofetch(ctx: Ctx): Result {
	const counts = new Map<string, number>();
	for (const p of PROJECTS)
		for (const s of p.stack) counts.set(s, (counts.get(s) ?? 0) + 1);
	const top = [...counts]
		.sort((a, b) => b[1] - a[1])
		.slice(0, 4)
		.map(([s]) => s);
	const kv = (k: string, v: string): Line => [
		{ text: `${k}: `, tone: 'accent' },
		{ text: v },
	];
	const info: Line[] = [
		[
			{ text: USER, tone: 'accent' },
			{ text: '@' },
			{ text: 'PC', tone: 'accent' },
		],
		text('-'.repeat(USER.length + 3)),
		kv('OS', 'Windows 11 Web Edition x86_64'),
		kv('Host', SITE_URL.replace(/^https?:\/\//, '')),
		kv('Kernel', 'MINGW64_NT-10.0-26100'),
		kv('Uptime', uptimeText(ctx)),
		kv('Shell', 'bash 5.2.37'),
		kv('Resolution', `${window.innerWidth}x${window.innerHeight}`),
		kv('Terminal', 'Windows Terminal'),
		kv('Role', ROLE),
		kv('Projects', String(PROJECTS.length)),
		kv('Top stack', top.join(', ')),
		kv('Email', EMAIL),
		blank,
		(
			[
				'error',
				'green',
				'yellow',
				'dir',
				'link',
				'match',
				'accent',
				'muted',
			] as Tone[]
		).map((tone) => ({ text: '███', tone })),
	];
	const rows = Math.max(LOGO.length, info.length);
	const width = LOGO[0].length + 3;
	return ok(
		Array.from({ length: rows }, (_, i): Line => [
			{ text: (LOGO[i] ?? '').padEnd(width), tone: 'dir' },
			...(info[i] ?? []),
		]),
	);
}

// ---------- file commands ----------

function ls(args: string[], ctx: Ctx): Result {
	const flags = args.filter((a) => /^-\w+$/.test(a)).join('');
	const all = flags.includes('a');
	const long = flags.includes('l');
	const targets = args.filter((a) => !/^-\w+$/.test(a));
	const lines: Line[] = [];
	let status = 0;

	(targets.length ? targets : ['.']).forEach((target, i, list) => {
		const found = lookup(ctx.cwd, target);
		if (!found) {
			lines.push(
				text(
					`ls: cannot access '${target}': No such file or directory`,
					'error',
				),
			);
			status = 2;
			return;
		}
		let entries: [string, Node][];
		if (found.node.kind === 'file') {
			entries = [[target, found.node]];
		} else {
			const dir = found.node;
			entries = sortedNames(dir)
				.filter((n) => all || !n.startsWith('.'))
				.map((n) => [n, dir.children[n]]);
			if (all) entries.unshift(['.', dir], ['..', dir]);
			if (list.length > 1) lines.push(text(`${target}:`));
		}
		if (long) {
			const sizes = entries.map(([, n]) => String(sizeOf(n)));
			const w = Math.max(...sizes.map((s) => s.length), 1);
			const total = Math.ceil(
				entries.reduce((t, [, n]) => t + sizeOf(n), 0) / 1024,
			);
			if (found.node.kind === 'dir') lines.push(text(`total ${total}`));
			entries.forEach(([name, node], j) => {
				const perm =
					node.kind === 'dir'
						? node.linkTo
							? 'lrwxrwxrwx'
							: 'drwxr-xr-x'
						: '-rw-r--r--';
				lines.push([
					{
						text: `${perm} 1 ${USER} 197121 ${sizes[j].padStart(w)} ${lsDate(node.modified)} `,
					},
					nameSeg(name, node),
					...(node.kind === 'dir' &&
					node.linkTo &&
					name !== '.' &&
					name !== '..'
						? [{ text: ` -> ${node.linkTo}` }]
						: []),
				]);
			});
		} else if (entries.length) {
			lines.push(
				entries.flatMap(([name, node], j) => [
					...(j ? [{ text: '  ' }] : []),
					nameSeg(name, node),
				]),
			);
		}
		if (list.length > 1 && i < list.length - 1) lines.push(blank);
	});
	return { lines, status };
}

function cd(args: string[], ctx: Ctx): Result {
	const target = args[0] ?? '~';
	if (target === '-') {
		return ok([text(ctx.prevCwd)], { cwd: ctx.prevCwd, prevCwd: ctx.cwd });
	}
	const found = lookup(ctx.cwd, target);
	if (!found) return fail(`bash: cd: ${target}: No such file or directory`);
	if (found.node.kind !== 'dir')
		return fail(`bash: cd: ${target}: Not a directory`);
	return ok([], { cwd: found.path, prevCwd: ctx.cwd });
}

function cat(args: string[], ctx: Ctx): Result {
	if (!args.length)
		return fail("cat: missing file operand. Try 'cat about.txt'.");
	const lines: Line[] = [];
	let status = 0;
	for (const target of args) {
		const found = lookup(ctx.cwd, target);
		if (!found) {
			lines.push(
				text(`cat: ${target}: No such file or directory`, 'error'),
			);
			status = 1;
		} else if (found.node.kind === 'dir') {
			lines.push(text(`cat: ${target}: Is a directory`, 'error'));
			status = 1;
		} else if (found.node.binary) {
			lines.push([
				{ text: `cat: ${target}: binary file. Try `, tone: 'error' },
				{
					text: `open ${quoted(target)}`,
					tone: 'accent',
					run: `open ${quoted(target)}`,
				},
			]);
			status = 1;
		} else {
			lines.push(...plain(found.node.content()));
		}
	}
	return { lines, status };
}

function tree(args: string[], ctx: Ctx): Result {
	const target = args[0] ?? '.';
	const found = lookup(ctx.cwd, target);
	if (!found)
		return fail(
			`${target} [error opening dir]\n\n0 directories, 0 files`,
			2,
		);
	if (found.node.kind !== 'dir') return ok([text(target)]);
	const lines: Line[] = [text(target, 'dir')];
	let dirs = 0;
	let files = 0;
	const draw = (dir: DirNode, prefix: string) => {
		const names = sortedNames(dir).filter((n) => !n.startsWith('.'));
		names.forEach((name, i) => {
			const node = dir.children[name];
			const last = i === names.length - 1;
			lines.push([
				{ text: `${prefix}${last ? '└── ' : '├── '}` },
				nameSeg(name, node),
			]);
			if (node.kind === 'dir') {
				dirs++;
				if (!node.linkTo)
					draw(node, `${prefix}${last ? '    ' : '│   '}`);
			} else files++;
		});
	};
	draw(found.node, '');
	lines.push(blank, text(`${dirs} directories, ${files} files`));
	return ok(lines);
}

function find(args: string[], ctx: Ctx): Result {
	const paths: string[] = [];
	let name: RegExp | null = null;
	let type: string | null = null;
	for (let i = 0; i < args.length; i++) {
		const a = args[i];
		if (a === '-name' || a === '-iname') {
			const glob = args[++i];
			if (!glob) return fail(`find: missing argument to \`${a}'`);
			name = globToRegExp(glob, a === '-iname' ? 'i' : '');
		} else if (a === '-type') {
			type = args[++i] ?? null;
		} else if (a.startsWith('-')) {
			return fail(`find: unknown predicate \`${a}'`);
		} else paths.push(a);
	}
	const lines: Line[] = [];
	let status = 0;
	for (const start of paths.length ? paths : ['.']) {
		const found = lookup(ctx.cwd, start);
		if (!found) {
			lines.push(
				text(`find: '${start}': No such file or directory`, 'error'),
			);
			status = 1;
			continue;
		}
		const all = [
			{ path: start, node: found.node },
			...(found.node.kind === 'dir'
				? walk(found.node, start.replace(/\/$/, ''))
				: []),
		];
		for (const { path, node } of all) {
			const base = path.split('/').pop() ?? path;
			if (name && !name.test(base)) continue;
			if (type === 'f' && node.kind !== 'file') continue;
			if (type === 'd' && node.kind !== 'dir') continue;
			lines.push(text(path, node.kind === 'dir' ? 'dir' : undefined));
		}
	}
	return { lines, status };
}

function grep(args: string[], ctx: Ctx): Result {
	const flags = args.filter((a) => /^-\w+$/.test(a)).join('');
	const rest = args.filter((a) => !/^-\w+$/.test(a));
	const [pattern, ...targets] = rest;
	if (!pattern) {
		return fail(
			"Usage: grep [-i] [-n] PATTERN [FILE]...\nTry 'grep -i python'.",
			2,
		);
	}
	const re = new RegExp(
		escapeRegExp(pattern),
		flags.includes('i') ? 'gi' : 'g',
	);
	const numbers = flags.includes('n');
	const files: { path: string; node: Node }[] = [];
	const lines: Line[] = [];
	if (targets.length) {
		for (const t of targets) {
			const found = lookup(ctx.cwd, t);
			if (!found)
				lines.push(
					text(`grep: ${t}: No such file or directory`, 'error'),
				);
			else if (found.node.kind === 'dir') {
				files.push(...walk(found.node, t.replace(/\/$/, '')));
			} else files.push({ path: t, node: found.node });
		}
	} else {
		const here = lookup(ctx.cwd, '.')!.node as DirNode;
		files.push(
			...walk(here, '.').map((f) => ({ ...f, path: f.path.slice(2) })),
		);
	}
	const prefix = files.length > 1 || !targets.length;
	let hits = 0;
	for (const { path, node } of files) {
		if (node.kind !== 'file' || node.binary) continue;
		node.content()
			.split('\n')
			.forEach((line, i) => {
				re.lastIndex = 0;
				if (!re.test(line)) return;
				hits++;
				lines.push([
					...(prefix
						? [{ text: path, tone: 'link' as Tone }, { text: ':' }]
						: []),
					...(numbers
						? [
								{ text: String(i + 1), tone: 'green' as Tone },
								{ text: ':' },
							]
						: []),
					...highlight(line, re),
				]);
			});
	}
	return { lines, status: hits ? 0 : 1 };
}

const readOnly =
	(cmd: string, message: (target: string) => string) =>
	(args: string[]): Result => {
		const targets = args.filter((a) => !a.startsWith('-'));
		if (
			cmd === 'rm' &&
			args.some((a) => /^-\w*r/.test(a)) &&
			targets.includes('/')
		) {
			return fail(
				"rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe",
			);
		}
		if (!targets.length) return fail(`${cmd}: missing file operand`);
		return fail(`${cmd}: ${message(targets[0])}: Read-only file system`);
	};

const editor = (cmd: string) => (args: string[]) =>
	fail(
		`${cmd}: this portfolio is read-only. Try 'cat ${args[0] ?? 'about.txt'}' to read it` +
			(cmd === 'vim'
				? '\n(and no need to work out how to quit vim).'
				: '.'),
	);

// ---------- shell commands ----------

function git(args: string[]): Result {
	const sub = args[0];
	switch (sub) {
		case undefined:
		case 'help':
		case '--help':
			return ok(
				plain(
					'usage: git [--version] <command> [<args>]\n\nThe ones that work here:\n   status   Show the working tree status\n   branch   List branches\n   log      Show recent work',
				),
			);
		case '--version':
			return ok([text('git version 2.47.1.windows.1')]);
		case 'status':
			return ok(
				plain(
					"On branch main\nYour branch is up to date with 'origin/main'.\n\nnothing to commit, working tree clean",
				),
			);
		case 'branch':
			return ok([[{ text: '* ' }, { text: 'main', tone: 'green' }]]);
		// Real commands with nothing to do on a clean, up-to-date tree.
		case 'push':
			return ok([text('Everything up-to-date')]);
		case 'pull':
			return ok([text('Already up to date.')]);
		case 'commit':
			return ok(
				plain('On branch main\nnothing to commit, working tree clean'),
				{ status: 1 },
			);
		case 'add':
		case 'diff':
		case 'fetch':
			return ok();
		case 'log': {
			const recent = [...PROJECTS]
				.sort((a, b) => b.year - a.year)
				.slice(0, 10);
			return ok(
				recent.map((p, i): Line => [
					{ text: shortHash(p.file), tone: 'yellow' },
					...(i === 0
						? [
								{ text: ' (' },
								{ text: 'HEAD -> main', tone: 'link' as Tone },
								{ text: ', ' },
								{ text: 'origin/main', tone: 'error' as Tone },
								{ text: ')' },
							]
						: []),
					{ text: ` Add ${p.name} (${p.year})` },
				]),
			);
		}
		default:
			return fail(
				`git: '${sub}' is not a git command. See 'git --help'.`,
			);
	}
}

function dateText() {
	const d = new Date();
	const day = d.toLocaleDateString('en-US', { weekday: 'short' });
	const tz =
		new Intl.DateTimeFormat('en-US', { timeZoneName: 'short' })
			.formatToParts(d)
			.find((p) => p.type === 'timeZoneName')?.value ?? '';
	return `${day} ${MONTHS[d.getMonth()]} ${String(d.getDate()).padStart(2)} ${d.toTimeString().slice(0, 8)} ${tz} ${d.getFullYear()}`;
}

function help(args: string[]): Result {
	if (args[0]) return manual(args[0]);
	const lines: Line[] = [
		text('GNU bash, version 5.2.37(1)-release (x86_64-pc-msys)', 'muted'),
		text(
			"These commands work here. Click one to run it, or 'man <command>' for usage.",
			'muted',
		),
	];
	for (const group of ['Portfolio', 'Files', 'Shell'] as Group[]) {
		lines.push(blank, text(`${group}:`, 'yellow'));
		const readOnlyNames: string[] = [];
		for (const [name, cmd] of Object.entries(COMMANDS)) {
			if (cmd.group !== group) continue;
			if (cmd.summary === READ_ONLY) {
				readOnlyNames.push(name);
				continue;
			}
			lines.push([
				{ text: '  ' },
				{ text: name, tone: 'accent', run: name },
				{ text: ' '.repeat(Math.max(1, 12 - name.length)) },
				{ text: cmd.summary, tone: 'muted' },
			]);
		}
		if (readOnlyNames.length) {
			lines.push(
				text(
					`  ${readOnlyNames.join(', ')} also exist, but files here are read-only.`,
					'muted',
				),
			);
		}
	}
	lines.push(
		blank,
		text(
			'↑/↓ history · Tab completes · Ctrl+C cancels · Ctrl+L clears · cmd1 && cmd2 chains',
			'muted',
		),
	);
	return ok(lines);
}

function manual(name: string): Result {
	if (ALIASES[name])
		return ok([text(`${name} is aliased to \`${ALIASES[name]}'`)]);
	const cmd = COMMANDS[name];
	if (!cmd) return fail(`No manual entry for ${name}`, 16);
	return ok([
		text('NAME', 'yellow'),
		text(`       ${name} - ${cmd.summary}`),
		blank,
		text('SYNOPSIS', 'yellow'),
		text(`       ${cmd.usage}`),
	]);
}

const READ_ONLY = 'Read-only here';

const COMMANDS: Record<string, Command> = {
	// Portfolio
	about: {
		group: 'Portfolio',
		usage: 'about',
		summary: 'Who I am (cat about.txt)',
		run: (_, ctx) => cat(['~/about.txt'], ctx),
	},
	projects: {
		group: 'Portfolio',
		usage: 'projects [name | folder | technology]',
		summary: 'What I have built',
		run: projects,
	},
	skills: {
		group: 'Portfolio',
		usage: 'skills',
		summary: 'Tech I use most, counted across projects',
		run: skills,
	},
	experience: {
		group: 'Portfolio',
		usage: 'experience',
		summary: 'Work, teaching, education and leadership',
		run: experience,
	},
	contact: {
		group: 'Portfolio',
		usage: 'contact',
		summary: 'How to reach me',
		run: contact,
	},
	socials: {
		group: 'Portfolio',
		usage: 'socials',
		summary: 'My profiles and CV',
		run: () =>
			ok(
				LINKS.map((l): Line => [
					{ text: l.name.padEnd(28), tone: 'muted' },
					{ text: l.href.replace(/^mailto:/, ''), href: l.href },
				]),
			),
	},
	resume: {
		group: 'Portfolio',
		usage: 'resume',
		summary: 'Open my CV (PDF)',
		run: () =>
			ok([text('Opening Rafay_Adeel_CV.pdf…', 'muted')], {
				action: { kind: 'url', href: CV_URL },
			}),
	},
	open: {
		group: 'Portfolio',
		usage: 'open <app | file | folder | project | url>',
		summary: 'Open anything: open vscode, open veritas, open github',
		run: open,
	},
	code: {
		group: 'Portfolio',
		usage: 'code [. | project]',
		summary: 'Open VS Code, or a project in it',
		run: code,
	},
	explorer: {
		group: 'Portfolio',
		usage: 'explorer [path]',
		summary: 'Open this folder in File Explorer',
		run: explorer,
	},
	neofetch: {
		group: 'Portfolio',
		usage: 'neofetch',
		summary: 'System info, with a logo',
		run: (_, ctx) => neofetch(ctx),
	},
	// Files
	ls: {
		group: 'Files',
		usage: 'ls [-a] [-l] [path...]',
		summary: 'List a directory',
		run: ls,
	},
	cd: {
		group: 'Files',
		usage: 'cd [path | ~ | - | ..]',
		summary: 'Change directory',
		run: cd,
	},
	pwd: {
		group: 'Files',
		usage: 'pwd',
		summary: 'Print the current directory',
		run: (_, ctx) => ok([text(ctx.cwd)]),
	},
	cat: {
		group: 'Files',
		usage: 'cat <file...>',
		summary: 'Print a file',
		run: cat,
	},
	tree: {
		group: 'Files',
		usage: 'tree [path]',
		summary: 'Show a directory as a tree',
		run: tree,
	},
	find: {
		group: 'Files',
		usage: 'find [path...] [-name glob] [-iname glob] [-type f|d]',
		summary: 'Find files by name',
		run: find,
	},
	grep: {
		group: 'Files',
		usage: 'grep [-i] [-n] pattern [file...]',
		summary: 'Search file contents (everything here if no file)',
		run: grep,
	},
	touch: {
		group: 'Files',
		usage: 'touch <file>',
		summary: READ_ONLY,
		run: readOnly('touch', (t) => `cannot touch '${t}'`),
	},
	mkdir: {
		group: 'Files',
		usage: 'mkdir <dir>',
		summary: READ_ONLY,
		run: readOnly('mkdir', (t) => `cannot create directory '${t}'`),
	},
	rm: {
		group: 'Files',
		usage: 'rm [-rf] <file>',
		summary: READ_ONLY,
		run: readOnly('rm', (t) => `cannot remove '${t}'`),
	},
	mv: {
		group: 'Files',
		usage: 'mv <from> <to>',
		summary: READ_ONLY,
		run: readOnly('mv', (t) => `cannot move '${t}'`),
	},
	cp: {
		group: 'Files',
		usage: 'cp <from> <to>',
		summary: READ_ONLY,
		run: readOnly('cp', (t) => `cannot copy '${t}'`),
	},
	nano: {
		group: 'Files',
		usage: 'nano <file>',
		summary: READ_ONLY,
		run: editor('nano'),
	},
	vim: {
		group: 'Files',
		usage: 'vim <file>',
		summary: READ_ONLY,
		run: editor('vim'),
	},
	// Shell
	help: {
		group: 'Shell',
		usage: 'help [command]',
		summary: 'This list',
		run: help,
	},
	man: {
		group: 'Shell',
		usage: 'man <command>',
		summary: 'How to use a command',
		run: (args) =>
			args[0]
				? manual(args[0])
				: fail(
						"What manual page do you want?\nFor example, try 'man ls'.",
					),
	},
	clear: {
		group: 'Shell',
		usage: 'clear',
		summary: 'Clear the screen (Ctrl+L)',
		run: () => ok([], { clear: true }),
	},
	history: {
		group: 'Shell',
		usage: 'history [-c]',
		summary: 'Commands you ran',
		run: (args, ctx) =>
			args[0] === '-c'
				? ok([], { clearHistory: true })
				: ok(
						ctx.history.map((h, i) =>
							text(`${String(i + 1).padStart(5)}  ${h}`),
						),
					),
	},
	echo: {
		group: 'Shell',
		usage: 'echo [text...]',
		summary: 'Print text ($USER, $HOME, $PWD work)',
		run: (args) => ok([text(args.join(' '))]),
	},
	env: {
		group: 'Shell',
		usage: 'env',
		summary: 'Environment variables',
		run: (_, ctx) =>
			ok(Object.entries(ENV(ctx)).map(([k, v]) => text(`${k}=${v}`))),
	},
	whoami: {
		group: 'Shell',
		usage: 'whoami',
		summary: 'Current user',
		run: () => ok([text(USER)]),
	},
	hostname: {
		group: 'Shell',
		usage: 'hostname',
		summary: 'Machine name',
		run: () => ok([text('PC')]),
	},
	uname: {
		group: 'Shell',
		usage: 'uname [-a]',
		summary: 'System name',
		run: (args) =>
			ok([
				text(
					args.includes('-a')
						? 'MINGW64_NT-10.0-26100 PC 3.5.4-0bc1222b.x86_64 2024-09-04 18:28 UTC x86_64 Msys'
						: 'MINGW64_NT-10.0-26100',
				),
			]),
	},
	date: {
		group: 'Shell',
		usage: 'date',
		summary: 'Current date and time',
		run: () => ok([text(dateText())]),
	},
	uptime: {
		group: 'Shell',
		usage: 'uptime',
		summary: 'How long this terminal has been open',
		run: (_, ctx) =>
			ok([
				text(
					` ${new Date().toTimeString().slice(0, 8)} up ${uptimeText(ctx)},  1 user,  load average: 0.08, 0.03, 0.01`,
				),
			]),
	},
	which: {
		group: 'Shell',
		usage: 'which <command>',
		summary: 'Where a command lives',
		run: (args) => {
			const name = args[0];
			if (!name) return fail('usage: which <command>');
			if (ALIASES[name])
				return ok([text(`alias ${name}='${ALIASES[name]}'`)]);
			if (COMMANDS[name]) return ok([text(`/usr/bin/${name}`)]);
			return fail(`which: no ${name} in (${PATH})`);
		},
	},
	alias: {
		group: 'Shell',
		usage: 'alias',
		summary: 'Command shortcuts',
		run: () =>
			ok(
				Object.entries(ALIASES).map(([k, v]) =>
					text(`alias ${k}='${v}'`),
				),
			),
	},
	wallpaper: {
		group: 'Portfolio',
		usage: 'wallpaper [id | next]',
		summary: 'List or change the desktop wallpaper',
		run: (args, ctx) => {
			const arg = args[0]?.toLowerCase();
			if (!arg) {
				return ok([
					...WALLPAPERS.map((w): Line => [
						{
							text: w.id === ctx.wallpaper ? '* ' : '  ',
							tone: 'green',
						},
						{
							text: w.id,
							tone: w.id === ctx.wallpaper ? 'green' : 'accent',
							run: `wallpaper ${w.id}`,
						},
						{ text: ' '.repeat(16 - w.id.length) },
						{ text: w.name, tone: 'muted' },
					]),
					blank,
					text(
						"Click one, or 'wallpaper next'. 'personalize' opens the picker.",
						'muted',
					),
				]);
			}
			const index = WALLPAPERS.findIndex((w) => w.id === ctx.wallpaper);
			const id =
				arg === 'next'
					? WALLPAPERS[(index + 1) % WALLPAPERS.length].id
					: arg;
			if (!isWallpaperId(id)) {
				return fail(
					`wallpaper: no wallpaper '${args[0]}'. Try 'wallpaper' to list them.`,
				);
			}
			const name = WALLPAPERS.find((w) => w.id === id)!.name;
			return ok([text(`Wallpaper set to ${name}.`, 'muted')], {
				wallpaper: id,
			});
		},
	},
	personalize: {
		group: 'Portfolio',
		usage: 'personalize',
		summary: 'Open the wallpaper picker',
		run: () =>
			ok([text('Opening Personalize…', 'muted')], {
				action: { kind: 'personalize' },
			}),
	},
	git: {
		group: 'Shell',
		usage: 'git <status | branch | log | --version>',
		summary: 'Version control',
		run: git,
	},
	sudo: {
		group: 'Shell',
		usage: 'sudo <command>',
		summary: 'Run as administrator',
		run: (args) =>
			args.length
				? fail(
						`[sudo] password for ${USER}:\n${USER} is not in the sudoers file. This incident will be reported.`,
					)
				: fail('usage: sudo <command>'),
	},
	exit: {
		group: 'Shell',
		usage: 'exit',
		summary: 'Close the terminal',
		run: () => ok([], { close: true }),
	},
};

// ---------- parsing ----------

/** Splits on && and ; outside quotes. */
function splitChain(input: string) {
	const parts: { cmd: string; op: '&&' | ';' | null }[] = [];
	let quote: string | null = null;
	let current = '';
	let op: '&&' | ';' | null = null;
	for (let i = 0; i < input.length; i++) {
		const c = input[i];
		if (quote) {
			if (c === quote) quote = null;
			current += c;
		} else if (c === '"' || c === "'") {
			quote = c;
			current += c;
		} else if (c === '\\' && i + 1 < input.length) {
			current += c + input[++i];
		} else if (c === ';' || (c === '&' && input[i + 1] === '&')) {
			parts.push({ cmd: current, op });
			op = c === ';' ? ';' : '&&';
			if (c === '&') i++;
			current = '';
		} else current += c;
	}
	parts.push({ cmd: current, op });
	return parts;
}

const hasUnquoted = (input: string, chars: string) => {
	let quote: string | null = null;
	for (let i = 0; i < input.length; i++) {
		const c = input[i];
		if (quote) {
			if (c === quote) quote = null;
		} else if (c === '"' || c === "'") quote = c;
		else if (c === '\\' || (c === '&' && input[i + 1] === '&')) i++;
		else if (chars.includes(c)) return true;
	}
	return false;
};

/** Words, honouring quotes and backslashes, with $VARS expanded. */
export function tokenize(input: string, env: Record<string, string> = {}) {
	const words: string[] = [];
	let word = '';
	let started = false;
	let quote: string | null = null;
	for (let i = 0; i < input.length; i++) {
		const c = input[i];
		if (c === '$' && quote !== "'") {
			const m = input.slice(i + 1).match(/^(\w+|\{\w+\})/);
			if (m) {
				word += env[m[1].replace(/[{}]/g, '')] ?? '';
				started = true;
				i += m[1].length;
				continue;
			}
		}
		if (quote) {
			if (c === quote) quote = null;
			else word += c;
		} else if (c === '"' || c === "'") {
			quote = c;
			started = true;
		} else if (c === '\\' && i + 1 < input.length) {
			word += input[++i];
			started = true;
		} else if (/\s/.test(c)) {
			if (started) words.push(word);
			word = '';
			started = false;
		} else {
			word += c;
			started = true;
		}
	}
	if (started) words.push(word);
	return words;
}

/** Edit distance where swapping two neighbours counts once (sl → ls). */
const distance = (a: string, b: string) => {
	const d = Array.from({ length: a.length + 1 }, (_, i) =>
		Array.from({ length: b.length + 1 }, (_, j) => (i ? (j ? 0 : i) : j)),
	);
	for (let i = 1; i <= a.length; i++) {
		for (let j = 1; j <= b.length; j++) {
			const cost = a[i - 1] === b[j - 1] ? 0 : 1;
			d[i][j] = Math.min(
				d[i - 1][j] + 1,
				d[i][j - 1] + 1,
				d[i - 1][j - 1] + cost,
			);
			if (
				i > 1 &&
				j > 1 &&
				a[i - 1] === b[j - 2] &&
				a[i - 2] === b[j - 1]
			) {
				d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
			}
		}
	}
	return d[a.length][b.length];
};

const NAMES = () => [...Object.keys(COMMANDS), ...Object.keys(ALIASES)];

function notFound(name: string): Result {
	const guess = NAMES()
		.map((n) => [n, distance(name.toLowerCase(), n)] as const)
		.filter(([, d]) => d <= 2)
		.sort((a, b) => a[1] - b[1])[0]?.[0];
	return {
		status: 127,
		lines: [
			text(`bash: ${name}: command not found`, 'error'),
			...(guess
				? [
						[
							{ text: 'Did you mean ', tone: 'muted' },
							{ text: guess, tone: 'accent', run: guess },
							{ text: '?', tone: 'muted' },
						] as Line,
					]
				: []),
		],
	};
}

/** Runs a command line (with && and ; chains) and merges the results. */
export function execute(input: string, ctx: Ctx): Result {
	if (hasUnquoted(input, '|<>&')) {
		return fail(
			'bash: pipes, redirection and background jobs are not supported here',
		);
	}
	const total: Result = { lines: [], status: 0 };
	const current = { ...ctx };
	for (const { cmd, op } of splitChain(input)) {
		if (op === '&&' && total.status !== 0) continue;
		let words = tokenize(cmd, ENV(current));
		if (!words.length) continue;
		const alias = ALIASES[words[0]];
		if (alias) words = [...tokenize(alias), ...words.slice(1)];
		const [name, ...args] = words;
		const command = COMMANDS[name] ?? COMMANDS[name.toLowerCase()];
		const result = command ? command.run(args, current) : notFound(name);
		if (result.clear) total.lines = [];
		total.lines.push(...result.lines);
		total.status = result.status;
		if (result.cwd) {
			current.prevCwd = result.prevCwd ?? current.cwd;
			current.cwd = result.cwd;
			total.cwd = current.cwd;
			total.prevCwd = current.prevCwd;
		}
		total.clear ||= result.clear;
		total.clearHistory ||= result.clearHistory;
		total.close ||= result.close;
		if (result.action) total.action = result.action;
		if (result.wallpaper) {
			total.wallpaper = result.wallpaper;
			current.wallpaper = result.wallpaper;
		}
	}
	return total;
}

// ---------- tab completion ----------

const OPEN_TARGETS = [
	'calendar',
	'chrome',
	'discord',
	'explorer',
	'github',
	'linkedin',
	'mail',
	'notepad',
	'photos',
	'spotify',
	'terminal',
	'videos',
	'vscode',
];

function pathCandidates(token: string, cwd: string) {
	const raw = token.replace(/\\ /g, ' ');
	const slash = raw.lastIndexOf('/');
	const dirPart = raw.slice(0, slash + 1);
	const base = raw.slice(slash + 1).toLowerCase();
	const found = lookup(cwd, dirPart || '.');
	if (found?.node.kind !== 'dir') return [];
	const dir = found.node;
	return sortedNames(dir)
		.filter(
			(n) =>
				n.toLowerCase().startsWith(base) &&
				(base.startsWith('.') || !n.startsWith('.')),
		)
		.map((n) => {
			const full = `${dirPart}${n}`.replace(/ /g, '\\ ');
			return dir.children[n].kind === 'dir' ? `${full}/` : `${full} `;
		});
}

const commonPrefix = (words: string[]) =>
	words.reduce((prefix, w) => {
		let i = 0;
		while (
			i < prefix.length &&
			i < w.length &&
			prefix[i].toLowerCase() === w[i].toLowerCase()
		)
			i++;
		return prefix.slice(0, i);
	});

/**
 * Bash-style Tab: completes the word before the cursor. One match completes
 * it; several fill their shared prefix and come back as `options` to list.
 */
export function complete(line: string, cwd: string) {
	const [, before, token] = line.match(/^(.*?)((?:\\ |\S)*)$/) ?? [
		'',
		line,
		'',
	];
	const first = !before.trim();
	const lower = token.toLowerCase();
	let candidates: string[];
	if (first) {
		candidates = NAMES()
			.filter((n) => n.startsWith(lower))
			.map((n) => `${n} `);
	} else {
		const cmd = before.trim().split(/\s+/)[0];
		candidates = pathCandidates(token, cwd);
		if (['help', 'man', 'which'].includes(cmd)) {
			candidates.push(
				...NAMES()
					.filter((n) => n.startsWith(lower))
					.map((n) => `${n} `),
			);
		}
		if (['open', 'code', 'projects'].includes(cmd)) {
			candidates.push(
				...PROJECTS.map((p) => p.file)
					.filter((f) => f.toLowerCase().startsWith(lower))
					.map((f) => `${f} `),
			);
		}
		if (cmd === 'wallpaper') {
			candidates.push(
				...[...WALLPAPERS.map((w) => w.id), 'next']
					.filter((id) => id.startsWith(lower))
					.map((id) => `${id} `),
			);
		}
		if (cmd === 'open') {
			candidates.push(
				...OPEN_TARGETS.filter((t) => t.startsWith(lower)).map(
					(t) => `${t} `,
				),
			);
		}
	}
	candidates = [...new Set(candidates)].sort();
	if (!candidates.length) return { line, options: [] };
	if (candidates.length === 1)
		return { line: before + candidates[0], options: [] };
	const prefix = commonPrefix(candidates);
	if (prefix.length > token.length)
		return { line: before + prefix, options: [] };
	return {
		line,
		options: candidates.map((c) => {
			const name = c.trimEnd().replace(/\\ /g, ' ');
			const isDir = name.endsWith('/');
			const base = name.replace(/\/$/, '').split('/').pop() ?? name;
			return isDir ? `${base}/` : base;
		}),
	};
}

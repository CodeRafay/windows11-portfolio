import { aboutText } from '../../../lib/about';
import { DESKTOP_ITEMS } from '../../../lib/desktop';
import {
	CV_URL,
	DISCORD_USERNAME,
	EMAIL,
	GITHUB_USER,
	LINKEDIN_URL,
	LINKS,
} from '../../../lib/metadata';
import { PROJECT_FOLDERS, PROJECTS, repoUrl } from '../../../lib/projects';
import type { StartAction } from '../../../lib/startMenu';

export type Tone =
	| 'dir'
	| 'link'
	| 'file'
	| 'error'
	| 'muted'
	| 'accent'
	| 'green'
	| 'yellow'
	| 'match';

/** A run of output text; `href` opens a URL, `run` runs a command on click. */
export type Seg = { text: string; tone?: Tone; href?: string; run?: string };
export type Line = Seg[];

export type FileNode = {
	kind: 'file';
	content: () => string;
	modified: string;
	/** What `open` does with it. */
	action?: StartAction;
	/** `cat` refuses binary files rather than printing garbage. */
	binary?: boolean;
	/** Bytes for `ls -l`; text files use their content length. */
	size?: number;
};

export type DirNode = {
	kind: 'dir';
	children: Record<string, Node>;
	modified: string;
	/** The File Explorer route that shows this folder, for `explorer .`. */
	explorer?: string;
	/** Shown by `ls -l` as `name -> target`. */
	linkTo?: string;
};

export type Node = FileNode | DirNode;

export const HOME = `/c/Users/${GITHUB_USER}`;

/** Defined in ~/.bashrc, which cat shows. */
export const ALIASES: Record<string, string> = {
	ll: 'ls -l',
	la: 'ls -a',
	'..': 'cd ..',
	cls: 'clear',
	dir: 'ls',
	vi: 'vim',
	cv: 'resume',
	start: 'explorer',
};

const DEFAULT_DATE = '2026-11-20T21:05:00';

const dir = (
	children: Record<string, Node> = {},
	extra: Partial<DirNode> = {},
): DirNode => ({ kind: 'dir', children, modified: DEFAULT_DATE, ...extra });

const file = (
	content: () => string,
	extra: Partial<FileNode> = {},
): FileNode => ({ kind: 'file', content, modified: DEFAULT_DATE, ...extra });

const projectCard = (p: (typeof PROJECTS)[number]) =>
	[
		`# ${p.name} (${p.year})`,
		'',
		p.summary,
		...(p.highlights?.length
			? ['', 'Highlights:', ...p.highlights.map((h) => `  - ${h}`)]
			: []),
		'',
		`Stack:  ${p.stack.join(', ')}`,
		`Source: ${repoUrl(p.repo)}`,
		...(p.live ? [`Live:   ${p.live}`] : []),
	].join('\n');

const projects = dir(
	Object.fromEntries(
		PROJECT_FOLDERS.map((folder) => [
			folder.name,
			dir(
				Object.fromEntries(
					PROJECTS.filter((p) => p.folder === folder.id).map((p) => [
						p.file,
						file(() => projectCard(p), {
							modified: `${p.year}-06-01T12:00:00`,
							action: {
								kind: 'item',
								windowId: 'vscode',
								id: p.file,
								href: '/vscode',
							},
						}),
					]),
				),
				{ explorer: '/explorer/projects' },
			),
		]),
	),
	{ explorer: '/explorer/projects' },
);

const contact = () =>
	[
		`Email:    ${EMAIL}`,
		`LinkedIn: ${LINKEDIN_URL}`,
		`GitHub:   https://github.com/${GITHUB_USER}`,
		`Discord:  ${DISCORD_USERNAME}`,
	].join('\n');

const about = DESKTOP_ITEMS.find((d) => d.id === 'about')!;

const cv = file(() => '', {
	binary: true,
	size: 98_304,
	action: { kind: 'url', href: CV_URL },
});

const links = dir(
	Object.fromEntries(
		LINKS.map((l) =>
			l.href === CV_URL
				? [l.name, cv]
				: [
						`${l.name}.url`,
						file(() => `[InternetShortcut]\nURL=${l.href}`, {
							action: { kind: 'url', href: l.href },
						}),
					],
		),
	),
	{ explorer: '/explorer/links' },
);

const media = (explorer: string) => dir({}, { explorer });

const pictures = media('/explorer/pictures');
const videos = media('/explorer/videos');

// Desktop shortcuts mirror the real desktop; its folders link to the real ones.
const desktopChildren: Record<string, Node> = {};
for (const item of DESKTOP_ITEMS) {
	if (item.id === 'about') {
		desktopChildren[`${item.name}${item.extension ?? ''}`] = file(
			aboutText,
			{
				modified: item.modified,
				action: { kind: 'route', href: item.href },
			},
		);
	} else if (item.type === 'Shortcut') {
		desktopChildren[`${item.name}.lnk`] = file(
			() => `Shortcut to ${item.href}`,
			{
				modified: item.modified,
				binary: true,
				size: 2048,
				action: { kind: 'route', href: item.href },
			},
		);
	} else if (item.id === 'projects') {
		desktopChildren[item.name] = {
			...projects,
			modified: item.modified,
			linkTo: `${HOME}/projects`,
		};
	} else if (item.id === 'links') {
		desktopChildren[item.name] = { ...links, modified: item.modified };
	} else if (item.id === 'pictures' || item.id === 'videos') {
		desktopChildren[item.name] = {
			...(item.id === 'pictures' ? pictures : videos),
			modified: item.modified,
			linkTo: `${HOME}/${item.name}`,
		};
	} else {
		desktopChildren[item.name] = dir(
			{},
			{ modified: item.modified, explorer: item.href },
		);
	}
}

const home = dir(
	{
		'.bashrc': file(() =>
			[
				'# ~/.bashrc',
				...Object.entries(ALIASES).map(([k, v]) => `alias ${k}='${v}'`),
				'',
				'echo "Type \'help\' to see available commands."',
			].join('\n'),
		),
		'about.txt': file(aboutText, {
			modified: about.modified,
			action: { kind: 'route', href: '/notepad/about' },
		}),
		'contact.txt': file(contact, {
			action: { kind: 'route', href: '/mail' },
		}),
		'Rafay_Adeel_CV.pdf': cv,
		Desktop: dir(desktopChildren, { explorer: '/explorer/desktop' }),
		Documents: dir({}, { explorer: '/explorer/documents' }),
		Downloads: dir({}, { explorer: '/explorer/downloads' }),
		Music: dir({}, { explorer: '/explorer/music' }),
		Pictures: pictures,
		Videos: videos,
		projects,
	},
	{ explorer: '/explorer/quick-access' },
);

const ROOT = dir({
	c: dir(
		{ Users: dir({ [GITHUB_USER]: home }) },
		{ explorer: '/explorer/this-pc' },
	),
});

/** Absolute, normalised path for `path` typed in `cwd` (~, ., .. handled). */
export function resolvePath(cwd: string, path: string) {
	let p = path;
	if (p === '~' || p.startsWith('~/')) p = HOME + p.slice(1);
	const parts = (p.startsWith('/') ? p : `${cwd}/${p}`).split('/');
	const out: string[] = [];
	for (const part of parts) {
		if (!part || part === '.') continue;
		if (part === '..') out.pop();
		else out.push(part);
	}
	return `/${out.join('/')}`;
}

/**
 * Looks a path up, matching names case-insensitively like Windows does, and
 * returns the node with its path in the real casing.
 */
export function lookup(cwd: string, path: string) {
	const abs = resolvePath(cwd, path);
	let node: Node = ROOT;
	let real = '';
	for (const part of abs.split('/').filter(Boolean)) {
		if (node.kind !== 'dir') return null;
		const name: string | undefined =
			part in node.children
				? part
				: Object.keys(node.children).find(
						(n) => n.toLowerCase() === part.toLowerCase(),
					);
		if (!name) return null;
		node = node.children[name];
		real += `/${name}`;
	}
	return { node, path: real || '/' };
}

/** Prompt form of a path: the home directory becomes ~. */
export const displayPath = (path: string) =>
	path === HOME
		? '~'
		: path.startsWith(`${HOME}/`)
			? `~${path.slice(HOME.length)}`
			: path;

/** Sorted like ls: case-insensitive, ignoring a leading dot. */
export const sortedNames = (node: DirNode) =>
	Object.keys(node.children).sort((a, b) =>
		a.replace(/^\./, '').localeCompare(b.replace(/^\./, ''), undefined, {
			sensitivity: 'base',
		}),
	);

/** Every file under a directory, depth first, with paths relative to it. */
export function walk(
	node: DirNode,
	prefix = '.',
	seen = new Set<Node>(),
): { path: string; node: Node }[] {
	const out: { path: string; node: Node }[] = [];
	for (const name of sortedNames(node)) {
		const child = node.children[name];
		const path = `${prefix}/${name}`;
		out.push({ path, node: child });
		// Symlinked folders point at nodes already listed; don't descend twice.
		if (child.kind === 'dir' && !child.linkTo && !seen.has(child)) {
			seen.add(child);
			out.push(...walk(child, path, seen));
		}
	}
	return out;
}

/** The nearest File Explorer route for a path, walking up to its parents. */
export function explorerRoute(path: string) {
	for (let p = path; ; p = resolvePath(p, '..')) {
		const found = lookup('/', p)?.node;
		if (found?.kind === 'dir' && found.explorer) return found.explorer;
		if (p === '/') return '/explorer/this-pc';
	}
}

/**
 * The terminal path for a File Explorer route, for "Open in Terminal": the
 * first real folder (not a symlinked copy) shown at that route, or null.
 * /explorer/quick-access → ~, /explorer/projects → ~/projects.
 */
export function terminalPathFor(route: string) {
	const home = lookup('/', HOME)!.node as DirNode;
	if (home.explorer === route) return '~';
	const hit = walk(home).find(
		({ node }) =>
			node.kind === 'dir' && !node.linkTo && node.explorer === route,
	);
	return hit ? `~${hit.path.slice(1)}` : null;
}

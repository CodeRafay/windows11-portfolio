import { DESKTOP_ITEMS, recycleBinIcon } from './desktop';
import { EVENTS_NEWEST_FIRST, formatMonth, formatRange } from './experience';
import { ADDRESSABLE, DESKTOP_FOLDER_PATH, parentOf } from './explorer';
import { DISCORD_ID, GITHUB_USER, LINKEDIN_URL, LINKS } from './metadata';
import { PROJECT_FOLDERS, PROJECTS, repoUrl } from './projects';
import { WINDOW_IDS, WINDOWS, type WindowId } from './windows';

export type StartAction =
	| { kind: 'window'; id: WindowId }
	| { kind: 'route'; href: string }
	| { kind: 'url'; href: string }
	/** Opens a window's route, then selects one item inside it. */
	| { kind: 'item'; windowId: WindowId; id: string; href: string }
	/** Opens the Personalize (wallpaper) panel. */
	| { kind: 'personalize' };

export const CATEGORIES = [
	'Apps',
	'Folders',
	'Documents',
	'Projects',
	'Experience',
	'Links',
] as const;

export type Category = (typeof CATEGORIES)[number];

export type StartItem = {
	id: string;
	name: string;
	icon: string;
	category: Category;
	/** Second line: item type, date or org. */
	subtitle: string;
	/** Longer text for the search details pane. */
	description?: string;
	/** Extra words search matches on, beyond the name. */
	keywords: string;
	action: StartAction;
	/** Extra actions in the details pane, opened in a new tab. */
	links?: { label: string; href: string }[];
	/** Route of the containing folder, for "Open file location". */
	location?: string;
};

const APP_KEYWORDS: Partial<Record<WindowId, string>> = {
	fileExplorer: 'files folders browse documents',
	notepad: 'about me text editor bio',
	terminal: 'bash shell cmd command prompt console git',
	vscode: 'code editor projects portfolio ide',
	calendar: 'experience work career jobs timeline cv resume',
	mail: 'contact me email message hire',
};

const windowApps: StartItem[] = WINDOW_IDS.filter(
	(id) => WINDOWS[id].defaultPath,
).map((id) => ({
	id: `app:${id}`,
	name: WINDOWS[id].name,
	icon: WINDOWS[id].icon,
	category: 'Apps',
	subtitle: 'App',
	keywords: APP_KEYWORDS[id] ?? '',
	action: { kind: 'window', id },
}));

const shortcut = (
	id: string,
	name: string,
	icon: string,
	action: StartAction,
	keywords: string,
): StartItem => ({
	id: `app:${id}`,
	name,
	icon,
	category: 'Apps',
	subtitle: 'App',
	keywords,
	action,
});

export const APPS: StartItem[] = [
	...windowApps,
	shortcut(
		'photos',
		'Photos',
		'/icons/pictures/pictures.png',
		{ kind: 'route', href: '/explorer/pictures' },
		'pictures images gallery',
	),
	shortcut(
		'videos',
		'Videos',
		'/icons/videos/videos.png',
		{ kind: 'route', href: '/explorer/videos' },
		'movies clips media player',
	),
	shortcut(
		'chrome',
		'Chrome',
		'/icons/chrome/chrome.png',
		{ kind: 'url', href: `https://github.com/${GITHUB_USER}` },
		'browser web internet github google',
	),
	shortcut(
		'spotify',
		'Spotify',
		'/icons/spotify/spotify.png',
		{ kind: 'route', href: '/explorer/podcasts' },
		'music podcasts audio',
	),
	shortcut(
		'discord',
		'Discord',
		'/icons/discord/discord.png',
		{ kind: 'url', href: `https://discord.com/users/${DISCORD_ID}` },
		'chat message dm',
	),
	shortcut(
		'linkedin',
		'LinkedIn',
		'/svg/linkedin.svg',
		{ kind: 'url', href: LINKEDIN_URL },
		'profile network jobs career',
	),
	{
		...shortcut(
			'personalize',
			'Personalize',
			'/wallpapers/thumbs/bloom.webp',
			{ kind: 'personalize' },
			'wallpaper background desktop theme settings personalization',
		),
		subtitle: 'Settings',
	},
];

const app = (id: string) => APPS.find((a) => a.id === `app:${id}`)!;

/** Start menu Pinned grid, in Windows' fixed order. */
export const PINNED: StartItem[] = [
	'fileExplorer',
	'chrome',
	'mail',
	'vscode',
	'terminal',
	'calendar',
	'notepad',
	'photos',
	'videos',
	'spotify',
	'discord',
	'linkedin',
].map(app);

/** All apps, A to Z, as Windows lists them. */
export const APPS_A_TO_Z = [...APPS].sort((a, b) =>
	a.name.localeCompare(b.name),
);

const FOLDERS: StartItem[] = ADDRESSABLE.map((folder) => ({
	id: `folder:${folder.href}`,
	name: folder.label,
	icon: folder.icon || recycleBinIcon(false),
	category: 'Folders',
	subtitle: folder.href.includes('/drives/') ? 'Drive' : 'File folder',
	keywords: folder.href.replaceAll('/', ' ').replaceAll('-', ' '),
	action: { kind: 'route', href: folder.href },
	location: parentOf(folder.href) ?? undefined,
}));

const about = DESKTOP_ITEMS.find((d) => d.id === 'about')!;
const cv = LINKS.find((l) => l.href.endsWith('.pdf'))!;

const DOCUMENTS: StartItem[] = [
	{
		id: 'doc:about',
		name: `${about.name}${about.extension ?? ''}`,
		icon: about.icon,
		category: 'Documents',
		subtitle: about.type,
		description: 'Who I am, what I do and how to reach me.',
		keywords: 'about me bio introduction notepad txt',
		action: { kind: 'route', href: about.href },
		location: DESKTOP_FOLDER_PATH,
	},
	{
		id: 'doc:cv',
		name: cv.name,
		icon: cv.icon,
		category: 'Documents',
		subtitle: 'PDF Document',
		description: 'My CV: experience, education, projects and skills.',
		keywords: 'cv resume pdf hire',
		action: { kind: 'url', href: cv.href },
		location: '/explorer/links',
	},
];

const folderName = (id: string) =>
	PROJECT_FOLDERS.find((f) => f.id === id)?.name ?? id;

const PROJECT_ITEMS: StartItem[] = PROJECTS.map((p) => ({
	id: `project:${p.file}`,
	name: p.name,
	icon: WINDOWS.vscode.icon,
	category: 'Projects',
	subtitle: `${p.file} · ${p.year}`,
	description: p.summary,
	keywords: [
		p.file,
		folderName(p.folder).replaceAll('-', ' '),
		p.year,
		p.stack.join(' '),
		p.summary,
		p.highlights?.join(' ') ?? '',
	].join(' '),
	action: { kind: 'item', windowId: 'vscode', id: p.file, href: '/vscode' },
	links: [
		...(p.live ? [{ label: 'Live demo', href: p.live }] : []),
		{ label: 'View source', href: repoUrl(p.repo) },
	],
}));

const EXPERIENCE: StartItem[] = EVENTS_NEWEST_FIRST.map((e) => ({
	id: `event:${e.id}`,
	name: e.title,
	icon: WINDOWS.calendar.icon,
	category: 'Experience',
	subtitle: `${e.org} · ${formatRange(e)}`,
	description: e.details?.[0],
	keywords: [
		e.org,
		e.calendar,
		e.where ?? '',
		e.details?.join(' ') ?? '',
	].join(' '),
	action: { kind: 'item', windowId: 'calendar', id: e.id, href: '/calendar' },
}));

// Profiles not already covered by an app (LinkedIn, Discord) or the CV, and
// no mailto: the Mail app is how visitors write to me.
const appHrefs = new Set(
	APPS.map((a) => (a.action.kind === 'url' ? a.action.href : '')),
);
const LINK_ITEMS: StartItem[] = LINKS.filter(
	(l) => l !== cv && !appHrefs.has(l.href) && !l.href.startsWith('mailto:'),
).map((l) => ({
	id: `link:${l.href}`,
	name: l.name,
	icon: l.icon,
	category: 'Links',
	subtitle: 'Website',
	keywords: l.href,
	action: { kind: 'url', href: l.href },
	location: '/explorer/links',
}));

const INDEX: StartItem[] = [
	...APPS,
	...FOLDERS,
	...DOCUMENTS,
	...PROJECT_ITEMS,
	...EXPERIENCE,
	...LINK_ITEMS,
];

/** "2026-10-14T18:22:00" → "Oct 14", the same on server and client. */
const shortDate = (iso: string) =>
	`${formatMonth(iso.slice(0, 7)).slice(0, 3)} ${Number(iso.slice(8, 10))}`;

const desktop = (id: string) => DESKTOP_ITEMS.find((d) => d.id === id)!;
const desktopShortcut = (id: string, category: Category): StartItem => {
	const d = desktop(id);
	return {
		id: `recent:${d.id}`,
		name: d.name,
		icon: d.icon,
		category,
		subtitle: shortDate(d.modified),
		keywords: '',
		action: { kind: 'route', href: d.href },
	};
};

const newestProject = PROJECT_ITEMS.find(
	(p) =>
		p.id ===
		`project:${[...PROJECTS].sort((a, b) => b.year - a.year)[0].file}`,
)!;

/** Recommended: the first six show on the Start menu, the rest under More. */
export const RECOMMENDED: StartItem[] = [
	{ ...DOCUMENTS[0], subtitle: shortDate(about.modified) },
	{ ...DOCUMENTS[1], subtitle: 'Recently added' },
	{ ...EXPERIENCE[0], subtitle: formatRange(EVENTS_NEWEST_FIRST[0]) },
	{ ...newestProject, subtitle: 'Recently added' },
	desktopShortcut('mail', 'Apps'),
	desktopShortcut('projects', 'Folders'),
	desktopShortcut('tools', 'Folders'),
	desktopShortcut('podcasts', 'Folders'),
	desktopShortcut('links', 'Folders'),
	{ ...PROJECT_ITEMS[0], subtitle: 'Most starred' },
];

const normalize = (s: string) =>
	s
		.normalize('NFD')
		.replace(/\p{Diacritic}/gu, '')
		.toLowerCase();

const score = (item: StartItem, query: string, terms: string[]) => {
	const name = normalize(item.name);
	const haystack = `${name} ${normalize(item.keywords)}`;
	if (!terms.every((t) => haystack.includes(t))) return 0;
	if (name === query) return 5;
	if (name.startsWith(query)) return 4;
	if (` ${name.replace(/[._\-()]/g, ' ')}`.includes(` ${query}`)) return 3;
	if (name.includes(query)) return 2;
	// The org or file name beats a word buried in a description.
	if (normalize(item.subtitle).includes(query)) return 1.5;
	return 1;
};

export type SearchResults = {
	best: StartItem | null;
	groups: { category: Category; items: StartItem[] }[];
	/** Best match then every group, in display order, for arrow keys. */
	flat: StartItem[];
};

const PER_GROUP = 5;

/** Windows-style search: a best match, then results grouped by type. */
export function searchStart(raw: string): SearchResults {
	const query = normalize(raw.trim().replace(/\s+/g, ' '));
	if (!query) return { best: null, groups: [], flat: [] };
	const terms = query.split(' ');
	// Array sort is stable, so ties keep INDEX order (apps first).
	const ranked = INDEX.map((item) => ({ item, s: score(item, query, terms) }))
		.filter((r) => r.s > 0)
		.sort((a, b) => b.s - a.s)
		.map((r) => r.item);
	const [best = null, ...rest] = ranked;
	const groups = CATEGORIES.map((category) => ({
		category,
		items: rest.filter((i) => i.category === category).slice(0, PER_GROUP),
	})).filter((g) => g.items.length);
	return {
		best,
		groups,
		flat: best ? [best, ...groups.flatMap((g) => g.items)] : [],
	};
}

export const webSearchUrl = (query: string) =>
	`https://www.bing.com/search?q=${encodeURIComponent(query.trim())}`;

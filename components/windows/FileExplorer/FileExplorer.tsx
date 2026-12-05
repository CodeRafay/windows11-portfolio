'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
	type KeyboardEvent,
	type MouseEvent as ReactMouseEvent,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from 'react';
import {
	LuArrowLeft,
	LuArrowRight,
	LuArrowUp,
	LuArrowLeftRight,
	LuArrowUpDown,
	LuChevronDown,
	LuChevronUp,
	LuCirclePlus,
	LuClipboard,
	LuCopy,
	LuEllipsis,
	LuFolderOpen,
	LuGrid2X2,
	LuInfo,
	LuLayoutDashboard,
	LuLayoutList,
	LuLink,
	LuList,
	LuListChecks,
	LuListX,
	LuMonitor,
	LuPanelRight,
	LuPin,
	LuRotateCw,
	LuScissors,
	LuSettings,
	LuShare,
	LuSquare,
	LuSquareSplitHorizontal,
	LuSquareTerminal,
	LuTableProperties,
	LuTextCursorInput,
	LuTrash2,
	LuUndo2,
} from 'react-icons/lu';
import { useOpenInTerminal } from '../../../hooks/useWindowManager';
import { DESKTOP_PATH } from '../../../lib/desktop';
import { parentOf } from '../../../lib/explorer';
import { useWindowStore } from '../../../store/windows';
import {
	type MenuItem,
	menuPoint,
	useContextMenu,
} from '../../modules/ContextMenu/ContextMenu';
import DraggableWindow from '../../utils/DraggableWindow/DraggableWindow';
import { DialogPortal } from '../ConfirmDialog/ConfirmDialog';
import Dialog from '../Dialog/Dialog';
import { terminalPathFor } from '../Terminal/fs';
import AddressBar from './AddressBar';
import CommandMenu from './CommandMenu';
import styles from './FileExplorer.module.css';
import { clearHighlight, filterItems, ITEMS } from './search';
import SearchBox from './SearchBox';
import Sidebar from './Sidebar';
import {
	type Sort,
	sortItems,
	usePref,
	type View,
	VIEWS,
	writePref,
} from './view';

export type Column = { label: string; width: string; align?: 'right' };

/** Folder-specific commands, shown after View like Windows does. */
export type ToolbarAction = {
	label: string;
	icon: ReactNode;
	onClick: () => void;
	disabled?: boolean;
};

// Matches the widths of the list rows in styles/utils/List.module.css.
const DEFAULT_COLUMNS: Column[] = [
	{ label: 'Name', width: '40%' },
	{ label: 'Date modified', width: '25%' },
	{ label: 'Type', width: '25%' },
	{ label: 'Size', width: '10%' },
];

const menuImage = (src: string) => (
	<Image src={src} alt="" width={16} height={16} />
);

const VIEW_KEY = 'explorer-view';
const PANE_KEY = 'explorer-details-pane';

const VIEW_ITEMS: Record<View, { label: string; icon: ReactNode }> = {
	'extra-large': { label: 'Extra large icons', icon: <LuSquare /> },
	large: { label: 'Large icons', icon: <LuSquare /> },
	medium: { label: 'Medium icons', icon: <LuSquare /> },
	small: { label: 'Small icons', icon: <LuGrid2X2 /> },
	list: { label: 'List', icon: <LuList /> },
	details: { label: 'Details', icon: <LuTableProperties /> },
	tiles: { label: 'Tiles', icon: <LuLayoutList /> },
	content: { label: 'Content', icon: <LuLayoutDashboard /> },
};

// The folder the terminal calls ~, e.g. C:\Users\<name>.
const USER_DIR = DESKTOP_PATH.replace(/\\Desktop$/, '');

/** The folder that holds this one, as Windows writes it, if it has a path. */
const locationOf = (route: string) => {
	const path = terminalPathFor(route);
	if (!path) return null;
	const full = path.replace(/^~/, USER_DIR).replaceAll('/', '\\');
	return full.slice(0, full.lastIndexOf('\\'));
};

const noop = () => {};

// Clipboard and file commands; greyed out because nothing is ever selected.
const EDIT_COMMANDS = [
	{ label: 'Cut', icon: <LuScissors /> },
	{ label: 'Copy', icon: <LuCopy /> },
	{ label: 'Paste', icon: <LuClipboard /> },
	{ label: 'Rename', icon: <LuTextCursorInput /> },
	{ label: 'Share', icon: <LuShare /> },
	{ label: 'Delete', icon: <LuTrash2 /> },
];

type Props = {
	folder: string;
	/** Icon folder name under /icons, or a full path starting with "/". */
	icon: string;
	/** Details view: column headers above a list. Otherwise an icon view. */
	topNav: boolean;
	/** Header columns when topNav is on; defaults to the usual file columns. */
	columns?: Column[];
	toolbarActions?: ToolbarAction[];
	/** Extra right-click items for empty space (e.g. Empty Recycle Bin). */
	backgroundMenu?: MenuItem[];
	/** Folders like the Recycle Bin where "New" is unavailable. */
	readOnly?: boolean;
	/** Shown in the status bar; omit when the count isn't meaningful. */
	itemCount?: number;
	component?: ReactNode;
	/** More › Select all / none / Invert, for folders with a selection. */
	selection?: { all: () => void; none: () => void; invert: () => void };
};

function FileExplorer(props: Props) {
	const router = useRouter();
	const menu = useContextMenu();
	const openInTerminal = useOpenInTerminal();
	// The explorer's own route, not the URL: the URL follows whichever window
	// is focused, but the sidebar should keep highlighting this folder.
	const explorerPath =
		useWindowStore((s) => s.windows.fileExplorer.path) ?? '';

	// History is recorded by useRouteSync on every explorer navigation.
	const { entries, index } = useWindowStore((s) => s.explorerHistory);
	const explorerGo = useWindowStore((s) => s.explorerGo);

	const iconSrc = props.icon.startsWith('/')
		? props.icon
		: `/icons/${props.icon}/${props.icon}.png`;

	const go = (delta: -1 | 1) => {
		const target = explorerGo(delta);
		if (target) router.push(target);
	};
	const parent = parentOf(explorerPath);

	// Search filters the folder in place. It belongs to this folder view: a
	// new folder mounts a new FileExplorer, and a relaunch starts empty.
	const [query, setQuery] = useState('');
	const [matches, setMatches] = useState(0);
	const content = useRef<HTMLDivElement>(null);
	const searchInput = useRef<HTMLInputElement>(null);
	const { session, open, minimized } = useWindowStore(
		(s) => s.windows.fileExplorer,
	);
	// Sorting and dialogs belong to the folder view too.
	const [sort, setSort] = useState<Sort | null>(null);
	const [dialog, setDialog] = useState<'denied' | 'properties' | null>(null);
	const [searchSession, setSearchSession] = useState(session);
	if (session !== searchSession) {
		setSearchSession(session);
		setQuery('');
		setSort(null);
		setDialog(null);
	}
	const searching = query.trim() !== '';

	// The layout is a per-browser preference, like Windows remembering it.
	// Folders shown as a grid of tiles (Home, This PC, Pictures) keep theirs.
	const listFolder = props.topNav;
	const savedView = usePref<View>(VIEW_KEY, 'details', VIEWS);
	const view: View = listFolder ? savedView : 'large';
	const setView = (next: View) => listFolder && writePref(VIEW_KEY, next);
	const detailsPane = usePref(PANE_KEY, 'off', ['on', 'off']) === 'on';
	const columns = props.columns ?? DEFAULT_COLUMNS;

	// Re-runs when the folder's content changes too (Recycle Bin, Desktop).
	useEffect(() => {
		if (!content.current) return;
		setMatches(filterItems(content.current, query));
	}, [query, props.component]);
	useEffect(() => {
		if (!content.current) return;
		const labels = props.topNav
			? (props.columns ?? DEFAULT_COLUMNS).map((c) => c.label)
			: ['Name'];
		sortItems(content.current, sort, labels);
	}, [sort, props.component, props.columns, props.topNav]);
	useEffect(() => clearHighlight, []);

	// Column headers: a second click on the same one reverses the order.
	const sortByHeader = (column: string) =>
		setSort({
			column,
			descending: sort?.column === column && !sort.descending,
		});
	const sortColumns = listFolder ? columns.map((c) => c.label) : ['Name'];

	const denied = () => setDialog('denied');
	const newMenu: MenuItem[] = [
		{
			label: 'Folder',
			icon: menuImage('/icons/folder/folder.png'),
			onSelect: denied,
		},
		'separator',
		{
			label: 'Shortcut',
			icon: menuImage('/icons/shortcut/shortcut.png'),
			onSelect: denied,
		},
		{
			label: 'Text Document',
			icon: menuImage('/icons/notes/notes.png'),
			onSelect: denied,
		},
	];

	const sortMenu: MenuItem[] = [
		...sortColumns.map((column) => ({
			label: column,
			checked: sort?.column === column,
			onSelect: () =>
				setSort({ column, descending: sort?.descending ?? false }),
		})),
		'separator',
		...[false, true].map((descending) => ({
			label: descending ? 'Descending' : 'Ascending',
			checked: !!sort && sort.descending === descending,
			onSelect: () =>
				setSort({ column: sort?.column ?? 'Name', descending }),
		})),
	];

	const viewMenu: MenuItem[] = [
		...VIEWS.map((v) => ({
			...VIEW_ITEMS[v],
			checked: view === v,
			disabled: !listFolder && view !== v,
			onSelect: () => setView(v),
		})),
		'separator',
		{
			label: 'Details pane',
			icon: <LuPanelRight />,
			checked: detailsPane,
			onSelect: () => writePref(PANE_KEY, detailsPane ? 'off' : 'on'),
		},
		{
			label: 'Preview pane',
			icon: <LuSquareSplitHorizontal />,
			disabled: true,
			onSelect: noop,
		},
	];

	// What Windows offers with nothing selected; selection commands work
	// where the folder has a selection (Recycle Bin).
	const select = props.selection;
	const moreMenu: MenuItem[] = [
		{ label: 'Undo', icon: <LuUndo2 />, disabled: true, onSelect: noop },
		{
			label: 'Pin to Home',
			icon: <LuPin />,
			disabled: true,
			onSelect: noop,
		},
		'separator',
		{
			label: 'Select all',
			icon: <LuListChecks />,
			disabled: !select,
			onSelect: () => select?.all(),
		},
		{
			label: 'Select none',
			icon: <LuListX />,
			disabled: !select,
			onSelect: () => select?.none(),
		},
		{
			label: 'Invert selection',
			icon: <LuArrowLeftRight />,
			disabled: !select,
			onSelect: () => select?.invert(),
		},
		'separator',
		{
			label: 'Properties',
			icon: <LuInfo />,
			onSelect: () => setDialog('properties'),
		},
		{
			label: 'Options',
			icon: <LuSettings />,
			disabled: true,
			onSelect: noop,
		},
	];

	const location = locationOf(explorerPath);
	const total = props.itemCount ?? 0;
	const totalLabel = `${total} ${total === 1 ? 'item' : 'items'}`;

	const itemCount = searching
		? matches
		: (props.itemCount ?? (props.component ? undefined : 0));

	// Right-click in the folder: an item menu on an item, a folder menu on
	// empty space. Rows that handle it themselves (Recycle Bin) prevent default.
	const onContentMenu = (e: ReactMouseEvent) => {
		if (e.shiftKey || e.defaultPrevented) return;
		e.preventDefault();
		const item = (e.target as Element).closest<HTMLElement>(ITEMS);
		if (!item) {
			const here = terminalPathFor(explorerPath) ?? '~';
			menu.open({
				...menuPoint(e),
				items: [
					{
						label: 'Refresh',
						icon: <LuRotateCw />,
						onSelect: () => router.refresh(),
					},
					{
						label: 'Open in Terminal',
						icon: <LuSquareTerminal />,
						onSelect: () => openInTerminal(here),
					},
					...(props.backgroundMenu?.length
						? (['separator', ...props.backgroundMenu] as MenuItem[])
						: []),
				],
			});
			return;
		}
		const link = item.closest('a') ?? item.querySelector('a');
		const href = link?.getAttribute('href') ?? '';
		const folder = href.startsWith('/explorer/') && terminalPathFor(href);
		const items: MenuItem[] = [
			{
				label: 'Open',
				icon: <LuFolderOpen />,
				// Exactly what a left click does: links, routes and media.
				onSelect: () => (link ?? item).click(),
				bold: true,
			},
		];
		if (folder) {
			items.push({
				label: 'Open in Terminal',
				icon: <LuSquareTerminal />,
				onSelect: () => openInTerminal(folder),
			});
		}
		if (/^https?:\/\//.test(href)) {
			items.push({
				label: 'Copy link',
				icon: <LuLink />,
				onSelect: () => {
					navigator.clipboard?.writeText(href).catch(() => {});
				},
			});
		}
		menu.open({ ...menuPoint(e, item), items });
	};

	// Windows' shortcuts for the search box.
	const onKeyDown = (e: KeyboardEvent) => {
		if ((e.ctrlKey || e.metaKey) && (e.key === 'f' || e.key === 'e')) {
			e.preventDefault();
			searchInput.current?.focus();
			searchInput.current?.select();
			return;
		}
		// Ctrl+Shift+1..8 pick a layout, in View menu order.
		const digit = /^Digit([1-8])$/.exec(e.code);
		if ((e.ctrlKey || e.metaKey) && e.shiftKey && digit && listFolder) {
			e.preventDefault();
			setView(VIEWS[Number(digit[1]) - 1]);
		}
	};

	return (
		<DraggableWindow
			windowId="fileExplorer"
			topTitle={
				searching ? `Search Results in ${props.folder}` : props.folder
			}
			topIcon={<Image src={iconSrc} alt="" width={16} height={16} />}
			tabbed
		>
			<div className={styles.explorer} onKeyDown={onKeyDown}>
				<div className={styles.addressRow}>
					<div className={styles.navButtons}>
						<button
							type="button"
							onClick={() => go(-1)}
							disabled={entries[index - 1] === undefined}
							aria-label="Back"
						>
							<LuArrowLeft />
						</button>
						<button
							type="button"
							onClick={() => go(1)}
							disabled={entries[index + 1] === undefined}
							aria-label="Forward"
						>
							<LuArrowRight />
						</button>
						<button
							type="button"
							onClick={() => parent && router.push(parent)}
							disabled={!parent}
							aria-label="Up"
						>
							<LuArrowUp />
						</button>
						<button
							type="button"
							onClick={() => router.refresh()}
							aria-label="Refresh"
						>
							<LuRotateCw />
						</button>
					</div>
					{/* Remount on folder change so an open edit resets. */}
					<AddressBar key={props.folder} folder={props.folder} />
					<SearchBox
						folder={props.folder}
						query={query}
						onChange={setQuery}
						inputRef={searchInput}
					/>
				</div>

				<div className={styles.commandBar}>
					<CommandMenu
						icon={<LuCirclePlus />}
						label="New"
						items={newMenu}
						disabled={props.readOnly}
					/>
					<span className={styles.divider} />
					{EDIT_COMMANDS.map((command) => (
						<button
							key={command.label}
							type="button"
							className={styles.iconCommand}
							aria-label={command.label}
							title={command.label}
							disabled
						>
							{command.icon}
						</button>
					))}
					<span className={styles.divider} />
					<CommandMenu
						icon={<LuArrowUpDown />}
						label="Sort"
						items={sortMenu}
					/>
					<CommandMenu
						icon={<LuMonitor />}
						label="View"
						items={viewMenu}
					/>
					{props.toolbarActions && (
						<>
							<span className={styles.divider} />
							{props.toolbarActions.map((action) => (
								<button
									key={action.label}
									type="button"
									className={styles.textCommand}
									onClick={action.onClick}
									disabled={action.disabled}
									aria-label={action.label}
									title={action.label}
								>
									{action.icon}
									<span>{action.label}</span>
								</button>
							))}
						</>
					)}
					<span className={styles.divider} />
					<CommandMenu
						icon={<LuEllipsis />}
						ariaLabel="See more"
						items={moreMenu}
					/>
					<button
						type="button"
						className={`${styles.textCommand} ${styles.details} ${detailsPane ? styles.pressed : ''}`}
						aria-pressed={detailsPane}
						aria-label="Details pane"
						title="Details pane"
						onClick={() =>
							writePref(PANE_KEY, detailsPane ? 'off' : 'on')
						}
					>
						<LuPanelRight />
						<span>Details</span>
					</button>
				</div>

				<div className={styles.body}>
					<Sidebar currentPath={explorerPath} />
					<main className={styles.content}>
						{props.topNav && view === 'details' && (
							<div className={styles.columns}>
								{columns.map((column) => (
									<button
										key={column.label}
										type="button"
										style={{
											width: column.width,
											justifyContent:
												column.align === 'right'
													? 'flex-end'
													: undefined,
										}}
										onClick={() =>
											sortByHeader(column.label)
										}
										aria-sort={
											sort?.column === column.label
												? sort.descending
													? 'descending'
													: 'ascending'
												: undefined
										}
									>
										{sort?.column === column.label && (
											<span
												className={styles.sortArrow}
												aria-hidden
											>
												{sort.descending ? (
													<LuChevronDown />
												) : (
													<LuChevronUp />
												)}
											</span>
										)}
										<p>{column.label}</p>
									</button>
								))}
							</div>
						)}
						<div
							className={styles.child}
							ref={content}
							onContextMenu={onContentMenu}
							data-view={listFolder ? view : undefined}
						>
							{props.component || (
								<p className={styles.emptyFolder}>
									This folder is empty.
								</p>
							)}
							{props.component && searching && !matches && (
								<p className={styles.emptyFolder}>
									No items match your search.
								</p>
							)}
						</div>
					</main>
					{detailsPane && (
						<aside
							className={styles.detailsPane}
							aria-label="Details"
						>
							<Image
								src={iconSrc}
								alt=""
								width={64}
								height={64}
								unoptimized
							/>
							<h2>{props.folder}</h2>
							{props.itemCount !== undefined && (
								<p>{totalLabel}</p>
							)}
							<dl>
								<dt>Type</dt>
								<dd>File folder</dd>
								{location && (
									<>
										<dt>Location</dt>
										<dd>{location}</dd>
									</>
								)}
							</dl>
						</aside>
					)}
				</div>

				<footer className={styles.statusBar}>
					<p>
						{itemCount !== undefined &&
							`${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
					</p>
					<div className={styles.viewToggles}>
						{(['details', 'large'] as const).map((v) => (
							<button
								key={v}
								type="button"
								className={view === v ? styles.activeView : ''}
								title={VIEW_ITEMS[v].label}
								aria-label={VIEW_ITEMS[v].label}
								aria-pressed={view === v}
								disabled={!listFolder}
								onClick={() => setView(v)}
							>
								{VIEW_ITEMS[v].icon}
							</button>
						))}
					</div>
				</footer>
				{menu.element}
				{dialog && open && !minimized && (
					<DialogPortal>
						{dialog === 'denied' ? (
							<Dialog
								title="Destination Folder Access Denied"
								icon="/icons/error/error.png"
								onClose={() => setDialog(null)}
								buttons={[
									{
										label: 'OK',
										onClick: () => setDialog(null),
										primary: true,
									},
								]}
							>
								<p>
									You need permission to perform this action.
								</p>
								<p>
									This portfolio&apos;s folders are read-only.
								</p>
							</Dialog>
						) : (
							<Dialog
								title={`${props.folder} Properties`}
								icon={iconSrc}
								onClose={() => setDialog(null)}
								buttons={[
									{
										label: 'OK',
										onClick: () => setDialog(null),
										primary: true,
									},
								]}
							>
								<dl className={styles.properties}>
									<dt>Name:</dt>
									<dd>{props.folder}</dd>
									<dt>Type:</dt>
									<dd>File folder</dd>
									{location && (
										<>
											<dt>Location:</dt>
											<dd>{location}</dd>
										</>
									)}
									{props.itemCount !== undefined && (
										<>
											<dt>Contains:</dt>
											<dd>{totalLabel}</dd>
										</>
									)}
								</dl>
							</Dialog>
						)}
					</DialogPortal>
				)}
			</div>
		</DraggableWindow>
	);
}

export default FileExplorer;

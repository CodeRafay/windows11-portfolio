'use client';

import { motion } from 'motion/react';
import Image from 'next/image';
import {
	type KeyboardEvent,
	type ReactNode,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import { AiOutlinePoweroff } from 'react-icons/ai';
import { IoIosArrowBack, IoIosArrowForward } from 'react-icons/io';
import { LuLock, LuLogOut, LuPower, LuRotateCw } from 'react-icons/lu';
import { VscFolderOpened, VscLinkExternal, VscSearch } from 'react-icons/vsc';
import { useOpenRoute, useRunAction } from '../../../hooks/useWindowManager';
import {
	APPS_A_TO_Z,
	PINNED,
	RECOMMENDED,
	searchStart,
	webSearchUrl,
	type StartItem,
} from '../../../lib/startMenu';
import { lock, useVisitor } from '../../../store/visitor';
import { useContextMenu } from '../ContextMenu/ContextMenu';
import styles from './WindowsMenu.module.css';

type Props = {
	winMenu: boolean;
	handleWinMenu: () => void;
};

type View = 'home' | 'allApps' | 'recommended';

const slideVerticalAnimation = {
	open: {
		y: 0,
		transition: {
			duration: 0.3,
		},
		display: 'block',
	},
	close: {
		y: 550,
		transition: {
			duration: 0.3,
		},
		transitionEnd: {
			display: 'none',
		},
	},
};

// Browsers only let a page close a tab a script opened, so a tab the visitor
// opened themselves leaves the site instead.
const shutDown = () => {
	window.close();
	location.replace('about:blank');
};

const openExternal = (href: string) =>
	window.open(href, '_blank', 'noopener,noreferrer');

function Icon({ src, size }: { src: string; size: number }) {
	return <Image src={src} alt="" width={size} height={size} />;
}

/** Section title with the grey pill button on the right, e.g. "All apps ›". */
function SectionHeader({
	title,
	action,
	onAction,
	back,
}: {
	title: string;
	action: string;
	onAction: () => void;
	back?: boolean;
}) {
	return (
		<div className={styles.sectionHeader}>
			<h2>{title}</h2>
			<button type="button" className={styles.pill} onClick={onAction}>
				{back && <IoIosArrowBack />}
				{action}
				{!back && <IoIosArrowForward />}
			</button>
		</div>
	);
}

function WindowsMenu({ winMenu, handleWinMenu }: Props) {
	const node = useRef<HTMLDivElement>(null);
	const input = useRef<HTMLInputElement>(null);
	const visitor = useVisitor();
	const user = visitor && visitor !== 'guest' ? visitor : null;
	const runAction = useRunAction();
	const powerMenu = useContextMenu();
	const openRoute = useOpenRoute();

	const [query, setQuery] = useState('');
	const [view, setView] = useState<View>('home');
	const [selected, setSelected] = useState(0);

	// Like Windows, every opening starts fresh on the home view. Reset during
	// render (not on close) so the closing animation keeps its content.
	const [wasOpen, setWasOpen] = useState(winMenu);
	if (winMenu !== wasOpen) {
		setWasOpen(winMenu);
		if (winMenu) {
			setQuery('');
			setView('home');
			setSelected(0);
		}
	}

	const results = useMemo(() => searchStart(query), [query]);
	const searching = query.trim() !== '';
	// The "Search the web" row sits after the last result.
	const webIndex = results.flat.length;
	const current = results.flat[selected] ?? null;

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			const target = event.target as Element;
			if (null === node.current) return;
			if (
				node.current.contains(target) ||
				target.classList.contains('windowsIcon')
			)
				return;
			if (winMenu) {
				handleWinMenu();
			}
		};

		if (winMenu) {
			document.addEventListener('mousedown', handleClickOutside);
		} else {
			document.removeEventListener('mousedown', handleClickOutside);
		}

		return () => {
			document.removeEventListener('mousedown', handleClickOutside);
		};
	}, [handleWinMenu, winMenu]);

	// Windows focuses search as soon as Start opens, so typing just searches.
	useEffect(() => {
		if (!winMenu) return;
		const frame = requestAnimationFrame(() => input.current?.focus());
		return () => cancelAnimationFrame(frame);
	}, [winMenu]);

	const open = (item: StartItem) => {
		runAction(item.action);
		handleWinMenu();
	};

	const searchWeb = () => {
		openExternal(webSearchUrl(query));
		handleWinMenu();
	};

	const onKeyDown = (e: KeyboardEvent) => {
		if (e.key === 'Escape') {
			e.preventDefault();
			if (searching) setQuery('');
			else if (view !== 'home') setView('home');
			else {
				// Hand keyboard focus back to the Start button that opened the menu.
				document
					.querySelector<HTMLElement>('button.windowsIcon')
					?.focus();
				return handleWinMenu();
			}
			input.current?.focus();
			return;
		}
		// Typing anywhere in the menu goes to the search box, as in Windows.
		if (
			e.key.length === 1 &&
			!e.ctrlKey &&
			!e.metaKey &&
			!e.altKey &&
			e.target !== input.current
		) {
			input.current?.focus();
			return;
		}
		if (!searching) return;
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			const step = e.key === 'ArrowDown' ? 1 : -1;
			setSelected((s) => Math.min(Math.max(s + step, 0), webIndex));
		} else if (e.key === 'Enter' && e.target === input.current) {
			e.preventDefault();
			if (current) open(current);
			else searchWeb();
		}
	};

	const resultRow = (item: StartItem, index: number, big = false) => (
		<button
			key={item.id}
			type="button"
			className={`${styles.result} ${big ? styles.resultBig : ''} ${index === selected ? styles.selected : ''}`}
			onClick={() => open(item)}
			onMouseEnter={() => setSelected(index)}
			aria-selected={index === selected}
			role="option"
		>
			<Icon src={item.icon} size={big ? 40 : 24} />
			<span className={styles.resultText}>
				<span className={styles.name}>{item.name}</span>
				<span className={styles.subtitle}>
					{big ? item.category.replace(/s$/, '') : item.subtitle}
				</span>
			</span>
		</button>
	);

	const searchView = () => {
		let index = 1;
		return (
			<div className={styles.search}>
				<div
					className={styles.resultList}
					role="listbox"
					aria-label="Search results"
				>
					{results.best ? (
						<>
							<h3>Best match</h3>
							{resultRow(results.best, 0, true)}
							{results.groups.map((group) => (
								<div key={group.category}>
									<h3>{group.category}</h3>
									{group.items.map((item) =>
										resultRow(item, index++),
									)}
								</div>
							))}
						</>
					) : (
						<p className={styles.noResults}>
							No results for &ldquo;{query.trim()}&rdquo;
						</p>
					)}
					<h3>Search the web</h3>
					<button
						type="button"
						className={`${styles.result} ${selected === webIndex ? styles.selected : ''}`}
						onClick={searchWeb}
						onMouseEnter={() => setSelected(webIndex)}
						aria-selected={selected === webIndex}
						role="option"
					>
						<VscSearch className={styles.webIcon} />
						<span className={styles.resultText}>
							<span className={styles.name}>{query.trim()}</span>
							<span className={styles.subtitle}>
								See web results
							</span>
						</span>
					</button>
				</div>
				{current ? (
					<Details item={current}>
						<button type="button" onClick={() => open(current)}>
							<IoIosArrowForward /> Open
						</button>
						{current.links?.map((link) => (
							<button
								type="button"
								key={link.href}
								onClick={() => {
									openExternal(link.href);
									handleWinMenu();
								}}
							>
								<VscLinkExternal /> {link.label}
							</button>
						))}
						{current.location && (
							<button
								type="button"
								onClick={() => {
									openRoute(current.location!);
									handleWinMenu();
								}}
							>
								<VscFolderOpened /> Open file location
							</button>
						)}
					</Details>
				) : (
					<div className={styles.details}>
						<VscSearch className={styles.detailsWebIcon} />
						<p className={styles.detailsName}>{query.trim()}</p>
						<p className={styles.subtitle}>Search the web</p>
						<div className={styles.actions}>
							<button type="button" onClick={searchWeb}>
								<VscLinkExternal /> Open results in browser
							</button>
						</div>
					</div>
				)}
			</div>
		);
	};

	const recommendedRow = (item: StartItem) => (
		<button
			key={item.id}
			type="button"
			className={styles.recommendedItem}
			onClick={() => open(item)}
		>
			<Icon src={item.icon} size={30} />
			<span className={styles.resultText}>
				<span className={styles.name}>{item.name}</span>
				<span className={styles.subtitle}>{item.subtitle}</span>
			</span>
		</button>
	);

	const homeView = () => (
		<>
			<section>
				<SectionHeader
					title="Pinned"
					action="All apps"
					onAction={() => setView('allApps')}
				/>
				<div className={styles.pinned}>
					{PINNED.map((item) => (
						<button
							key={item.id}
							type="button"
							className={styles.tile}
							onClick={() => open(item)}
							title={item.name}
						>
							<Icon src={item.icon} size={30} />
							<span>{item.name}</span>
						</button>
					))}
				</div>
			</section>
			<section>
				<SectionHeader
					title="Recommended"
					action="More"
					onAction={() => setView('recommended')}
				/>
				<div className={styles.recommended}>
					{RECOMMENDED.slice(0, 6).map(recommendedRow)}
				</div>
			</section>
		</>
	);

	const allAppsView = () => {
		let letter = '';
		return (
			<section className={styles.fill}>
				<SectionHeader
					title="All apps"
					action="Back"
					back
					onAction={() => setView('home')}
				/>
				<div className={styles.scroll}>
					{APPS_A_TO_Z.map((item) => {
						const first = item.name[0].toUpperCase();
						const header = first !== letter;
						letter = first;
						return (
							<div key={item.id}>
								{header && (
									<h3 className={styles.letter}>{first}</h3>
								)}
								<button
									type="button"
									className={styles.result}
									onClick={() => open(item)}
								>
									<Icon src={item.icon} size={24} />
									<span className={styles.name}>
										{item.name}
									</span>
								</button>
							</div>
						);
					})}
				</div>
			</section>
		);
	};

	const recommendedView = () => (
		<section className={styles.fill}>
			<SectionHeader
				title="Recommended"
				action="Back"
				back
				onAction={() => setView('home')}
			/>
			<div className={`${styles.recommended} ${styles.scroll}`}>
				{RECOMMENDED.map(recommendedRow)}
			</div>
		</section>
	);

	let body: ReactNode;
	if (searching) body = searchView();
	else if (view === 'allApps') body = allAppsView();
	else if (view === 'recommended') body = recommendedView();
	else body = homeView();

	return (
		<motion.div
			initial="close"
			animate={winMenu ? 'open' : 'close'}
			variants={slideVerticalAnimation}
			className={styles.overflow}
		>
			<div
				className={styles.winMenu}
				ref={node}
				onKeyDown={onKeyDown}
				role="dialog"
				aria-label="Start"
			>
				<div className={styles.winMenuContainer}>
					<div className={styles.winMenuSearch}>
						<div className={styles.inputWithIcon}>
							<VscSearch />
							<input
								ref={input}
								type="text"
								placeholder="Search for apps, settings, and documents"
								aria-label="Search"
								value={query}
								onChange={(e) => {
									setQuery(e.target.value);
									setSelected(0);
								}}
							/>
						</div>
					</div>
					<div className={styles.body}>{body}</div>
				</div>
				<div className={styles.winMenuFooter}>
					<div>
						<Image
							src={user?.avatar ?? '/images/windowsUser.webp'}
							alt=""
							width={30}
							height={30}
							unoptimized={!!user}
						></Image>
						<p>{user?.name ?? 'Guest'}</p>
					</div>
					<button
						type="button"
						className={styles.power}
						title="Power"
						aria-label="Power"
						aria-haspopup="menu"
						onClick={(e) => {
							const r = e.currentTarget.getBoundingClientRect();
							powerMenu.open({
								x: r.left + r.width / 2,
								y: r.top,
								placement: 'above',
								owner: e.currentTarget,
								items: [
									{
										label: 'Lock',
										icon: <LuLock />,
										onSelect: lock,
									},
									{
										label: 'Sign out',
										icon: <LuLogOut />,
										onSelect: lock,
									},
									'separator',
									{
										label: 'Shut down',
										icon: <LuPower />,
										onSelect: shutDown,
									},
									{
										label: 'Restart',
										icon: <LuRotateCw />,
										onSelect: () => location.reload(),
									},
								],
							});
						}}
					>
						<AiOutlinePoweroff />
					</button>
				</div>
				<div className={styles.winMenuBg} />
			</div>
			{/* Portalled to body; outside Start so its clicks don't bubble here. */}
			{powerMenu.element}
		</motion.div>
	);
}

/** Right-hand pane of search: the selected result and what it can do. */
function Details({ item, children }: { item: StartItem; children: ReactNode }) {
	return (
		<div className={styles.details}>
			<Icon src={item.icon} size={64} />
			<p className={styles.detailsName}>{item.name}</p>
			<p className={styles.subtitle}>{item.subtitle}</p>
			{item.description && (
				<p className={styles.description}>{item.description}</p>
			)}
			<div className={styles.actions}>{children}</div>
		</div>
	);
}

export default WindowsMenu;

'use client';

import Image from 'next/image';
import { type MouseEvent as ReactMouseEvent, useEffect, useState } from 'react';
import { AiOutlineWifi } from 'react-icons/ai';
import { FiVolume2 } from 'react-icons/fi';
import {
	LuFolder,
	LuLogOut,
	LuMinus,
	LuMonitor,
	LuPaintbrush,
	LuSquareTerminal,
	LuX,
} from 'react-icons/lu';
import {
	useOpenRoute,
	useWindowActions,
} from '../../../hooks/useWindowManager';
import { DISCORD_ID, GITHUB_USER } from '../../../lib/metadata';
import { WINDOWS, type WindowId } from '../../../lib/windows';
import { lock, useVisitor } from '../../../store/visitor';
import { openPersonalize } from '../../../store/wallpaper';
import { useWindowStore } from '../../../store/windows';
import {
	type MenuItem,
	menuPoint,
	useContextMenu,
} from '../ContextMenu/ContextMenu';
import { mediaIcon } from '../../windows/MediaPlayer/MediaPlayer';
import styles from './Footer.module.css';
import TaskbarItem from './TaskbarItem';
import WindowsMenu from './WindowsMenu';

// Apps with a window open it; the rest open a route or an external link.
type PinnedApp = { name: string; icon: string } & (
	{ windowId: WindowId } | { href: string }
);

const PINNED: PinnedApp[] = [
	{
		name: WINDOWS.fileExplorer.name,
		icon: WINDOWS.fileExplorer.icon,
		windowId: 'fileExplorer',
	},
	{
		name: 'Chrome - my GitHub',
		icon: '/icons/chrome/chrome.png',
		href: `https://github.com/${GITHUB_USER}`,
	},
	{
		name: 'Spotify - podcasts I listen to',
		icon: '/icons/spotify/spotify.png',
		href: '/explorer/podcasts',
	},
	{ name: WINDOWS.mail.name, icon: WINDOWS.mail.icon, windowId: 'mail' },
	{
		name: 'Discord - message me',
		icon: '/icons/discord/discord.png',
		href: `https://discord.com/users/${DISCORD_ID}`,
	},
	{
		name: WINDOWS.vscode.name,
		icon: WINDOWS.vscode.icon,
		windowId: 'vscode',
	},
	{
		name: WINDOWS.terminal.name,
		icon: WINDOWS.terminal.icon,
		windowId: 'terminal',
	},
];

function Footer() {
	const [winMenu, setWinMenu] = useState(false);
	const {
		activate,
		taskbarClick,
		launch,
		minimizeWindow,
		closeWindow,
		showDesktop,
	} = useWindowActions();
	const openRoute = useOpenRoute();
	const menu = useContextMenu();

	// Running apps that aren't pinned get a button after the pinned ones,
	// in the order they were opened.
	const taskbarOrder = useWindowStore((s) => s.taskbarOrder);
	const mediaKind = useWindowStore((s) => s.media?.kind);
	const unpinned = taskbarOrder.filter((id) => !WINDOWS[id].pinned);

	const launchPinned = (app: PinnedApp) => {
		if ('windowId' in app) taskbarClick(app.windowId);
		else if (app.href.startsWith('/')) openRoute(app.href);
		else window.open(app.href, '_blank', 'noopener,noreferrer');
	};

	const handleWinMenu = () => {
		setWinMenu(!winMenu);
	};

	// Windows itself keeps Alt+Tab, and the Win key also opens the real Start,
	// so windows get Alt shortcuts instead. Esc is handled inside Start.
	const locked = useVisitor() === null;
	useEffect(() => {
		if (locked) return;
		let metaAlone = false;
		const onKeyDown = (e: KeyboardEvent) => {
			metaAlone = e.key === 'Meta';
			if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
			const { windows, focused } = useWindowStore.getState();
			if (e.code === 'Backquote') {
				// Back-most window to the front, so repeats cycle through all.
				const open = taskbarOrder.filter((id) => windows[id].open);
				if (!open.length) return;
				activate(
					open.reduce((a, b) =>
						windows[a].z <= windows[b].z ? a : b,
					),
				);
			} else if (e.code === 'KeyW' && focused) closeWindow(focused);
			else if (e.code === 'KeyM' && focused) minimizeWindow(focused);
			else if (e.code === 'KeyD') showDesktop();
			else return;
			e.preventDefault();
		};
		const onKeyUp = (e: KeyboardEvent) => {
			if (e.key === 'Meta' && metaAlone) setWinMenu((v) => !v);
			metaAlone = false;
		};
		document.addEventListener('keydown', onKeyDown);
		document.addEventListener('keyup', onKeyUp);
		return () => {
			document.removeEventListener('keydown', onKeyDown);
			document.removeEventListener('keyup', onKeyUp);
		};
	}, [
		locked,
		taskbarOrder,
		activate,
		closeWindow,
		minimizeWindow,
		showDesktop,
	]);

	// Taskbar menus open upward from the button, like Windows 11 jump lists.
	const above = (el: Element) => {
		const r = el.getBoundingClientRect();
		return {
			x: r.left + r.width / 2,
			y: r.top,
			placement: 'above' as const,
		};
	};

	/** Jump list: the app itself, then Minimize/Close while it's open. */
	const openAppMenu = (
		e: ReactMouseEvent,
		name: string,
		icon: string,
		onOpen: () => void,
		windowId?: WindowId,
	) => {
		if (e.shiftKey) return;
		e.preventDefault();
		e.stopPropagation();
		const win = windowId && useWindowStore.getState().windows[windowId];
		const items: MenuItem[] = [
			{
				label: name,
				icon: <Image src={icon} alt="" width={16} height={16} />,
				onSelect: onOpen,
				bold: true,
			},
		];
		if (windowId && win && win.open) {
			items.push('separator');
			if (!win.minimized) {
				items.push({
					label: 'Minimize window',
					icon: <LuMinus />,
					onSelect: () => minimizeWindow(windowId),
				});
			}
			items.push({
				label: 'Close window',
				icon: <LuX />,
				onSelect: () => closeWindow(windowId),
			});
		}
		menu.open({ ...above(e.currentTarget), items });
	};

	// Windows' Win+X menu on the Start button.
	const openStartMenu = (e: ReactMouseEvent) => {
		if (e.shiftKey) return;
		e.preventDefault();
		e.stopPropagation();
		setWinMenu(false);
		menu.open({
			...above(e.currentTarget),
			items: [
				{
					label: 'File Explorer',
					icon: <LuFolder />,
					onSelect: () => launch('fileExplorer'),
				},
				{
					label: 'Terminal',
					icon: <LuSquareTerminal />,
					onSelect: () => launch('terminal'),
				},
				{
					label: 'Personalize',
					icon: <LuPaintbrush />,
					onSelect: openPersonalize,
				},
				'separator',
				{
					label: 'Desktop',
					icon: <LuMonitor />,
					onSelect: showDesktop,
				},
				'separator',
				{ label: 'Sign out', icon: <LuLogOut />, onSelect: lock },
			],
		});
	};

	// Empty taskbar space and the clock.
	const openTaskbarMenu = (e: ReactMouseEvent) => {
		if (e.shiftKey) return;
		e.preventDefault();
		const top = e.currentTarget.getBoundingClientRect().top;
		menu.open({
			x: menuPoint(e, e.currentTarget).x,
			y: top,
			placement: 'above',
			items: [
				{
					label: 'Show desktop',
					icon: <LuMonitor />,
					onSelect: showDesktop,
				},
				{
					label: 'Personalize',
					icon: <LuPaintbrush />,
					onSelect: openPersonalize,
				},
			],
		});
	};

	const [hourStr, setHourStr] = useState('00:00 PM');
	const [dateStr, setDateStr] = useState('1/1/1970');

	useEffect(() => {
		const interval = setInterval(() => {
			setHourStr(
				new Date().toLocaleTimeString(navigator.language, {
					hour: '2-digit',
					minute: '2-digit',
				}),
			);
			setDateStr(new Date().toLocaleDateString(navigator.language));
		}, 1000);
		return () => {
			clearInterval(interval);
		};
	}, []);

	return (
		<>
			<div className={styles.container} onContextMenu={openTaskbarMenu}>
				<section className={styles.iconContainer}>
					<button
						type="button"
						className={`${styles.icon} windowsIcon`}
						onClick={() => handleWinMenu()}
						onContextMenu={openStartMenu}
						aria-label="Start"
						aria-expanded={winMenu}
					>
						<Image
							src={'/icons/windows/windows.png'}
							width={25}
							height={25}
							alt=""
							className="windowsIcon"
						/>
					</button>
					{PINNED.map((app) => (
						<TaskbarItem
							key={app.name}
							name={app.name}
							icon={app.icon}
							windowId={
								'windowId' in app ? app.windowId : undefined
							}
							onClick={() => launchPinned(app)}
							onContextMenu={(e) =>
								'windowId' in app
									? openAppMenu(
											e,
											WINDOWS[app.windowId].name,
											app.icon,
											() => launch(app.windowId),
											app.windowId,
										)
									: openAppMenu(e, app.name, app.icon, () =>
											launchPinned(app),
										)
							}
						/>
					))}
					{unpinned.map((id) => (
						<TaskbarItem
							key={id}
							name={WINDOWS[id].name}
							icon={
								id === 'mediaPlayer' && mediaKind
									? mediaIcon(mediaKind)
									: WINDOWS[id].icon
							}
							windowId={id}
							onClick={() => taskbarClick(id)}
							onContextMenu={(e) =>
								openAppMenu(
									e,
									WINDOWS[id].name,
									WINDOWS[id].icon,
									() => launch(id),
									id,
								)
							}
						/>
					))}
				</section>
				<section className={styles.toolbarContainer}>
					<div className={styles.language}>
						<p>ENG</p>
					</div>
					<div className={styles.icon}>
						<AiOutlineWifi />
						<FiVolume2 />
					</div>
					<div className={styles.dateIcons}>
						<p>{hourStr}</p>
						<p>{dateStr}</p>
					</div>
				</section>
			</div>
			<WindowsMenu winMenu={winMenu} handleWinMenu={handleWinMenu} />
			{/* Outside the taskbar: React events bubble out of the portal. */}
			{menu.element}
		</>
	);
}

export default Footer;

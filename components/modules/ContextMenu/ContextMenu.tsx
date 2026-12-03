'use client';

import { motion } from 'motion/react';
import { usePathname } from 'next/navigation';
import {
	type KeyboardEvent,
	type ReactNode,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from 'react';
import { createPortal } from 'react-dom';
import { TASKBAR_HEIGHT } from '../../../lib/windows';
import styles from './ContextMenu.module.css';

export type MenuItem =
	| {
			label: string;
			icon?: ReactNode;
			onSelect: () => void;
			disabled?: boolean;
			/** The jump-list header (the app itself) is bold, as in Windows. */
			bold?: boolean;
	  }
	| 'separator';

export type MenuRequest = {
	x: number;
	y: number;
	items: MenuItem[];
	/**
	 * 'pointer' opens at (x, y) and flips at the edges, never covering the
	 * taskbar. 'above' centres on x and ends just above y, for taskbar
	 * jump lists.
	 */
	placement?: 'pointer' | 'above';
};

const EDGE = 8;

/**
 * Where a contextmenu event should open a menu. Ones fired from the keyboard
 * (Menu key, Shift+F10) carry no pointer position, so they open on `fallback`.
 */
export const menuPoint = (
	e: { clientX: number; clientY: number },
	fallback?: Element | null,
) => {
	if (e.clientX || e.clientY) return { x: e.clientX, y: e.clientY };
	const r = fallback?.getBoundingClientRect();
	return r
		? { x: r.left + r.width / 2, y: r.top + r.height / 2 }
		: { x: 16, y: 16 };
};

/**
 * A Windows 11 context menu. Portalled to <body>: windows are transformed,
 * and inside a transformed ancestor position: fixed would be relative to the
 * window instead of the screen.
 */
function ContextMenu({
	x,
	y,
	items,
	placement = 'pointer',
	onClose,
}: MenuRequest & { onClose: () => void }) {
	const ref = useRef<HTMLDivElement>(null);
	const returnFocus = useRef<HTMLElement | null>(null);
	const pathname = usePathname();
	const openedOn = useRef(pathname);

	const enabledItems = () => [
		...(ref.current?.querySelectorAll<HTMLButtonElement>(
			'[role="menuitem"]:not([aria-disabled="true"])',
		) ?? []),
	];

	// Place the menu once its size is known, then focus the first item.
	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return;
		returnFocus.current = document.activeElement as HTMLElement | null;
		// Layout size, not getBoundingClientRect: the scale-in animation
		// would make the menu measure a little small.
		const width = el.offsetWidth;
		const height = el.offsetHeight;
		const right = window.innerWidth - EDGE;
		// Pointer menus stay clear of the taskbar; jump lists sit above it.
		const bottom =
			placement === 'above'
				? window.innerHeight - EDGE
				: window.innerHeight - TASKBAR_HEIGHT - EDGE;
		let left =
			placement === 'above'
				? x - width / 2
				: x + width > right
					? x - width
					: x;
		let top =
			placement === 'above'
				? y - height - EDGE
				: y + height > bottom
					? y - height
					: y;
		left = Math.max(EDGE, Math.min(left, right - width));
		top = Math.max(EDGE, Math.min(top, bottom - height));
		el.style.left = `${left}px`;
		el.style.top = `${top}px`;
		el.style.visibility = 'visible';
		enabledItems()[0]?.focus({ preventScroll: true });
	}, [x, y, placement]);

	const close = useCallback(
		(restoreFocus: boolean) => {
			if (restoreFocus)
				returnFocus.current?.focus({ preventScroll: true });
			onClose();
		},
		[onClose],
	);

	// Anything that moves attention elsewhere closes the menu, like Windows.
	useEffect(() => {
		const onPointerDown = (e: PointerEvent) => {
			if (!ref.current?.contains(e.target as Node)) onClose();
		};
		document.addEventListener('pointerdown', onPointerDown, true);
		document.addEventListener('wheel', onClose, {
			capture: true,
			passive: true,
		});
		window.addEventListener('blur', onClose);
		window.addEventListener('resize', onClose);
		return () => {
			document.removeEventListener('pointerdown', onPointerDown, true);
			document.removeEventListener('wheel', onClose, { capture: true });
			window.removeEventListener('blur', onClose);
			window.removeEventListener('resize', onClose);
		};
	}, [onClose]);

	useEffect(() => {
		if (pathname !== openedOn.current) onClose();
	}, [pathname, onClose]);

	const onKeyDown = (e: KeyboardEvent) => {
		const list = enabledItems();
		const i = list.indexOf(document.activeElement as HTMLButtonElement);
		const focus = (index: number) =>
			list[(index + list.length) % list.length]?.focus();
		if (e.key === 'ArrowDown') focus(i + 1);
		else if (e.key === 'ArrowUp') focus(i < 0 ? -1 : i - 1);
		else if (e.key === 'Home') focus(0);
		else if (e.key === 'End') focus(-1);
		else if (e.key === 'Escape' || e.key === 'Tab') close(true);
		else return;
		e.preventDefault();
		e.stopPropagation();
	};

	return createPortal(
		<motion.div
			ref={ref}
			role="menu"
			className={styles.menu}
			style={{ visibility: 'hidden' }}
			onKeyDown={onKeyDown}
			onContextMenu={(e) => e.preventDefault()}
			initial={{ opacity: 0, scale: 0.97 }}
			animate={{ opacity: 1, scale: 1 }}
			transition={{ duration: 0.12, ease: 'easeOut' }}
		>
			{items.map((item, i) =>
				item === 'separator' ? (
					<div
						key={i}
						className={styles.separator}
						role="separator"
					/>
				) : (
					<button
						key={i}
						type="button"
						role="menuitem"
						tabIndex={-1}
						className={`${styles.item} ${item.bold ? styles.bold : ''}`}
						aria-disabled={item.disabled || undefined}
						onClick={() => {
							if (item.disabled) return;
							close(true);
							item.onSelect();
						}}
					>
						<span className={styles.icon} aria-hidden>
							{item.icon}
						</span>
						{item.label}
					</button>
				),
			)}
		</motion.div>,
		document.body,
	);
}

/**
 * One context menu per owner: `open(request)` shows it (replacing any open
 * one), and `element` must be rendered somewhere outside the owner's own
 * mouse handlers, since React events bubble out of portals.
 */
export function useContextMenu() {
	const [menu, setMenu] = useState<(MenuRequest & { key: number }) | null>(
		null,
	);
	const counter = useRef(0);
	const close = useCallback(() => setMenu(null), []);
	const open = useCallback(
		(request: MenuRequest) =>
			setMenu({ ...request, key: ++counter.current }),
		[],
	);
	const element = menu ? (
		<ContextMenu
			key={menu.key}
			x={menu.x}
			y={menu.y}
			items={menu.items}
			placement={menu.placement}
			onClose={close}
		/>
	) : null;
	return { open, close, element };
}

export default ContextMenu;

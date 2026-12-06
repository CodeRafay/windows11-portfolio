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
import { LuCheck } from 'react-icons/lu';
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
			/** Keyboard shortcut shown on the right, e.g. "Ctrl+S". */
			shortcut?: string;
			/** Shows a check mark, for toggles and the current choice. */
			checked?: boolean;
	  }
	| 'separator';

export type MenuRequest = {
	x: number;
	y: number;
	items: MenuItem[];
	/**
	 * 'pointer' opens at (x, y) and flips at the edges, never covering the
	 * taskbar. 'above' centres on x and ends just above y, for taskbar
	 * jump lists. 'below' hangs from (x, y), for menu bars and command bars.
	 */
	placement?: 'pointer' | 'above' | 'below';
	/**
	 * The button that opened the menu. Pressing it again is left to its own
	 * click handler (to toggle the menu) instead of counting as outside.
	 */
	owner?: Element | null;
	/** Menu bars: Left/Right move to the neighbouring menu. */
	onArrow?: (direction: -1 | 1) => void;
	/** Lets a menu bar tell which of its menus is open. */
	id?: string;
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
	owner,
	onArrow,
	onClose,
}: MenuRequest & { onClose: () => void }) {
	const ref = useRef<HTMLDivElement>(null);
	const returnFocus = useRef<HTMLElement | null>(null);
	const pathname = usePathname();
	const openedOn = useRef(pathname);

	const enabledItems = () => [
		...(ref.current?.querySelectorAll<HTMLButtonElement>(
			'[role^="menuitem"]:not([aria-disabled="true"])',
		) ?? []),
	];

	// Place the menu once its size is known, then focus the first item.
	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return;
		// Only the first run: a re-run (Strict Mode, or a moved menu) would see
		// focus already on the menu's own first item.
		returnFocus.current ??= document.activeElement as HTMLElement | null;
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
					? placement === 'below'
						? right - width
						: x - width
					: x;
		let top =
			placement === 'above'
				? y - height - EDGE
				: y + height > bottom
					? placement === 'below'
						? bottom - height
						: y - height
					: y;
		left = Math.max(EDGE, Math.min(left, right - width));
		top = Math.max(EDGE, Math.min(top, bottom - height));
		el.style.left = `${left}px`;
		el.style.top = `${top}px`;
		el.style.visibility = 'visible';
		enabledItems()[0]?.focus({ preventScroll: true });
	}, [x, y, placement]);

	// Choices that have their own icon (View › Large icons) show the current
	// one with a dot in a column before the icons, like Windows 11.
	const radio = items.some(
		(item) =>
			item !== 'separator' && item.icon && item.checked !== undefined,
	);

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
			const target = e.target as Node;
			if (ref.current?.contains(target) || owner?.contains(target))
				return;
			onClose();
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
	}, [onClose, owner]);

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
		else if (onArrow && (e.key === 'ArrowLeft' || e.key === 'ArrowRight'))
			onArrow(e.key === 'ArrowLeft' ? -1 : 1);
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
						role={
							item.checked === undefined
								? 'menuitem'
								: 'menuitemcheckbox'
						}
						tabIndex={-1}
						className={`${styles.item} ${item.bold ? styles.bold : ''}`}
						aria-disabled={item.disabled || undefined}
						aria-checked={item.checked}
						onClick={() => {
							if (item.disabled) return;
							close(true);
							item.onSelect();
						}}
					>
						{radio && (
							<span className={styles.radio} aria-hidden>
								{item.icon && item.checked && (
									<span className={styles.dot} />
								)}
							</span>
						)}
						<span className={styles.icon} aria-hidden>
							{item.icon ?? (item.checked ? <LuCheck /> : null)}
						</span>
						<span className={styles.label}>{item.label}</span>
						{item.shortcut && (
							<span className={styles.shortcut}>
								{item.shortcut}
							</span>
						)}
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
			owner={menu.owner}
			onArrow={menu.onArrow}
			onClose={close}
		/>
	) : null;
	/** Which menu is open (its `id`), for menu bars. */
	const openId = menu?.id ?? null;
	return { open, close, element, openId };
}

export default ContextMenu;

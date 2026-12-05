'use client';

import { type ReactNode, useRef } from 'react';
import { LuChevronDown } from 'react-icons/lu';
import {
	type MenuItem,
	useContextMenu,
} from '../../modules/ContextMenu/ContextMenu';
import styles from './CommandMenu.module.css';

type Props = {
	icon: ReactNode;
	/** Visible label; icon-only buttons (like "•••") pass ariaLabel instead. */
	label?: string;
	ariaLabel?: string;
	items: MenuItem[];
	disabled?: boolean;
};

/**
 * A command bar button that drops down the shared menu, like the Windows 11
 * File Explorer's New, Sort, View and "•••".
 */
function CommandMenu({ icon, label, ariaLabel, items, disabled }: Props) {
	const menu = useContextMenu();
	const button = useRef<HTMLButtonElement>(null);
	const open = menu.element !== null;

	const toggle = () => {
		if (open) return menu.close();
		const r = button.current!.getBoundingClientRect();
		menu.open({
			x: r.left,
			y: r.bottom + 4,
			items,
			placement: 'below',
			owner: button.current,
		});
	};

	return (
		<>
			<button
				ref={button}
				type="button"
				className={`${styles.trigger} ${open ? styles.active : ''}`}
				onClick={toggle}
				disabled={disabled}
				aria-label={ariaLabel}
				aria-haspopup="menu"
				aria-expanded={open}
			>
				{icon}
				{label && (
					<>
						<span>{label}</span>
						<LuChevronDown className={styles.chevron} />
					</>
				)}
			</button>
			{menu.element}
		</>
	);
}

export default CommandMenu;

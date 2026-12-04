'use client';

import { motion } from 'motion/react';
import { type KeyboardEvent, useEffect, useRef } from 'react';
import { LuChevronRight, LuX } from 'react-icons/lu';
import {
	WALLPAPERS,
	wallpaperThumb,
	wallpaperUrl,
} from '../../../lib/wallpapers';
import {
	closePersonalize,
	setWallpaper,
	usePersonalizeOpen,
	useWallpaper,
} from '../../../store/wallpaper';
import styles from './Personalize.module.css';

/**
 * Settings › Personalization › Background, as a panel over the desktop.
 * Opened from the desktop menu, the taskbar, Start search or `personalize`.
 */
function Panel() {
	const current = useWallpaper();
	const panel = useRef<HTMLDivElement>(null);

	// Focus the current wallpaper on open and hand focus back on close.
	useEffect(() => {
		const previous = document.activeElement as HTMLElement | null;
		panel.current
			?.querySelector<HTMLElement>('[aria-pressed="true"]')
			?.focus({ preventScroll: true });
		return () => previous?.focus({ preventScroll: true });
	}, []);

	// Esc closes; Tab stays inside the panel while it's open.
	const onKeyDown = (e: KeyboardEvent) => {
		if (e.key === 'Escape') {
			e.stopPropagation();
			closePersonalize();
			return;
		}
		if (e.key !== 'Tab') return;
		const focusable = [
			...(panel.current?.querySelectorAll<HTMLElement>('button') ?? []),
		];
		const first = focusable[0];
		const last = focusable.at(-1);
		if (e.shiftKey && document.activeElement === first) {
			e.preventDefault();
			last?.focus();
		} else if (!e.shiftKey && document.activeElement === last) {
			e.preventDefault();
			first?.focus();
		}
	};

	const name = WALLPAPERS.find((w) => w.id === current)?.name;

	return (
		<motion.div
			className={styles.backdrop}
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			onMouseDown={(e) => {
				if (e.target === e.currentTarget) closePersonalize();
			}}
		>
			<motion.div
				ref={panel}
				className={styles.panel}
				role="dialog"
				aria-modal="true"
				aria-label="Personalization"
				onKeyDown={onKeyDown}
				initial={{ opacity: 0, y: 12 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.16, ease: 'easeOut' }}
			>
				<header className={styles.header}>
					<h2>
						Personalization <LuChevronRight /> Background
					</h2>
					<button
						type="button"
						className={styles.close}
						onClick={closePersonalize}
						aria-label="Close"
					>
						<LuX />
					</button>
				</header>

				<div
					className={styles.preview}
					style={{ backgroundImage: `url(${wallpaperUrl(current)})` }}
					role="img"
					aria-label={`Current wallpaper: ${name}`}
				/>

				<p className={styles.label}>Choose your background</p>
				<div className={styles.grid}>
					{WALLPAPERS.map((w) => (
						<button
							key={w.id}
							type="button"
							className={styles.tile}
							aria-pressed={w.id === current}
							onClick={() => setWallpaper(w.id)}
						>
							{/* eslint-disable-next-line @next/next/no-img-element -- thumbnails are pre-sized 480px WebP files */}
							<img
								src={wallpaperThumb(w.id)}
								alt=""
								loading="lazy"
							/>
							<span>{w.name}</span>
						</button>
					))}
				</div>
			</motion.div>
		</motion.div>
	);
}

function Personalize() {
	const open = usePersonalizeOpen();
	return open ? <Panel /> : null;
}

export default Personalize;

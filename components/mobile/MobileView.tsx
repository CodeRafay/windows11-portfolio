'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { VscArrowLeft } from 'react-icons/vsc';
import { MOBILE_PATHS } from '../../lib/mobile';
import styles from './Mobile.module.css';

type Props = { path: string; title?: string; children: ReactNode };

/**
 * The phone version of a route, server-rendered so crawlers get real text.
 * CSS shows it only on narrow screens; on desktops the windows take over.
 * Parallel-route slots keep old pages mounted, so it also hides itself
 * unless its route is the current one.
 */
function MobileView({ path, title, children }: Props) {
	if (usePathname() !== path) return null;
	return (
		<main className={styles.page}>
			{title && (
				<>
					<Link href="/" className={styles.back}>
						<VscArrowLeft /> Home
					</Link>
					<h1 className={styles.title}>{title}</h1>
				</>
			)}
			{children}
		</main>
	);
}

/** Phone page for desktop-only apps like Terminal or Recycle Bin. */
export function MobileFallback() {
	const pathname = usePathname();
	if (MOBILE_PATHS.includes(pathname)) return null;
	return (
		<main className={styles.page}>
			<Link href="/" className={styles.back}>
				<VscArrowLeft /> Home
			</Link>
			<h1 className={styles.title}>Best on a bigger screen</h1>
			<p className={styles.text}>
				This part of the site is a Windows app that needs a desktop.
				Open it on a computer, or head back home for the phone version.
			</p>
		</main>
	);
}

export default MobileView;

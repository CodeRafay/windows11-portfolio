import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import MobileView from '../components/mobile/MobileView';
import styles from '../components/mobile/Mobile.module.css';
import { DESKTOP_ITEMS } from '../lib/desktop';
import { OWNER, ROLE, SITE_TITLE, siteOpenGraph } from '../lib/metadata';
import { MOBILE_PATHS } from '../lib/mobile';

const description = `Hey, I'm ${OWNER}, making things work. This is my little Windows desktop on the web. Poke around my full stack, AI/ML and computer vision projects, and get to know me a bit.`;

export const metadata: Metadata = {
	title: SITE_TITLE,
	description,
	alternates: { canonical: '/' },
	openGraph: {
		...siteOpenGraph,
		title: SITE_TITLE,
		description,
		url: '/',
	},
};

// Clearer names than the desktop shortcuts when there is no desktop around them.
const PHONE_LABELS: Record<string, string> = {
	'/vscode': 'Projects',
	'/calendar': 'Experience',
	'/explorer/projects': 'GitHub repos',
	'/explorer/podcasts': 'Podcasts',
};

// On desktops this route only carries the metadata for /: the desktop itself
// (icons, taskbar) lives in the root Layout. Phones get this home screen.
export default function Home() {
	const apps = DESKTOP_ITEMS.filter((item) =>
		MOBILE_PATHS.includes(item.href),
	);
	return (
		<MobileView path="/">
			<header className={styles.hero}>
				<span className={styles.logo} aria-hidden>
					R
				</span>
				<h1 className={styles.name}>{OWNER}</h1>
				<p className={styles.role}>{ROLE}</p>
				<p className={styles.text}>{description}</p>
			</header>
			<nav aria-label="Sections" className={styles.apps}>
				{apps.map((app) => (
					<Link key={app.id} href={app.href} className={styles.app}>
						<span>
							<Image
								src={app.icon}
								alt=""
								width={36}
								height={36}
							/>
						</span>
						{PHONE_LABELS[app.href] ?? app.name}
					</Link>
				))}
			</nav>
			<p className={styles.note}>
				Open this site on a computer for the full Windows desktop.
			</p>
		</MobileView>
	);
}

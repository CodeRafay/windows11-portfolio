import { GoogleAnalytics } from '@next/third-parties/google';
import type { Metadata, Viewport } from 'next';
import { Open_Sans } from 'next/font/google';
import Layout from '../components/layouts/Layout/Layout';
import { BOT_UA, REMEMBER_KEY, SESSION_KEY } from '../lib/lock';
import { WALLPAPER_KEY, WALLPAPERS } from '../lib/wallpapers';
import { EVENTS } from '../lib/experience';
import {
	LINKS,
	OWNER,
	ROLE,
	SITE_TITLE,
	SITE_URL,
	SUMMARY,
	siteOpenGraph,
} from '../lib/metadata';
import '../styles/globals.css';

const GA_ID = process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS;

const openSans = Open_Sans({
	subsets: ['latin'],
	weight: ['300', '400', '500', '600'],
	display: 'swap',
	variable: '--font-open-sans',
});

export const metadata: Metadata = {
	metadataBase: new URL(SITE_URL),
	title: SITE_TITLE,
	description: SUMMARY,
	authors: [{ name: OWNER }],
	creator: OWNER,
	publisher: OWNER,
	keywords: [
		OWNER,
		ROLE,
		'full stack developer',
		'AI/ML engineer',
		'computer vision',
		'portfolio',
	],
	robots: { index: true, follow: true },
	other: {
		language: 'english',
		designer: OWNER,
		subject: 'Personal',
	},
	openGraph: { ...siteOpenGraph, url: '/' },
};

const currentJob = EVENTS.find(
	(e) => e.calendar === 'work' && e.end === 'present',
);

// Tells search and answer engines who this site is about (schema.org).
// No location on purpose.
const jsonLd = {
	'@context': 'https://schema.org',
	'@graph': [
		{
			'@type': 'Person',
			'@id': `${SITE_URL}/#person`,
			name: OWNER,
			url: SITE_URL,
			jobTitle: ROLE,
			description: SUMMARY,
			...(currentJob && {
				worksFor: { '@type': 'Organization', name: currentJob.org },
			}),
			alumniOf: {
				'@type': 'CollegeOrUniversity',
				name: 'FAST National University of Computer and Emerging Sciences (FAST NUCES)',
			},
			knowsAbout: [
				'Full stack development',
				'Next.js',
				'React',
				'Node.js',
				'Python',
				'Machine learning',
				'Computer vision',
				'PyTorch',
				'Automation',
			],
			// Profiles only: not mailto: or the CV file.
			sameAs: LINKS.filter(
				(l) =>
					l.href.startsWith('https://') && !l.href.endsWith('.pdf'),
			).map((l) => l.href),
		},
		{
			'@type': 'WebSite',
			'@id': `${SITE_URL}/#website`,
			name: OWNER,
			url: SITE_URL,
			author: { '@id': `${SITE_URL}/#person` },
		},
	],
};

export const viewport: Viewport = {
	// Matches the favicon tile (app/icon.svg).
	themeColor: '#1b1a17',
};

// Runs before first paint, so nothing flashes:
// - marks a tab that is already unlocked, or a bot, so the server-rendered
//   lock screen stays hidden (LockScreen.module.css hides it under
//   html[data-unlocked]; store/visitor.ts has the same rules);
// - applies the saved wallpaper (store/wallpaper.ts), checked against the list.
const BOOT_SCRIPT = `try{var d=document.documentElement,s=sessionStorage.getItem(${JSON.stringify(SESSION_KEY)});if(${BOT_UA}.test(navigator.userAgent)||s==='guest'||(s==='user'&&localStorage.getItem(${JSON.stringify(REMEMBER_KEY)})))d.dataset.unlocked=''}catch(e){}try{var f=${JSON.stringify(Object.fromEntries(WALLPAPERS.map((w) => [w.id, w.file])))}[localStorage.getItem(${JSON.stringify(WALLPAPER_KEY)})];if(f)document.documentElement.style.setProperty('--wallpaper','url(/wallpapers/'+f+')')}catch(e){}`;

// Each app is a parallel-route slot so its window stays mounted while another
// app's route is active (see components/layouts/Layout).
export default function RootLayout({
	children,
	explorer,
	notepad,
	terminal,
	vscode,
	calendar,
	mail,
}: {
	children: React.ReactNode;
	explorer: React.ReactNode;
	notepad: React.ReactNode;
	terminal: React.ReactNode;
	vscode: React.ReactNode;
	calendar: React.ReactNode;
	mail: React.ReactNode;
}) {
	return (
		// The boot script adds attributes to <html> before React hydrates.
		<html lang="en" className={openSans.variable} suppressHydrationWarning>
			<head>
				<script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
			</head>
			<body>
				<script
					type="application/ld+json"
					dangerouslySetInnerHTML={{
						__html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
					}}
				/>
				<Layout
					explorer={explorer}
					notepad={notepad}
					terminal={terminal}
					vscode={vscode}
					calendar={calendar}
					mail={mail}
				>
					{children}
				</Layout>
				{GA_ID && <GoogleAnalytics gaId={GA_ID} />}
			</body>
		</html>
	);
}

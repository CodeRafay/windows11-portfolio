import { GoogleAnalytics } from '@next/third-parties/google';
import type { Metadata, Viewport } from 'next';
import { Open_Sans } from 'next/font/google';
import Layout from '../components/layouts/Layout/Layout';
import { OWNER, SITE_URL, siteOpenGraph } from '../lib/metadata';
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
	title: OWNER,
	authors: [{ name: OWNER }],
	creator: OWNER,
	publisher: OWNER,
	keywords: [OWNER, 'portfolio', 'coding', 'development'],
	robots: { index: true, follow: true },
	other: {
		language: 'english',
		designer: OWNER,
		subject: 'Personal',
	},
	openGraph: { ...siteOpenGraph, url: '/' },
};

export const viewport: Viewport = {
	// Matches the favicon tile (app/icon.png).
	themeColor: '#005fb8',
};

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
		<html lang="en" className={openSans.variable}>
			<body>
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

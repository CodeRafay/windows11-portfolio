import type { Metadata } from 'next';

// Site owner: change these to rebrand the whole site.
export const OWNER = 'Rafay Adeel';
export const GITHUB_USER = 'CodeRafay';
export const EMAIL = 'rafayadeel1999@gmail.com';
export const LINKEDIN_URL = 'https://www.linkedin.com/in/rafay-adeel';
export const DISCORD_USERNAME = 'greyman2004';
// Discord profile links need the numeric user ID, not the username.
export const DISCORD_ID = '1289295134734815373';
export const CV_URL =
	'https://coderafay.github.io/rafay-portfolio/assets/Rafay_Adeel_CV.pdf';
// TODO: set to the domain this site is deployed on.
export const SITE_URL = 'https://example.com';

// Next merges `openGraph` shallowly: a page's openGraph replaces the root
// layout's entirely, so every page has to spread these back in.
export const siteOpenGraph = {
	siteName: OWNER,
	type: 'website',
	images: ['/images/windowsUser.webp'],
} satisfies Metadata['openGraph'];

type PageMetadata = {
	title: string;
	description: string;
	// Relative to SITE_URL, e.g. "/explorer/links".
	path: string;
};

export const pageMetadata = ({
	title,
	description,
	path,
}: PageMetadata): Metadata => ({
	title: `${OWNER} - ${title}`,
	description,
	alternates: { canonical: path },
	openGraph: {
		...siteOpenGraph,
		title: `${OWNER} - ${title}`,
		description,
		url: path,
	},
});

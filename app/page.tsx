import type { Metadata } from 'next';
import { OWNER, siteOpenGraph } from '../lib/metadata';

const description = `Hey, I'm ${OWNER}, making things work. This is my little Windows desktop on the web. Poke around my full stack, AI/ML and computer vision projects, and get to know me a bit.`;

export const metadata: Metadata = {
	title: OWNER,
	description,
	alternates: { canonical: '/' },
	openGraph: {
		...siteOpenGraph,
		title: OWNER,
		description,
		url: '/',
	},
};

// The desktop itself (icons, taskbar) lives in the root Layout so it stays
// mounted under every window; this route only carries the metadata for /.
export default function Home() {
	return null;
}

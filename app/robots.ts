import type { MetadataRoute } from 'next';
import { SITE_URL } from '../lib/metadata';

// Everything is public, AI crawlers included (they read /llms.txt too).
export default function robots(): MetadataRoute.Robots {
	return {
		rules: { userAgent: '*', allow: '/' },
		sitemap: `${SITE_URL}/sitemap.xml`,
	};
}

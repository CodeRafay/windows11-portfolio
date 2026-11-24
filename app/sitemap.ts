import type { MetadataRoute } from 'next';
import { SITE_URL } from '../lib/metadata';
import { MOBILE_PATHS } from '../lib/mobile';

// The pages with real content (the ones that also have a phone version).
export default function sitemap(): MetadataRoute.Sitemap {
	return MOBILE_PATHS.map((path) => ({
		url: `${SITE_URL}${path === '/' ? '' : path}`,
		lastModified: new Date(),
		priority: path === '/' ? 1 : 0.8,
	}));
}

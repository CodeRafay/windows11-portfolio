// Plain module: read by the wallpaper store (client) and the boot script in
// app/layout.tsx, which applies the saved choice before first paint.

/**
 * Wallpapers in public/wallpapers, in picker order; each has a 480px
 * preview in public/wallpapers/thumbs. The Bloom, Glow and Captured Motion
 * images are Microsoft's Windows 11 wallpapers (the black and monochrome
 * Blooms are recoloured from the dark Bloom); the rest are drawn for this site.
 */
export const WALLPAPERS = [
	{ id: 'bloom', name: 'Bloom', file: 'bloom.webp' },
	{ id: 'bloom-black', name: 'Black Bloom', file: 'bloom-black.webp' },
	{ id: 'bloom-mono', name: 'Monochrome Bloom', file: 'bloom-mono.webp' },
	{ id: 'glow-blue', name: 'Glow Blue', file: 'glow-blue.webp' },
	{ id: 'glow-violet', name: 'Glow Violet', file: 'glow-violet.webp' },
	{ id: 'glow-ember', name: 'Glow Ember', file: 'glow-ember.webp' },
	{ id: 'glow-green', name: 'Glow Green', file: 'glow-green.webp' },
	{
		id: 'motion-petals',
		name: 'Captured Motion I',
		file: 'motion-petals.webp',
	},
	{
		id: 'motion-ribbons',
		name: 'Captured Motion II',
		file: 'motion-ribbons.webp',
	},
	{
		id: 'motion-swirl',
		name: 'Captured Motion III',
		file: 'motion-swirl.webp',
	},
	{
		id: 'motion-bubbles',
		name: 'Captured Motion IV',
		file: 'motion-bubbles.webp',
	},
	{ id: 'terminal', name: 'Terminal', file: 'terminal.svg' },
	{ id: 'aurora', name: 'Aurora', file: 'aurora.svg' },
	{ id: 'dunes', name: 'Dusk Dunes', file: 'dunes.svg' },
	{ id: 'silk', name: 'Silk', file: 'silk.svg' },
	{ id: 'circuit', name: 'Circuit', file: 'circuit.svg' },
	{ id: 'nebula', name: 'Nebula', file: 'nebula.svg' },
] as const;

export type WallpaperId = (typeof WALLPAPERS)[number]['id'];

export const DEFAULT_WALLPAPER: WallpaperId = 'bloom';
/** localStorage key for the chosen wallpaper. */
export const WALLPAPER_KEY = 'wallpaper';

const fileOf = (id: WallpaperId) => WALLPAPERS.find((w) => w.id === id)!.file;

export const wallpaperUrl = (id: WallpaperId) => `/wallpapers/${fileOf(id)}`;

/** Small preview for the Personalize picker and the Start menu. */
export const wallpaperThumb = (id: WallpaperId) =>
	`/wallpapers/thumbs/${id}.webp`;

export const isWallpaperId = (id: unknown): id is WallpaperId =>
	WALLPAPERS.some((w) => w.id === id);

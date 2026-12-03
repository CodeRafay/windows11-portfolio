// Plain module: read by the wallpaper store (client) and the boot script in
// app/layout.tsx, which applies the saved choice before first paint.

/** Original wallpapers in public/wallpapers, in picker order. */
export const WALLPAPERS = [
	{ id: 'bloom', name: 'Bloom' },
	{ id: 'bloom-crimson', name: 'Crimson Bloom' },
	{ id: 'terminal', name: 'Terminal' },
	{ id: 'aurora', name: 'Aurora' },
	{ id: 'dunes', name: 'Dusk Dunes' },
	{ id: 'silk', name: 'Silk' },
	{ id: 'circuit', name: 'Circuit' },
	{ id: 'nebula', name: 'Nebula' },
] as const;

export type WallpaperId = (typeof WALLPAPERS)[number]['id'];

export const DEFAULT_WALLPAPER: WallpaperId = 'bloom';
/** localStorage key for the chosen wallpaper. */
export const WALLPAPER_KEY = 'wallpaper';

export const wallpaperUrl = (id: WallpaperId) => `/wallpapers/${id}.svg`;

export const isWallpaperId = (id: unknown): id is WallpaperId =>
	WALLPAPERS.some((w) => w.id === id);

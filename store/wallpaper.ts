import { useSyncExternalStore } from 'react';
import {
	DEFAULT_WALLPAPER,
	isWallpaperId,
	WALLPAPER_KEY,
	WALLPAPERS,
	type WallpaperId,
	wallpaperUrl,
} from '../lib/wallpapers';

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
const subscribe = (onChange: () => void) => {
	listeners.add(onChange);
	return () => listeners.delete(onChange);
};

// Fallback when storage is blocked, so a choice still lasts for this visit.
let memory: string | null = null;
let personalizeOpen = false;

/** The saved wallpaper, or the default if none (or an unknown one) is saved. */
export const getWallpaper = (): WallpaperId => {
	let saved = memory;
	try {
		saved = localStorage.getItem(WALLPAPER_KEY);
	} catch {}
	return isWallpaperId(saved) ? saved : DEFAULT_WALLPAPER;
};

/** Saves and applies a wallpaper to the desktop and the lock screen at once. */
export const setWallpaper = (id: WallpaperId) => {
	memory = id;
	try {
		localStorage.setItem(WALLPAPER_KEY, id);
	} catch {}
	document.documentElement.style.setProperty(
		'--wallpaper',
		`url(${wallpaperUrl(id)})`,
	);
	notify();
};

/** "Next desktop background": the following wallpaper, wrapping around. */
export const nextWallpaper = () => {
	const index = WALLPAPERS.findIndex((w) => w.id === getWallpaper());
	const next = WALLPAPERS[(index + 1) % WALLPAPERS.length].id;
	setWallpaper(next);
	return next;
};

export const useWallpaper = () =>
	useSyncExternalStore(subscribe, getWallpaper, () => DEFAULT_WALLPAPER);

/** The Personalize panel, opened from the desktop menu, Start or Terminal. */
export const openPersonalize = () => {
	personalizeOpen = true;
	notify();
};

export const closePersonalize = () => {
	personalizeOpen = false;
	notify();
};

export const usePersonalizeOpen = () =>
	useSyncExternalStore(
		subscribe,
		() => personalizeOpen,
		() => false,
	);

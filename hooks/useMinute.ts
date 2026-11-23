import { useSyncExternalStore } from 'react';

// Ticks once a second but only re-renders when the minute changes.
const subscribe = (onChange: () => void) => {
	const id = setInterval(onChange, 1000);
	return () => clearInterval(id);
};
const getMinute = () => Math.floor(Date.now() / 60000);
const getServerMinute = () => null;

/** The current time to the minute, or null on the server and during hydration. */
export const useMinute = () => {
	const minute = useSyncExternalStore(subscribe, getMinute, getServerMinute);
	return minute === null ? null : new Date(minute * 60000);
};

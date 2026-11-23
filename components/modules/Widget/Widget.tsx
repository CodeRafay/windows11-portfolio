'use client';

import {
	useEffect,
	useState,
	useSyncExternalStore,
	type FormEvent,
} from 'react';
import type { IconType } from 'react-icons';
import { VscLocation } from 'react-icons/vsc';
import {
	WiCloudy,
	WiDayCloudy,
	WiDaySunny,
	WiFog,
	WiNightAltCloudy,
	WiNightClear,
	WiRain,
	WiShowers,
	WiSnow,
	WiSprinkle,
	WiThunderstorm,
} from 'react-icons/wi';
import styles from './Widget.module.css';

type Place = { name: string; country: string; lat: number; lon: number };
type Weather = {
	key: string;
	temp: number;
	code: number;
	day: boolean;
	high: number;
	low: number;
};

const DEFAULT_PLACE: Place = {
	name: 'Manchester',
	country: 'GB',
	lat: 53.4809,
	lon: -2.2374,
};
const STORAGE_KEY = 'widget-place';
const REFRESH_MS = 15 * 60 * 1000;

// WMO weather codes as Open-Meteo reports them: [highest code, label, day, night].
const CONDITIONS: [number, string, IconType, IconType][] = [
	[0, 'Clear', WiDaySunny, WiNightClear],
	[2, 'Partly cloudy', WiDayCloudy, WiNightAltCloudy],
	[3, 'Overcast', WiCloudy, WiCloudy],
	[48, 'Fog', WiFog, WiFog],
	[57, 'Drizzle', WiSprinkle, WiSprinkle],
	[67, 'Rain', WiRain, WiRain],
	[77, 'Snow', WiSnow, WiSnow],
	[82, 'Showers', WiShowers, WiShowers],
	[86, 'Snow showers', WiSnow, WiSnow],
	[99, 'Thunderstorm', WiThunderstorm, WiThunderstorm],
];
const condition = (code: number) =>
	CONDITIONS.find(([max]) => code <= max) ??
	CONDITIONS[CONDITIONS.length - 1];

const placeKey = (p: Place) => `${p.lat},${p.lon}`;

const loadPlace = (): Place => {
	try {
		const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
		if (typeof saved?.lat === 'number' && typeof saved?.lon === 'number')
			return saved;
	} catch {}
	return DEFAULT_PLACE;
};

// Ticks once a second but only re-renders when the minute changes.
const subscribe = (onChange: () => void) => {
	const id = setInterval(onChange, 1000);
	return () => clearInterval(id);
};
const getMinute = () => Math.floor(Date.now() / 60000);
const getServerMinute = () => null;

function Widget() {
	const minute = useSyncExternalStore(subscribe, getMinute, getServerMinute);
	// Safe on the server (loadPlace falls back) and during hydration, since
	// nothing renders until the clock has a client value.
	const [place, setPlace] = useState<Place>(loadPlace);
	const [weather, setWeather] = useState<Weather | null>(null);
	const [failed, setFailed] = useState(false);
	const [searching, setSearching] = useState(false);
	const [queryText, setQueryText] = useState('');
	const [results, setResults] = useState<Place[] | null>(null);

	useEffect(() => {
		const controller = new AbortController();
		const key = placeKey(place);
		const load = () =>
			fetch(
				`https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto`,
				{ signal: controller.signal },
			)
				.then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
				.then((d) => {
					const { current, daily } = d ?? {};
					if (typeof current?.temperature_2m !== 'number')
						throw new Error('Unexpected weather response');
					setWeather({
						key,
						temp: current.temperature_2m,
						code: current.weather_code,
						day: current.is_day === 1,
						high: daily?.temperature_2m_max?.[0],
						low: daily?.temperature_2m_min?.[0],
					});
					setFailed(false);
				})
				.catch(() => {
					if (!controller.signal.aborted) setFailed(true);
				});
		load();
		const id = setInterval(load, REFRESH_MS);
		return () => {
			controller.abort();
			clearInterval(id);
		};
	}, [place]);

	const search = (e: FormEvent) => {
		e.preventDefault();
		const name = queryText.trim();
		if (!name) return;
		fetch(
			`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=5&language=en&format=json`,
		)
			.then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
			.then((d) =>
				setResults(
					(Array.isArray(d?.results) ? d.results : [])
						.filter(
							(r: { latitude?: unknown; longitude?: unknown }) =>
								typeof r.latitude === 'number' &&
								typeof r.longitude === 'number',
						)
						.map(
							(r: {
								name: string;
								country_code?: string;
								admin1?: string;
								latitude: number;
								longitude: number;
							}) => ({
								name:
									r.admin1 && r.admin1 !== r.name
										? `${r.name}, ${r.admin1}`
										: r.name,
								country: r.country_code ?? '',
								lat: r.latitude,
								lon: r.longitude,
							}),
						),
				),
			)
			.catch(() => setResults([]));
	};

	const choose = (p: Place) => {
		setPlace(p);
		setSearching(false);
		setResults(null);
		setQueryText('');
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
		} catch {}
	};

	// Server render and hydration: no clock yet, so render nothing.
	if (minute === null) return null;
	const now = new Date(minute * 60000);
	const current = weather?.key === placeKey(place) ? weather : null;
	const [, label, DayIcon, NightIcon] = condition(current?.code ?? 0);
	const Icon = current?.day === false ? NightIcon : DayIcon;
	const shortName = place.name.split(',')[0];

	return (
		<aside className={styles.widget} aria-label="Clock and weather">
			<p className={styles.time}>
				{now.toLocaleTimeString([], {
					hour: '2-digit',
					minute: '2-digit',
				})}
			</p>
			<p className={styles.date}>
				{now.toLocaleDateString([], {
					weekday: 'long',
					day: 'numeric',
					month: 'long',
				})}
			</p>

			<div className={styles.weather}>
				{current ? (
					<>
						<Icon className={styles.icon} />
						<div>
							<p className={styles.temp}>
								{Math.round(current.temp)}°<span>{label}</span>
							</p>
							{typeof current.high === 'number' && (
								<p className={styles.range}>
									H {Math.round(current.high)}° · L{' '}
									{Math.round(current.low)}°
								</p>
							)}
						</div>
					</>
				) : (
					<p className={styles.range}>
						{failed ? 'Weather unavailable' : 'Loading weather…'}
					</p>
				)}
			</div>

			{searching ? (
				<form onSubmit={search} className={styles.search}>
					<input
						autoFocus
						value={queryText}
						onChange={(e) => setQueryText(e.target.value)}
						onKeyDown={(e) =>
							e.key === 'Escape' && setSearching(false)
						}
						placeholder="Search a city, press Enter"
						aria-label="City"
					/>
					{results && (
						<ul className={styles.results}>
							{results.map((r) => (
								<li key={placeKey(r)}>
									<button
										type="button"
										onClick={() => choose(r)}
									>
										{r.name}
										<span>{r.country}</span>
									</button>
								</li>
							))}
							{!results.length && (
								<li className={styles.none}>No matches</li>
							)}
						</ul>
					)}
				</form>
			) : (
				<button
					type="button"
					className={styles.place}
					onClick={() => setSearching(true)}
					title="Change location"
				>
					<VscLocation /> {shortName}
					{place.country && `, ${place.country}`}
				</button>
			)}

		
		</aside>
	);
}

export default Widget;

import Image from 'next/image';
import Link from 'next/link';
import MobileView from '../../../../components/mobile/MobileView';
import mobile from '../../../../components/mobile/Mobile.module.css';
import FileExplorer from '../../../../components/windows/FileExplorer/FileExplorer';
import styles from '../../../../styles/utils/List.module.css';
import { pageMetadata } from '../../../../lib/metadata';

export const metadata = pageMetadata({
	title: 'Podcasts',
	description:
		'The podcasts I keep coming back to: tech, personal growth, business, money and football.',
	path: '/explorer/podcasts',
});

// Every podcast is on Spotify: the link opens the show page and the
// "Date modified" column is its latest episode's release date.
// IDs come from each show's official site; icons from Apple's iTunes lookup API.
const PODCASTS = [
	// Tech
	{
		id: '2MAi0BvDc6GTFvKFPXnkCL',
		name: 'Lex Fridman Podcast',
		icon: 'lex-fridman',
	},
	{ id: '7Fj0XEuUQLUqoMZQdsLXqp', name: 'Acquired', icon: 'acquired' },
	{
		id: '4XPl3uEEL9hvqMkoZrzbx5',
		name: 'Darknet Diaries',
		icon: 'darknet-diaries',
	},
	{ id: '4kYCRYJ3yK5DQbP5tbfZby', name: 'Syntax', icon: 'syntax' },
	// Personal growth
	{
		id: '5qSUyCrk9KR69lEiXbjwXM',
		name: 'The Tim Ferriss Show',
		icon: 'tim-ferriss',
	},
	{
		id: '79CkJF3UJTHFV8Dse3Oy0P',
		name: 'Huberman Lab',
		icon: 'huberman-lab',
	},
	{
		id: '1VyK52NSZHaDKeMJzT4TSM',
		name: 'The Knowledge Project',
		icon: 'knowledge-project',
	},
	// Business & finance
	{
		id: '6E709HRH7XaiZrMfgtNCun',
		name: 'How I Built This',
		icon: 'how-i-built-this',
	},
	{
		id: '4FYpq3lSeQMAhqNI81O0Cn',
		name: 'Planet Money',
		icon: 'planet-money',
	},
	{
		id: '6z4NLXyHPga1UmSJsPK7G1',
		name: 'Freakonomics Radio',
		icon: 'freakonomics',
	},
	// Football (IDs from podnews.net; the shows' own sites don't link Spotify)
	{
		id: '6w8qWe0kjgHEHSWDSDGoLW',
		name: 'Football Weekly',
		icon: 'football-weekly',
	},
	{
		id: '2fDn3EgvJZ5J1k5rrBwrlZ',
		name: 'The Rest Is Football',
		icon: 'rest-is-football',
	},
] as const;

export const revalidate = 30;

type Props = Record<string, string>;

const getDate = (date: string) => {
	const dateString = new Date(date).toLocaleDateString('en-GB', {
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		timeZone: 'UTC',
	});
	return dateString.replace(',', '');
};

async function Podcasts() {
	const data = await getLatestEpisodes();

	const content = () => {
		return (
			<>
				<div className={styles.listItemContainer}>
					{PODCASTS.map((podcast) => (
						<Link
							key={podcast.id}
							href={`https://open.spotify.com/show/${podcast.id}`}
							className={styles.listItem}
							target="_blank"
							rel="noopener noreferrer"
						>
							<div className={styles.listItemName}>
								<Image
									src={`/icons/podcasts/${podcast.icon}.png`}
									// Full size: View › Large icons scales it up.
									unoptimized
									alt=""
									width={16}
									quality={100}
									height={16}
								></Image>
								<p>{podcast.name}</p>
							</div>
							<p
								className={styles.listItemDateModified}
								data-sort={Date.parse(data[podcast.id])}
							>
								{getDate(data[podcast.id])}
							</p>
							<p className={styles.listItemType}>Shortcut</p>
							<p className={styles.listItemSize}>1 KB</p>
						</Link>
					))}
				</div>
			</>
		);
	};
	return (
		<>
			<MobileView path="/explorer/podcasts" title="Podcasts I listen to">
				<ul className={mobile.list}>
					{PODCASTS.map((item) => (
						<li key={`https://open.spotify.com/show/${item.id}`}>
							<a
								className={mobile.row}
								href={`https://open.spotify.com/show/${item.id}`}
								target="_blank"
								rel="noopener noreferrer"
							>
								<Image
									src={`/icons/podcasts/${item.icon}.png`}
									alt=""
									width={36}
									height={36}
									quality={100}
								/>
								{item.name}
							</a>
						</li>
					))}
				</ul>
			</MobileView>
			<FileExplorer
				icon="folder"
				folder="Podcasts I listen to"
				topNav={true}
				itemCount={PODCASTS.length}
				component={content()}
			/>
		</>
	);
}

async function getLatestEpisodes(): Promise<Props> {
	const basic = Buffer.from(
		`${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`,
	).toString('base64');
	const TOKEN_ENDPOINT = `https://accounts.spotify.com/api/token`;

	// These podcast feeds are nice-to-have metadata. None of them should
	// be able to fail the whole build, so every request degrades to a fallback
	// on a network error, a missing credential, or a rate limit.
	const EPOCH = '1970-01-01';

	const getAccessToken = async () => {
		try {
			// Only public catalog data is read, so the client-credentials
			// grant is enough -- no user token to obtain or refresh.
			const response = await fetch(TOKEN_ENDPOINT, {
				method: 'POST',
				headers: {
					Authorization: `Basic ${basic}`,
					'Content-Type': 'application/x-www-form-urlencoded',
				},
				body: 'grant_type=client_credentials',
			});

			const json: { access_token?: string } = await response.json();
			return json.access_token;
		} catch {
			return undefined;
		}
	};

	const access_token = await getAccessToken();

	const latestEpisode = async (showId: string) => {
		if (!access_token) return EPOCH;

		try {
			const res: { items?: ({ release_date: string } | null)[] } =
				await fetch(
					`https://api.spotify.com/v1/shows/${showId}/episodes`,
					{
						headers: new Headers({
							Authorization: `Bearer ${access_token}`,
						}),
					},
				).then((r) => r.json());

			if (!Array.isArray(res.items)) return EPOCH;

			// Spotify returns null in place of episodes that are unavailable
			// to this client, so skip those.
			return (
				res.items
					.flatMap((x) => (x ? [x.release_date] : []))
					.sort((a, b) => +new Date(b) - +new Date(a))[0] ?? EPOCH
			);
		} catch {
			return EPOCH;
		}
	};

	const latest = await Promise.all(
		PODCASTS.map(async (podcast) => [
			podcast.id,
			await latestEpisode(podcast.id),
		]),
	);

	return Object.fromEntries(latest);
}

export default Podcasts;

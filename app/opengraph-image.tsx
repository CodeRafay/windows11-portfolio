import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { OWNER, SITE_URL } from '../lib/metadata';

// The link preview for every page (LinkedIn, WhatsApp, X, Slack...).
export const alt = `${OWNER}'s portfolio, a Windows 11 desktop in the browser`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Taskbar icons, as on the site's own taskbar.
const ICONS = [
	'explorer/explorer',
	'chrome/chrome',
	'visualstudiocode/visualstudiocode',
	'calendar/calendar',
	'terminal/terminal',
];

// Satori needs images inline, so read them from public/ at build time.
const inline = (file: string, type: string) =>
	readFile(join(process.cwd(), 'public', file)).then(
		(b) => `data:${type};base64,${b.toString('base64')}`,
	);

export default async function OpenGraphImage() {
	const [portrait, ...icons] = await Promise.all([
		inline('images/og-portrait.png', 'image/png'),
		...ICONS.map((name) => inline(`icons/${name}.png`, 'image/png')),
	]);
	const first = OWNER.split(' ')[0].toLowerCase();
	return new ImageResponse(
		<div
			style={{
				width: '100%',
				height: '100%',
				display: 'flex',
				flexDirection: 'column',
				background: 'linear-gradient(90deg, #0f2f52 0%, #0c0c0f 58%)',
				color: '#fff',
				position: 'relative',
			}}
		>
			{/* ASCII portrait (made from a photo, transparent background) fills the
			    right side above the 92px taskbar: 630 - 92 = 538. */}
			{/* eslint-disable-next-line @next/next/no-img-element */}
			<img
				src={portrait}
				width={538}
				height={538}
				alt=""
				style={{ position: 'absolute', right: 24, top: 0 }}
			/>
			<div
				style={{
					flex: 1,
					display: 'flex',
					flexDirection: 'column',
					justifyContent: 'center',
					padding: '0 96px',
				}}
			>
				<div style={{ fontSize: 104, fontWeight: 700 }}>
					{`hey, i'm ${first}.`}
				</div>
				<div
					style={{
						marginTop: 18,
						fontSize: 40,
						color: '#c9c9c9',
						maxWidth: 640,
					}}
				>
					i make things work. web, AI and the bits in between.
				</div>
				<div style={{ marginTop: 34, fontSize: 30, color: '#60cdff' }}>
					come poke around my desktop
				</div>
			</div>
			<div
				style={{
					height: 92,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					gap: 28,
					padding: '0 40px',
					background: '#202024',
					fontSize: 24,
					color: '#9a9a9a',
				}}
			>
				{icons.map((src, i) => (
					// eslint-disable-next-line @next/next/no-img-element
					<img
						key={ICONS[i]}
						src={src}
						width={46}
						height={46}
						alt=""
					/>
				))}
			</div>
			<div
				style={{
					position: 'absolute',
					right: 40,
					bottom: 32,
					fontSize: 24,
					color: '#9a9a9a',
				}}
			>
				{SITE_URL.replace('https://', '')}
			</div>
		</div>,
		size,
	);
}

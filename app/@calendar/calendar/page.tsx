import MobileView from '../../../components/mobile/MobileView';
import styles from '../../../components/mobile/Mobile.module.css';
import Calendar from '../../../components/windows/Calendar/Calendar';
import { EVENTS_NEWEST_FIRST, formatRange } from '../../../lib/experience';
import { pageMetadata } from '../../../lib/metadata';

export const metadata = pageMetadata({
	title: 'Experience',
	description:
		'My work experience, teaching, education and leadership as a calendar: TheBrandSpur, Turing, Nexium, FAST NUCES and TEDxFAST.',
	path: '/calendar',
});

export default function CalendarPage() {
	return (
		<>
			<MobileView path="/calendar" title="Experience">
				{EVENTS_NEWEST_FIRST.map((e) => (
					<article key={e.id} className={styles.card}>
						<h2>{e.title}</h2>
						<p className={styles.meta}>
							{e.org} · {formatRange(e)}
							{e.where && ` · ${e.where}`}
						</p>
						{e.details && (
							<ul>
								{e.details.map((d) => (
									<li key={d}>{d}</li>
								))}
							</ul>
						)}
					</article>
				))}
			</MobileView>
			<Calendar />
		</>
	);
}

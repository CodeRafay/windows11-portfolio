import Calendar from '../../../components/windows/Calendar/Calendar';
import { pageMetadata } from '../../../lib/metadata';

export const metadata = pageMetadata({
	title: 'Experience',
	description:
		'My work, teaching, education and leadership on a calendar, from my first semester to now.',
	path: '/calendar',
});

export default function CalendarPage() {
	return <Calendar />;
}

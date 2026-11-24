export type CalendarId = 'work' | 'teaching' | 'education' | 'leadership';

export const CALENDARS: { id: CalendarId; name: string; color: string }[] = [
	{ id: 'work', name: 'Work', color: '#039be5' },
	{ id: 'teaching', name: 'Teaching', color: '#33b679' },
	{ id: 'education', name: 'Education', color: '#8e24aa' },
	{ id: 'leadership', name: 'Leadership', color: '#f4511e' },
];

export type CalendarEvent = {
	id: string;
	calendar: CalendarId;
	title: string;
	org: string;
	/** "YYYY-MM", or "YYYY" when only the year is known. */
	start: string;
	/** Same format; omitted for a single-date event, "present" while ongoing. */
	end?: string;
	where?: string;
	details?: string[];
};

export const EVENTS: CalendarEvent[] = [
	{
		id: 'thebrandspur',
		calendar: 'work',
		title: 'Full Stack & Automation Engineer',
		org: 'TheBrandSpur',
		start: '2026-08',
		end: 'present',
		where: 'Onsite',
		details: [
			'Automates data imports from APIs, FTP feeds and databases, and builds inventory models (reorder points, safety stock, EOQ, ABC analysis) and demand forecasts.',
			'Designs REST and GraphQL APIs with OAuth 2.0 / JWT, and connects e-commerce platforms, ERPs, 3PLs and warehouse systems through webhooks with retries and error handling.',
			'Builds KPI dashboards, supplier scorecards and threshold alerts, with reports sent automatically to email, Slack and Teams.',
			'Integrates Claude and OpenAI APIs into ops chatbots and NLP workflows for email classification, contract clause extraction and document summarisation.',
		],
	},
	{
		id: 'graduation',
		calendar: 'education',
		title: 'Graduated Cum Laude',
		org: 'FAST NUCES',
		start: '2026-06',
		details: ['BS Computer Science, CGPA 3.68.'],
	},
	{
		id: 'turing',
		calendar: 'work',
		title: 'AI Conversation Designer (Freelance)',
		org: 'Turing',
		start: '2025-09',
		end: '2025-11',
		where: 'Remote',
		details: [
			'Designed multi-turn datasets for training AI assistants in reasoning, tool use and realistic dialogue.',
			'Wrote system prompts and conditional multi-step tool workflows, and ran failure analysis and adversarial tests to harden models.',
		],
	},
	{
		id: 'nexium',
		calendar: 'work',
		title: 'AI-First Web Development Intern',
		org: 'Nexium Global Ltd',
		start: '2025-07',
		end: '2025-08',
		where: 'Remote',
		details: [
			'Built REST APIs in Node.js and Flask for AI-powered features, and backend modules for data processing.',
			'Integrated responsive frontend components with backend services.',
		],
	},
	{
		id: 'daira-lead',
		calendar: 'leadership',
		title: "Event Lead, Daira '25",
		org: 'TEDxFAST',
		start: '2025',
	},
	{
		id: 'tedx',
		calendar: 'leadership',
		title: 'Management Team, Daira & Job Fair',
		org: 'TEDxFAST',
		start: '2023',
		end: '2025',
	},
	{
		id: 'ta',
		calendar: 'teaching',
		title: 'Teaching Assistant',
		org: 'FAST NUCES',
		start: '2023',
		end: '2026',
		details: [
			'Programming Fundamentals, Object-Oriented Programming, Linear Algebra, Software Design and Database Systems.',
		],
	},
	{
		id: 'deans-list',
		calendar: 'education',
		title: "Dean's List, every semester",
		org: 'FAST NUCES',
		start: '2022',
		end: '2025',
		details: ["Fall '22 through Fall '25."],
	},
	{
		id: 'silver-medal',
		calendar: 'education',
		title: "Silver Medal, Fall '22",
		org: 'FAST NUCES',
		start: '2022',
	},
	{
		id: 'bscs',
		calendar: 'education',
		title: 'BS Computer Science',
		org: 'FAST NUCES',
		start: '2022-08',
		end: '2026-06',
		details: ['Cum laude, CGPA 3.68.'],
	},
];

const MONTHS = [
	'Jan',
	'Feb',
	'Mar',
	'Apr',
	'May',
	'Jun',
	'Jul',
	'Aug',
	'Sep',
	'Oct',
	'Nov',
	'Dec',
];

/** "2026-08" → "Aug 2026", "2025" → "2025", "present" → "Present". */
export const formatMonth = (value: string) => {
	if (value === 'present') return 'Present';
	const [year, month] = value.split('-');
	return month ? `${MONTHS[Number(month) - 1]} ${year}` : year;
};

export const formatRange = (event: CalendarEvent) =>
	event.end
		? `${formatMonth(event.start)} – ${formatMonth(event.end)}`
		: formatMonth(event.start);

// Newest first; "YYYY" sorts before "YYYY-MM" of the same year, so pad it.
export const EVENTS_NEWEST_FIRST = [...EVENTS].sort((a, b) =>
	b.start.padEnd(7, '-13').localeCompare(a.start.padEnd(7, '-13')),
);

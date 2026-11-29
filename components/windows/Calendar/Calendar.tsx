'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { usePendingItem } from '../../../hooks/useWindowManager';
import { VscChevronDown, VscChevronRight, VscMenu } from 'react-icons/vsc';
import {
	CALENDARS,
	EVENTS,
	EVENTS_NEWEST_FIRST,
	formatMonth,
	formatRange,
	type CalendarId,
} from '../../../lib/experience';
import { WINDOWS } from '../../../lib/windows';
import { useWindowStore } from '../../../store/windows';
import DraggableWindow from '../../utils/DraggableWindow/DraggableWindow';
import styles from './Calendar.module.css';

const colorOf = (id: CalendarId) =>
	CALENDARS.find((c) => c.id === id)?.color ?? '#999';

const sorted = EVENTS_NEWEST_FIRST;
const years = [...new Set(sorted.map((e) => e.start.slice(0, 4)))];

function Schedule() {
	const [hidden, setHidden] = useState<CalendarId[]>([]);
	const [expanded, setExpanded] = useState<string | null>(null);
	const visible = sorted.filter((e) => !hidden.includes(e.calendar));
	const schedule = useRef<HTMLElement>(null);

	// Opened from Start menu search: show the event's calendar, expand the
	// event and scroll the schedule (not the page) to it once it renders.
	usePendingItem('calendar', (id) => {
		const event = EVENTS.find((e) => e.id === id);
		if (!event) return;
		setHidden((h) => h.filter((c) => c !== event.calendar));
		setExpanded(id);
		requestAnimationFrame(() => {
			const main = schedule.current;
			const row = main?.querySelector(`[data-event="${id}"]`);
			if (!main || !row) return;
			main.scrollTop +=
				row.getBoundingClientRect().top -
				main.getBoundingClientRect().top -
				8;
		});
	});

	const toggle = (id: CalendarId) =>
		setHidden((h) =>
			h.includes(id) ? h.filter((x) => x !== id) : [...h, id],
		);

	return (
		<div className={styles.app}>
			<header className={styles.header}>
				<VscMenu className={styles.menu} />
				<Image
					src={WINDOWS.calendar.icon}
					alt=""
					width={28}
					height={28}
				/>
				<span className={styles.brand}>Calendar</span>
				<span className={styles.range}>
					{formatMonth(sorted.at(-1)!.start)} – Present
				</span>
				<span className={styles.view}>Schedule</span>
			</header>

			<aside className={styles.sidebar}>
				<p className={styles.sidebarTitle}>My calendars</p>
				{CALENDARS.map((c) => (
					<label key={c.id} className={styles.calendarToggle}>
						<input
							type="checkbox"
							checked={!hidden.includes(c.id)}
							onChange={() => toggle(c.id)}
							style={{ accentColor: c.color }}
						/>
						{c.name}
						<span className={styles.count}>
							{EVENTS.filter((e) => e.calendar === c.id).length}
						</span>
					</label>
				))}
			</aside>

			<main className={styles.schedule} ref={schedule}>
				{years.map((year) => {
					const events = visible.filter((e) =>
						e.start.startsWith(year),
					);
					if (!events.length) return null;
					return (
						<section key={year}>
							<h3 className={styles.year}>{year}</h3>
							{events.map((e) => {
								const open = expanded === e.id;
								const month =
									e.start.length > 4
										? formatMonth(e.start).slice(0, 3)
										: '';
								return (
									<div
										key={e.id}
										className={styles.row}
										data-event={e.id}
									>
										<div className={styles.date}>
											<span>{month}</span>
										</div>
										<button
											type="button"
											className={styles.event}
											style={{
												borderLeftColor: colorOf(
													e.calendar,
												),
											}}
											onClick={() =>
												setExpanded(open ? null : e.id)
											}
											aria-expanded={open}
										>
											<span className={styles.eventTop}>
												<span
													className={styles.dot}
													style={{
														background: colorOf(
															e.calendar,
														),
													}}
												/>
												<strong>{e.title}</strong>
												{e.end === 'present' && (
													<span
														className={styles.now}
													>
														Now
													</span>
												)}
												{e.details &&
													(open ? (
														<VscChevronDown
															className={
																styles.chevron
															}
														/>
													) : (
														<VscChevronRight
															className={
																styles.chevron
															}
														/>
													))}
											</span>
											<span className={styles.meta}>
												{e.org} · {formatRange(e)}
												{e.where && ` · ${e.where}`}
											</span>
											{open && e.details && (
												<ul className={styles.details}>
													{e.details.map((d) => (
														<li key={d}>{d}</li>
													))}
												</ul>
											)}
										</button>
									</div>
								);
							})}
						</section>
					);
				})}
				{!visible.length && (
					<p className={styles.emptyState}>
						All calendars are hidden. Tick one on the left.
					</p>
				)}
			</main>
		</div>
	);
}

function Calendar() {
	const session = useWindowStore((s) => s.windows.calendar.session);
	return (
		<DraggableWindow
			windowId="calendar"
			topTitle="Calendar - Experience"
			topIcon={
				<Image
					src={WINDOWS.calendar.icon}
					alt="ico"
					width={18}
					height={18}
				/>
			}
		>
			<Schedule key={session} />
		</DraggableWindow>
	);
}

export default Calendar;

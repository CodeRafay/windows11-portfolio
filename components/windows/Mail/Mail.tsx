'use client';

import Image from 'next/image';
import { useState, type FormEvent } from 'react';
import { EMAIL, OWNER } from '../../../lib/metadata';
import { WINDOWS } from '../../../lib/windows';
import { useWindowStore } from '../../../store/windows';
import DraggableWindow from '../../utils/DraggableWindow/DraggableWindow';
import styles from './Mail.module.css';

// encodeURIComponent, not URLSearchParams: mail apps read "+" literally.
const query = (subject: string, body: string) =>
	`su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

function Compose() {
	const [subject, setSubject] = useState('');
	const [body, setBody] = useState('');
	const [sent, setSent] = useState(false);

	const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(EMAIL)}&${query(subject, body)}`;
	const mailtoUrl = `mailto:${EMAIL}?${query(subject, body).replace('su=', 'subject=')}`;

	const send = (e: FormEvent) => {
		e.preventDefault();
		window.open(gmailUrl, '_blank', 'noopener,noreferrer');
		setSent(true);
	};

	return (
		<form className={styles.app} onSubmit={send}>
			<p className={styles.heading}>New message</p>
			<div className={styles.field}>
				<span className={styles.label}>To</span>
				<span className={styles.chip}>{EMAIL}</span>
			</div>
			<label className={styles.field}>
				<span className={styles.label}>Subject</span>
				<input
					value={subject}
					onChange={(e) => setSubject(e.target.value)}
					placeholder="Let's work together"
					maxLength={150}
				/>
			</label>
			<textarea
				className={styles.body}
				value={body}
				onChange={(e) => setBody(e.target.value)}
				placeholder={`Hi ${OWNER.split(' ')[0]}, ...`}
				aria-label="Message"
				// Keeps the prefilled Gmail URL well under browser limits.
				maxLength={1500}
				required
			/>
			<div className={styles.bar}>
				<button type="submit" className={styles.send}>
					Send with Gmail
				</button>
				<a
					href={mailtoUrl}
					className={styles.alt}
					onClick={() => setSent(true)}
				>
					Use my mail app
				</a>
				{sent && (
					<span className={styles.note}>
						Opened. Hit send there and I&apos;ll get back to you.
					</span>
				)}
			</div>
		</form>
	);
}

function Mail() {
	const session = useWindowStore((s) => s.windows.mail.session);
	return (
		<DraggableWindow
			windowId="mail"
			topTitle="New message - Mail"
			topIcon={
				<Image
					src={WINDOWS.mail.icon}
					alt="ico"
					width={18}
					height={18}
				/>
			}
		>
			<Compose key={session} />
		</DraggableWindow>
	);
}

export default Mail;

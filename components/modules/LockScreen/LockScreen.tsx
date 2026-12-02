'use client';

import { AnimatePresence, motion } from 'motion/react';
import Image from 'next/image';
import { useEffect, useState, type FormEvent } from 'react';
import { VscArrowRight } from 'react-icons/vsc';
import { useMinute } from '../../../hooks/useMinute';
import {
	signIn,
	useRememberedVisitor,
	useVisitor,
	type GitHubVisitor,
} from '../../../store/visitor';
import styles from './LockScreen.module.css';

const DEFAULT_AVATAR = '/images/windowsUser.webp';
// GitHub's own rule: alphanumerics and single inner hyphens, up to 39 chars.
const USERNAME = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

// Windows shows the lock screen time without AM/PM.
const formatTime = (d: Date) =>
	new Intl.DateTimeFormat([], { hour: 'numeric', minute: '2-digit' })
		.formatToParts(d)
		.filter((p) => p.type !== 'dayPeriod')
		.map((p) => p.value)
		.join('')
		.trim();

/** Windows' sign-in for the last user: one click, or switch to another. */
function Account({
	user,
	onOtherUser,
}: {
	user: GitHubVisitor;
	onOtherUser: () => void;
}) {
	return (
		<motion.div
			className={styles.signIn}
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
		>
			<Image
				className={styles.avatar}
				src={user.avatar}
				alt=""
				width={176}
				height={176}
				unoptimized
				priority
			/>
			<h1 className={styles.name}>{user.name}</h1>
			<p className={styles.login}>github.com/{user.login}</p>
			<button
				type="button"
				className={styles.primary}
				onClick={() => signIn(user)}
				autoFocus
			>
				Sign in
			</button>
			<div className={styles.switch}>
				<button
					type="button"
					className={styles.guest}
					onClick={onOtherUser}
				>
					Other user
				</button>
				<button
					type="button"
					className={styles.guest}
					onClick={() => signIn('guest')}
				>
					Continue as guest
				</button>
			</div>
		</motion.div>
	);
}

function SignIn() {
	const remembered = useRememberedVisitor();
	const [otherUser, setOtherUser] = useState(false);
	if (remembered && !otherUser) {
		return (
			<Account user={remembered} onOtherUser={() => setOtherUser(true)} />
		);
	}
	return <UsernameForm />;
}

function UsernameForm() {
	const [username, setUsername] = useState('');
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState('');
	const [found, setFound] = useState<GitHubVisitor | null>(null);

	const submit = (e: FormEvent) => {
		e.preventDefault();
		const login = username.trim().replace(/^@/, '');
		if (!USERNAME.test(login)) {
			setError("That isn't a valid GitHub username.");
			return;
		}
		setLoading(true);
		setError('');
		fetch(`https://api.github.com/users/${encodeURIComponent(login)}`)
			.then(async (r) => {
				if (r.status === 404)
					throw new Error(`No GitHub user called "${login}".`);
				if (r.status === 403 || r.status === 429)
					throw new Error(
						'GitHub is rate limiting this network. Try again later or continue as guest.',
					);
				if (!r.ok) throw new Error();
				const d = await r.json();
				if (
					typeof d?.login !== 'string' ||
					typeof d?.avatar_url !== 'string' ||
					!d.avatar_url.startsWith(
						'https://avatars.githubusercontent.com/',
					)
				)
					throw new Error();
				const visitor: GitHubVisitor = {
					login: d.login,
					name:
						typeof d.name === 'string' && d.name ? d.name : d.login,
					avatar: d.avatar_url,
				};
				setFound(visitor);
				// A beat to show the welcome before the screen slides away.
				setTimeout(() => signIn(visitor), 900);
			})
			.catch((err: Error) => {
				setLoading(false);
				setError(
					err.message ||
						"Couldn't reach GitHub. Check your connection or continue as guest.",
				);
			});
	};

	return (
		<motion.div
			className={styles.signIn}
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
		>
			<Image
				className={styles.avatar}
				src={found?.avatar ?? DEFAULT_AVATAR}
				alt=""
				width={176}
				height={176}
				unoptimized={!!found}
				priority
			/>
			<h1 className={styles.name}>{found ? found.name : 'Welcome'}</h1>

			{found ? (
				<p className={styles.status}>Signing in…</p>
			) : (
				<>
					<form className={styles.form} onSubmit={submit}>
						<span className={styles.prefix}>github.com/</span>
						<input
							autoFocus
							value={username}
							onChange={(e) => setUsername(e.target.value)}
							placeholder="your-username"
							aria-label="GitHub username"
							autoComplete="username"
							spellCheck={false}
							maxLength={40}
							disabled={loading}
						/>
						<button
							type="submit"
							aria-label="Sign in"
							disabled={loading || !username.trim()}
						>
							<VscArrowRight />
						</button>
					</form>
					<p className={styles.error} role="alert">
						{error}
					</p>
					<p className={styles.help}>
						Sign in with your GitHub username to see yourself on
						this PC. Nothing is stored except in your browser.
					</p>
					<button
						type="button"
						className={styles.guest}
						onClick={() => signIn('guest')}
					>
						Continue as guest
					</button>
				</>
			)}
		</motion.div>
	);
}

function Lock({ ready }: { ready: boolean }) {
	const [stage, setStage] = useState<'lock' | 'signin'>('lock');
	const now = useMinute();

	useEffect(() => {
		if (!ready || stage !== 'lock') return;
		const onKey = (e: KeyboardEvent) => {
			// Leave browser shortcuts (Ctrl+R, Alt+Tab...) alone.
			if (e.ctrlKey || e.metaKey || e.altKey) return;
			// The key only reveals sign-in. Cancelling it stops the same Enter
			// from also pressing the focused "Sign in" button that appears.
			e.preventDefault();
			setStage('signin');
		};
		document.addEventListener('keydown', onKey);
		return () => document.removeEventListener('keydown', onKey);
	}, [ready, stage]);

	// Server render and hydration: wallpaper only, so nothing flashes for
	// visitors who already signed in.
	if (!ready || !now) return null;

	return stage === 'lock' ? (
		<button
			type="button"
			className={styles.face}
			onClick={() => setStage('signin')}
			aria-label="Unlock"
			autoFocus
		>
			<span className={styles.time}>{formatTime(now)}</span>
			<span className={styles.date}>
				{now.toLocaleDateString([], {
					weekday: 'long',
					month: 'long',
					day: 'numeric',
				})}
			</span>
			<span className={styles.hint}>
				Click or press any key to sign in
			</span>
		</button>
	) : (
		<SignIn />
	);
}

function LockScreen() {
	const visitor = useVisitor();
	// undefined: not read yet (server/hydration); null: nobody signed in.
	const locked = visitor === undefined || visitor === null;

	// The boot script in app/layout.tsx hides the lock before paint when this
	// tab is already unlocked. Once the store says locked (signed out, or the
	// saved state turned out invalid), the lock must be visible again.
	useEffect(() => {
		if (visitor === null) delete document.documentElement.dataset.unlocked;
	}, [visitor]);

	return (
		<AnimatePresence>
			{locked && (
				<motion.div
					key="lock"
					className={styles.screen}
					role="dialog"
					aria-modal="true"
					aria-label="Lock screen"
					exit={{ y: '-100%' }}
					transition={{ duration: 0.45, ease: 'easeInOut' }}
				>
					<Lock ready={visitor === null} />
				</motion.div>
			)}
		</AnimatePresence>
	);
}

export default LockScreen;

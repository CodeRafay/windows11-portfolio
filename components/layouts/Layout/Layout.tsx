'use client';

import { useViewport } from '../../../hooks/useViewport';
import { useRouteSync } from '../../../hooks/useWindowManager';
import { useVisitor } from '../../../store/visitor';
import { MobileFallback } from '../../mobile/MobileView';
import Footer from '../../modules/Footer/Footer';
import Icons from '../../modules/Icons/Icons';
import LockScreen from '../../modules/LockScreen/LockScreen';
import Personalize from '../../modules/Personalize/Personalize';
import Widget from '../../modules/Widget/Widget';
import MediaPlayer from '../../windows/MediaPlayer/MediaPlayer';
import styles from './Layout.module.css';

type Props = {
	children: React.ReactNode;
	explorer: React.ReactNode;
	notepad: React.ReactNode;
	terminal: React.ReactNode;
	vscode: React.ReactNode;
	calendar: React.ReactNode;
	mail: React.ReactNode;
};

/**
 * The desktop. Each app's route renders into its own parallel-route slot, and
 * Next keeps a slot's last page mounted on client navigation, so every opened
 * window stays alive while the URL follows the focused one. Whether a window
 * is shown is decided by the window store, not by which route is active.
 */
function Layout({
	children,
	explorer,
	notepad,
	terminal,
	vscode,
	calendar,
	mail,
}: Props) {
	useRouteSync();
	const visitor = useVisitor();
	const { width } = useViewport();
	// While the lock screen shows, keyboard and screen readers can't reach the
	// desktop behind it. Phones never show it (same 880px as the CSS below).
	const locked = visitor === null && width > 880;

	// Phones get the server-rendered <main> pages (components/mobile) instead
	// of the desktop; Layout.module.css hides everything else below 880px.
	return (
		<>
			<div className={`${styles.container} layout`} inert={locked}>
				{children}
				{explorer}
				{notepad}
				{terminal}
				{vscode}
				{calendar}
				{mail}
				<MediaPlayer />
				<Icons />
				<Widget />
				<MobileFallback />
			</div>
			<div className={styles.desktopOnly} inert={locked}>
				<Footer />
				<Personalize />
			</div>
			<div className={styles.desktopOnly}>
				<LockScreen />
			</div>
		</>
	);
}

export default Layout;

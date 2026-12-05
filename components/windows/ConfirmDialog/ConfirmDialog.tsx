'use client';

import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Dialog from '../Dialog/Dialog';
import styles from './ConfirmDialog.module.css';

type Props = {
	title: string;
	message: string;
	icon: string;
	onConfirm: () => void;
	onCancel: () => void;
};

/**
 * Centres a dialog over the desktop. Portalled to <body>: windows are
 * transformed, which would otherwise make position: fixed relative to the
 * window instead of the screen.
 */
export function DialogPortal({ children }: { children: ReactNode }) {
	return createPortal(
		<div className={styles.position}>{children}</div>,
		document.body,
	);
}

/** A Yes/No dialog like Windows shows before a permanent delete. */
function ConfirmDialog({ title, message, icon, onConfirm, onCancel }: Props) {
	return (
		<DialogPortal>
			<Dialog
				title={title}
				icon={icon}
				onClose={onCancel}
				buttons={[
					{ label: 'Yes', onClick: onConfirm, primary: true },
					{ label: 'No', onClick: onCancel },
				]}
			>
				<p>{message}</p>
			</Dialog>
		</DialogPortal>
	);
}

export default ConfirmDialog;

import type { Metadata } from 'next';
import { OWNER } from '../lib/metadata';
import Bluescreen from '../components/modules/Bluescreen/Bluescreen';

export const metadata: Metadata = {
	title: `${OWNER} - 404`,
};

export default function NotFound() {
	return <Bluescreen errorCode="404_NOT_FOUND" />;
}

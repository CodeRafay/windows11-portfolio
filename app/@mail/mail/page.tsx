import Mail from '../../../components/windows/Mail/Mail';
import { pageMetadata } from '../../../lib/metadata';

export const metadata = pageMetadata({
	title: 'Contact',
	description:
		'Send me a message. It opens in Gmail or your own mail app with everything filled in.',
	path: '/mail',
});

export default function MailPage() {
	return <Mail />;
}

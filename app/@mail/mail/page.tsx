import Image from 'next/image';
import MobileView from '../../../components/mobile/MobileView';
import mobile from '../../../components/mobile/Mobile.module.css';
import Mail from '../../../components/windows/Mail/Mail';
import { EMAIL, LINKS, pageMetadata } from '../../../lib/metadata';

export const metadata = pageMetadata({
	title: 'Contact',
	description:
		'Send me a message. It opens in Gmail or your own mail app with everything filled in.',
	path: '/mail',
});

export default function MailPage() {
	return (
		<>
			<MobileView path="/mail" title="Contact me">
				<p className={mobile.text}>
					Open to full-time roles, onsite or remote. Email is the
					fastest way to reach me:{' '}
					<a href={`mailto:${EMAIL}`}>{EMAIL}</a>
				</p>
				<ul className={mobile.list}>
					{LINKS.map((link) => (
						<li key={link.href}>
							<a
								className={mobile.row}
								href={link.href}
								target="_blank"
								rel="noopener noreferrer"
							>
								<Image
									src={link.icon}
									alt=""
									width={22}
									height={22}
								/>
								{link.name}
							</a>
						</li>
					))}
				</ul>
			</MobileView>
			<Mail />
		</>
	);
}

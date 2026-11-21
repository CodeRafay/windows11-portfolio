import Image from 'next/image';
import Link from 'next/link';
import FileExplorer from '../../../../components/windows/FileExplorer/FileExplorer';
import styles from '../../../../styles/utils/List.module.css';
import {
	CV_URL,
	DISCORD_ID,
	DISCORD_USERNAME,
	EMAIL,
	GITHUB_USER,
	LINKEDIN_URL,
	pageMetadata,
} from '../../../../lib/metadata';

export const metadata = pageMetadata({
	title: 'Links',
	description:
		'Where to find me: GitHub, LinkedIn, Discord, email and my CV.',
	path: '/explorer/links',
});

const LINKS = [
	{
		name: 'GitHub',
		href: `https://github.com/${GITHUB_USER}`,
		icon: '/svg/github.svg',
	},
	{ name: 'LinkedIn', href: LINKEDIN_URL, icon: '/svg/linkedin.svg' },
	{ name: 'Email', href: `mailto:${EMAIL}`, icon: '/svg/email.svg' },
	{
		name: `Discord (${DISCORD_USERNAME})`,
		// A Discord profile URL needs the numeric user ID, not the username.
		href: DISCORD_ID ? `https://discord.com/users/${DISCORD_ID}` : '',
		icon: '/svg/discord.svg',
	},
	{ name: 'Rafay_Adeel_CV.pdf', href: CV_URL, icon: '/svg/pdf.svg' },
];

function Links() {
	const content = () => {
		return (
			<>
				<div className={styles.listItemContainer}>
					{LINKS.map((link) => {
						const row = (
							<>
								<div className={styles.listItemName}>
									<Image
										src={link.icon}
										unoptimized
										alt=""
										width={18}
										height={18}
									></Image>
									<p>{link.name}</p>
								</div>
								<p className={styles.listItemDateModified}>
									24/11/2026 12:00
								</p>
								<p className={styles.listItemType}>Shortcut</p>
								<p className={styles.listItemSize}>1 KB</p>
							</>
						);
						return link.href ? (
							<Link
								key={link.name}
								href={link.href}
								className={styles.listItem}
								target="_blank"
								rel="noopener noreferrer"
							>
								{row}
							</Link>
						) : (
							<div key={link.name} className={styles.listItem}>
								{row}
							</div>
						);
					})}
				</div>
			</>
		);
	};
	return (
		<FileExplorer
			icon="folder"
			folder="Links"
			topNav={true}
			itemCount={LINKS.length}
			component={content()}
		/>
	);
}

export default Links;

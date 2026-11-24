import Image from 'next/image';
import Link from 'next/link';
import MobileView from '../../../../components/mobile/MobileView';
import mobile from '../../../../components/mobile/Mobile.module.css';
import FileExplorer from '../../../../components/windows/FileExplorer/FileExplorer';
import styles from '../../../../styles/utils/List.module.css';
import { LINKS, pageMetadata } from '../../../../lib/metadata';

export const metadata = pageMetadata({
	title: 'Links',
	description:
		'Where to find me: GitHub, LinkedIn, Discord, email and my CV.',
	path: '/explorer/links',
});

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
		<>
			<MobileView path="/explorer/links" title="Links">
				<ul className={mobile.list}>
					{LINKS.map((item) => (
						<li key={item.href}>
							<a
								className={mobile.row}
								href={item.href}
								target="_blank"
								rel="noopener noreferrer"
							>
								<Image
									src={item.icon}
									alt=""
									width={22}
									height={22}
								/>
								{item.name}
							</a>
						</li>
					))}
				</ul>
			</MobileView>
			<FileExplorer
				icon="folder"
				folder="Links"
				topNav={true}
				itemCount={LINKS.length}
				component={content()}
			/>
		</>
	);
}

export default Links;

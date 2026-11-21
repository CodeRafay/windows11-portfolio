import Image from 'next/image';
import FileExplorer from '../../../../components/windows/FileExplorer/FileExplorer';
import styles from '../../../../styles/utils/List.module.css';
import { pageMetadata } from '../../../../lib/metadata';

export const metadata = pageMetadata({
	title: 'Tools',
	description:
		'The desktop tools I use daily for development, APIs, databases and automation.',
	path: '/explorer/tools',
});

const TOOLS = [
	{
		name: 'Visual Studio Code',
		icon: 'visualstudiocode',
		modified: '24/11/2026 09:00',
	},
	{ name: 'Claude', icon: 'claude', modified: '24/11/2026 09:00' },
	{
		name: 'GitHub Desktop',
		icon: 'githubdesktop',
		modified: '24/11/2026 09:00',
	},
	{ name: 'Postman', icon: 'postman', modified: '24/11/2026 09:00' },
	{ name: 'DataGrip', icon: 'datagrip', modified: '24/11/2026 09:00' },
	{ name: 'FileZilla', icon: 'filezilla', modified: '24/11/2026 09:00' },
];

function Tools() {
	const content = () => {
		return (
			<>
				<div className={styles.listItemContainer}>
					{TOOLS.map((tool) => (
						<div key={tool.name} className={styles.listItem}>
							<div className={styles.listItemName}>
								<Image
									src={`/icons/${tool.icon}/${tool.icon}.png`}
									alt="icon"
									width={16}
									height={16}
								></Image>
								<p>{tool.name}</p>
							</div>
							<p className={styles.listItemDateModified}>
								{tool.modified}
							</p>
							<p className={styles.listItemType}>Shortcut</p>
							<p className={styles.listItemSize}>1 KB</p>
						</div>
					))}
				</div>
			</>
		);
	};
	return (
		<FileExplorer
			icon="folder"
			folder="Tools"
			topNav={true}
			itemCount={TOOLS.length}
			component={content()}
		/>
	);
}

export default Tools;

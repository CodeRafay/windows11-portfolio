import Image from 'next/image';
import type { ReactNode } from 'react';
import {
	SiDocker,
	SiGit,
	SiHuggingface,
	SiJupyter,
	SiMongodb,
	SiStreamlit,
	SiSupabase,
	SiVercel,
} from 'react-icons/si';
import MobileView from '../../../../components/mobile/MobileView';
import mobile from '../../../../components/mobile/Mobile.module.css';
import FileExplorer from '../../../../components/windows/FileExplorer/FileExplorer';
import styles from '../../../../styles/utils/List.module.css';
import { pageMetadata } from '../../../../lib/metadata';

export const metadata = pageMetadata({
	title: 'Tools',
	description:
		'The tools I use daily for development, notebooks, databases and deployment.',
	path: '/explorer/tools',
});

const png = (icon: string) => (
	// Full size: View › Large icons scales it up.
	<Image
		src={`/icons/${icon}/${icon}.png`}
		alt=""
		width={16}
		height={16}
		unoptimized
	/>
);

// Picked from the stacks and hosts used across my projects (lib/projects.ts).
const TOOLS: { name: string; icon: ReactNode }[] = [
	{ name: 'Visual Studio Code', icon: png('visualstudiocode') },
	{ name: 'Claude', icon: png('claude') },
	{ name: 'Git', icon: <SiGit color="#f05032" /> },
	{ name: 'Docker', icon: <SiDocker color="#2496ed" /> },
	{ name: 'Jupyter', icon: <SiJupyter color="#f37626" /> },
	{ name: 'Postman', icon: png('postman') },
	{ name: 'MongoDB Compass', icon: <SiMongodb color="#47a248" /> },
	{ name: 'Supabase', icon: <SiSupabase color="#3ecf8e" /> },
	{ name: 'Hugging Face', icon: <SiHuggingface color="#ffd21e" /> },
	{ name: 'Streamlit', icon: <SiStreamlit color="#ff4b4b" /> },
	{ name: 'Vercel', icon: <SiVercel color="#fff" /> },
];

function Tools() {
	const content = () => {
		return (
			<>
				<div className={styles.listItemContainer}>
					{TOOLS.map((tool) => (
						<div key={tool.name} className={styles.listItem}>
							<div className={styles.listItemName}>
								{tool.icon}
								<p>{tool.name}</p>
							</div>
							<p className={styles.listItemDateModified}>
								24/11/2026 09:00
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
		<>
			<MobileView path="/explorer/tools" title="Tools I use">
				<ul className={mobile.list}>
					{TOOLS.map((tool) => (
						<li key={tool.name} className={mobile.row}>
							{tool.icon}
							{tool.name}
						</li>
					))}
				</ul>
			</MobileView>
			<FileExplorer
				icon="folder"
				folder="Tools"
				topNav={true}
				itemCount={TOOLS.length}
				component={content()}
			/>
		</>
	);
}

export default Tools;

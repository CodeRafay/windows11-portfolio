import Image from 'next/image';
import Link from 'next/link';
import MobileView from '../../../../components/mobile/MobileView';
import mobile from '../../../../components/mobile/Mobile.module.css';
import FileExplorer from '../../../../components/windows/FileExplorer/FileExplorer';
import styles from '../../../../styles/utils/List.module.css';
import type { ProjectType } from '../../../../types';
import { GITHUB_USER, pageMetadata } from '../../../../lib/metadata';
import { HIDDEN_REPOS } from '../../../../lib/projects';

export const metadata = pageMetadata({
	title: 'Projects',
	description:
		"Too lazy to go to my GitHub page? Here's a list of my open source projects. No forks, no private repos, only my public repos.",
	path: '/explorer/projects',
});

// GitHub allows 60 unauthenticated requests an hour per IP.
export const revalidate = 3600;

async function Projects() {
	const data = await getProjects();

	const content = () => {
		const getDate = (date: string) => {
			const dateString = new Date(date).toLocaleDateString('en-GB', {
				year: 'numeric',
				month: '2-digit',
				day: '2-digit',
				hour: '2-digit',
				minute: '2-digit',
				timeZone: 'UTC',
			});
			return dateString.replace(',', '');
		};

		const formatSize = (size: number) => {
			if (size > 1024) {
				return `${(size / 1024).toFixed(2)} MB`;
			}
			return `${size} KB`;
		};

		return (
			<>
				<div className={styles.listItemContainer}>
					{data.map((project) => (
						<Link
							href={project.html_url}
							className={styles.listItem}
							key={project.id}
							target="_blank"
							rel="noopener noreferrer"
						>
							<div className={styles.listItemName}>
								<Image
									src="/svg/github.svg"
									unoptimized
									alt=""
									width={16}
									height={16}
								></Image>
								<p>{project.name}</p>
							</div>
							<p
								className={styles.listItemDateModified}
								data-sort={Date.parse(project.updated_at)}
							>
								{getDate(project.updated_at)}
							</p>
							<p className={styles.listItemType}>Shortcut</p>
							<p className={styles.listItemSize}>
								{formatSize(project.size)}
							</p>
						</Link>
					))}
				</div>
			</>
		);
	};
	return (
		<>
			<MobileView path="/explorer/projects" title="GitHub repositories">
				<ul className={mobile.list}>
					{data.map((item) => (
						<li key={item.html_url}>
							<a
								className={mobile.row}
								href={item.html_url}
								target="_blank"
								rel="noopener noreferrer"
							>
								<Image
									src="/svg/github.svg"
									alt=""
									width={20}
									height={20}
									unoptimized
								/>
								{item.name}
								<small>{item.updated_at.slice(0, 10)}</small>
							</a>
						</li>
					))}
				</ul>
			</MobileView>
			<FileExplorer
				icon="folder"
				folder="Projects"
				// Falsy lets FileExplorer render its own
				// "This folder is empty." message.
				component={data.length ? content() : undefined}
				topNav={true}
				itemCount={data.length}
			/>
		</>
	);
}

async function getProjects(): Promise<ProjectType[]> {
	// The default page size is 30, which would silently drop repos.
	const res = await fetch(
		`https://api.github.com/users/${GITHUB_USER}/repos?per_page=100`,
	);
	const json = await res.json();

	// GitHub answers with an object (not an array) when rate-limited.
	const repos: ProjectType[] = Array.isArray(json) ? json : [];

	// Newest first, by the same date shown in the "Date modified" column.
	const data = repos
		.filter(
			(project: ProjectType) =>
				project.fork === false &&
				project.full_name !== `${GITHUB_USER}/${GITHUB_USER}` &&
				!HIDDEN_REPOS.some(
					(name) => name.toLowerCase() === project.name.toLowerCase(),
				),
		)
		.sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))
		// GitHub returns ~100 fields per repo; keep only what the page uses.
		.map(({ fork, full_name, id, html_url, name, updated_at, size }) => ({
			fork,
			full_name,
			id,
			html_url,
			name,
			updated_at,
			size,
		}));

	return data;
}

export default Projects;

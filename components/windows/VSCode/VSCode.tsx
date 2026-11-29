'use client';

import Image from 'next/image';
import { useState } from 'react';
import { usePendingItem } from '../../../hooks/useWindowManager';
import {
	VscAccount,
	VscBell,
	VscChevronDown,
	VscChevronRight,
	VscClose,
	VscDebugAlt,
	VscExtensions,
	VscFiles,
	VscGithub,
	VscLinkExternal,
	VscSearch,
	VscSettingsGear,
	VscSourceControl,
} from 'react-icons/vsc';
import {
	PROJECT_FOLDERS,
	PROJECTS,
	repoUrl,
	type Project,
} from '../../../lib/projects';
import { WINDOWS } from '../../../lib/windows';
import { useWindowStore } from '../../../store/windows';
import DraggableWindow from '../../utils/DraggableWindow/DraggableWindow';
import styles from './VSCode.module.css';

// Badge text, colour and status-bar language per file extension.
const FILE_TYPES: Record<string, [string, string, string]> = {
	py: ['PY', '#4b8bbe', 'Python'],
	ipynb: ['NB', '#f37626', 'Jupyter'],
	ts: ['TS', '#3178c6', 'TypeScript'],
	tsx: ['TSX', '#3178c6', 'TypeScript React'],
	js: ['JS', '#e5c907', 'JavaScript'],
	jsx: ['JSX', '#e5c907', 'JavaScript React'],
	html: ['<>', '#e34c26', 'HTML'],
	ejs: ['EJS', '#b4ca65', 'EJS'],
	asm: ['ASM', '#a074c4', 'Assembly'],
	cpp: ['C++', '#f34b7d', 'C++'],
	cs: ['C#', '#68217a', 'C#'],
	R: ['R', '#198ce7', 'R'],
	y: ['Y', '#c9a26d', 'Yacc'],
};

const fileType = (file: string) =>
	FILE_TYPES[file.split('.').pop() ?? ''] ?? ['TXT', '#999', 'Plain Text'];

function FileBadge({ file }: { file: string }) {
	const [label, color] = fileType(file);
	return (
		<span className={styles.badge} style={{ color }}>
			{label}
		</span>
	);
}

function Preview({ project }: { project: Project }) {
	const [label, color] = fileType(project.file);
	return project.image ? (
		<div className={styles.shot}>
			<Image
				src={`/images/projects/${project.image}`}
				alt={`Screenshot of ${project.name}`}
				fill
				sizes="560px"
				style={{ objectFit: 'cover', objectPosition: 'top' }}
			/>
		</div>
	) : (
		// No live demo to screenshot: a generated card instead.
		<div className={styles.card} style={{ borderColor: color }}>
			<span className={styles.cardBadge} style={{ color }}>
				{label}
			</span>
			<p className={styles.cardRepo}>{project.repo}</p>
			<p className={styles.cardStack}>{project.stack.join(' · ')}</p>
		</div>
	);
}

function Editor({ project }: { project: Project }) {
	const folder = PROJECT_FOLDERS.find((f) => f.id === project.folder);
	const code: [string, string][] = [
		['name', `"${project.name}"`],
		['year', String(project.year)],
		['stack', `[${project.stack.map((s) => `"${s}"`).join(', ')}]`],
	];

	return (
		<div className={styles.editorScroll}>
			<p className={styles.breadcrumb}>
				projects <VscChevronRight /> {folder?.name} <VscChevronRight />{' '}
				{project.file}
			</p>
			<pre className={styles.code}>
				<span className={styles.ln}>1</span>
				<span className={styles.kw}>export const</span>{' '}
				<span className={styles.var}>project</span> = {'{\n'}
				{code.map(([key, value], i) => (
					<span key={key}>
						<span className={styles.ln}>{i + 2}</span>
						{'  '}
						<span className={styles.prop}>{key}</span>:{' '}
						<span className={styles.str}>{value}</span>,{'\n'}
					</span>
				))}
				<span className={styles.ln}>{code.length + 2}</span>
				{'};'}
			</pre>

			<article className={styles.preview}>
				<Preview project={project} />
				<h2>{project.name}</h2>
				<p className={styles.summary}>{project.summary}</p>
				{project.highlights && (
					<ul className={styles.highlights}>
						{project.highlights.map((h) => (
							<li key={h}>{h}</li>
						))}
					</ul>
				)}
				<div className={styles.chips}>
					{project.stack.map((s) => (
						<span key={s}>{s}</span>
					))}
				</div>
				<div className={styles.actions}>
					{project.live && (
						<a
							href={project.live}
							target="_blank"
							rel="noopener noreferrer"
							className={styles.primary}
						>
							<VscLinkExternal /> Open live demo
						</a>
					)}
					<a
						href={repoUrl(project.repo)}
						target="_blank"
						rel="noopener noreferrer"
					>
						<VscGithub /> View source
					</a>
				</div>
			</article>
		</div>
	);
}

function Workspace() {
	const [tabs, setTabs] = useState<string[]>([PROJECTS[0].file]);
	const [active, setActive] = useState(PROJECTS[0].file);
	const [collapsed, setCollapsed] = useState<string[]>([]);
	const project = PROJECTS.find((p) => p.file === active);

	const openFile = (file: string) => {
		if (!tabs.includes(file)) setTabs([...tabs, file]);
		setActive(file);
	};

	const closeTab = (file: string) => {
		const index = tabs.indexOf(file);
		const next = tabs.filter((t) => t !== file);
		setTabs(next);
		if (active === file)
			setActive(next[Math.min(index, next.length - 1)] ?? '');
	};

	usePendingItem('vscode', openFile);

	const toggleFolder = (id: string) =>
		setCollapsed((c) =>
			c.includes(id) ? c.filter((x) => x !== id) : [...c, id],
		);

	return (
		<div className={styles.app}>
			<nav className={styles.activity} aria-label="Activity bar">
				<VscFiles className={styles.activityActive} />
				<VscSearch />
				<VscSourceControl />
				<VscDebugAlt />
				<VscExtensions />
				<span className={styles.spacer} />
				<VscAccount />
				<VscSettingsGear />
			</nav>

			<aside className={styles.sidebar}>
				<p className={styles.sidebarTitle}>Explorer</p>
				<p className={styles.root}>
					<VscChevronDown /> PROJECTS
					<span className={styles.count}>{PROJECTS.length}</span>
				</p>
				{PROJECT_FOLDERS.map((folder) => {
					const files = PROJECTS.filter(
						(p) => p.folder === folder.id,
					);
					const open = !collapsed.includes(folder.id);
					return (
						<div key={folder.id}>
							<button
								type="button"
								className={styles.folder}
								onClick={() => toggleFolder(folder.id)}
								aria-expanded={open}
							>
								{open ? (
									<VscChevronDown />
								) : (
									<VscChevronRight />
								)}
								{folder.name}
							</button>
							{open &&
								files.map((p) => (
									<button
										type="button"
										key={p.file}
										className={`${styles.file} ${active === p.file ? styles.fileActive : ''}`}
										onClick={() => openFile(p.file)}
										title={p.name}
									>
										<FileBadge file={p.file} />
										<span className={styles.fileName}>
											{p.file}
										</span>
										{p.live && (
											<span
												className={styles.liveDot}
												title="Has a live demo"
											/>
										)}
									</button>
								))}
						</div>
					);
				})}
			</aside>

			<section className={styles.editor}>
				<div className={styles.tabs} role="tablist">
					{tabs.map((file) => (
						<div
							key={file}
							role="tab"
							aria-selected={active === file}
							className={`${styles.tab} ${active === file ? styles.tabActive : ''}`}
							onClick={() => setActive(file)}
						>
							<FileBadge file={file} />
							{file}
							<button
								type="button"
								aria-label={`Close ${file}`}
								onClick={(e) => {
									e.stopPropagation();
									closeTab(file);
								}}
							>
								<VscClose />
							</button>
						</div>
					))}
				</div>
				{project ? (
					<Editor key={project.file} project={project} />
				) : (
					<div className={styles.empty}>
						<Image
							src={WINDOWS.vscode.icon}
							alt=""
							width={96}
							height={96}
						/>
						<p>Open a project from the explorer</p>
					</div>
				)}
			</section>

			<footer className={styles.statusbar}>
				<span>
					<VscSourceControl /> main
				</span>
				<span>{PROJECTS.length} projects</span>
				<span className={styles.spacer} />
				{project && <span>{fileType(project.file)[2]}</span>}
				<span>UTF-8</span>
				<VscBell />
			</footer>
		</div>
	);
}

function VSCode() {
	// Keyed on the window session so a relaunch starts with fresh tabs.
	const session = useWindowStore((s) => s.windows.vscode.session);
	return (
		<DraggableWindow
			windowId="vscode"
			topTitle="projects - Visual Studio Code"
			topIcon={
				<Image
					src={WINDOWS.vscode.icon}
					alt="ico"
					width={18}
					height={18}
				/>
			}
		>
			<Workspace key={session} />
		</DraggableWindow>
	);
}

export default VSCode;

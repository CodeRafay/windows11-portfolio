import Image from 'next/image';
import MobileView from '../../../components/mobile/MobileView';
import styles from '../../../components/mobile/Mobile.module.css';
import VSCode from '../../../components/windows/VSCode/VSCode';
import { pageMetadata } from '../../../lib/metadata';
import { PROJECT_FOLDERS, PROJECTS, repoUrl } from '../../../lib/projects';

export const metadata = pageMetadata({
	title: 'Projects',
	description:
		'Everything I have built, opened in VS Code: AI/ML, computer vision, full stack, security and systems projects with live demos and source.',
	path: '/vscode',
});

export default function VSCodePage() {
	return (
		<>
			<MobileView path="/vscode" title="Projects">
				{PROJECT_FOLDERS.map((folder) => (
					<section key={folder.id}>
						<h2 className={styles.section}>
							{folder.name.replaceAll('-', ' ')}
						</h2>
						{PROJECTS.filter((p) => p.folder === folder.id).map(
							(p) => (
								<article key={p.file} className={styles.card}>
									{p.image && (
										<Image
											className={styles.shot}
											src={`/images/projects/${p.image}`}
											alt={`Screenshot of ${p.name}`}
											width={960}
											height={600}
											sizes="(max-width: 880px) 100vw, 1px"
										/>
									)}
									<h3>{p.name}</h3>
									<p className={styles.meta}>{p.year}</p>
									<p>{p.summary}</p>
									{p.highlights && (
										<ul>
											{p.highlights.map((h) => (
												<li key={h}>{h}</li>
											))}
										</ul>
									)}
									<div className={styles.chips}>
										{p.stack.map((s) => (
											<span key={s}>{s}</span>
										))}
									</div>
									<div className={styles.links}>
										{p.live && (
											<a
												href={p.live}
												target="_blank"
												rel="noopener noreferrer"
											>
												Live demo
											</a>
										)}
										<a
											href={repoUrl(p.repo)}
											target="_blank"
											rel="noopener noreferrer"
										>
											Source code
										</a>
									</div>
								</article>
							),
						)}
					</section>
				))}
			</MobileView>
			<VSCode />
		</>
	);
}

import { EVENTS_NEWEST_FIRST, formatRange } from '../../lib/experience';
import { LINKS, OWNER, SITE_URL, SUMMARY } from '../../lib/metadata';
import { PROJECTS, repoUrl } from '../../lib/projects';

export const dynamic = 'force-static';

// A plain-text summary for AI assistants and answer engines (llmstxt.org),
// built from the same data as the site so it never goes stale.
export function GET() {
	const text = `# ${OWNER}

> ${SUMMARY}

The site is a Windows 11 style desktop. Every section is also a plain page:

- [About me](${SITE_URL}/notepad/about): background, education, experience, skills and contact
- [Projects](${SITE_URL}/vscode): ${PROJECTS.length} projects with summaries, stacks, live demos and source
- [Experience](${SITE_URL}/calendar): work, teaching, education and leadership timeline
- [Contact](${SITE_URL}/mail): email and profiles

## Experience

${EVENTS_NEWEST_FIRST.map((e) => `- ${e.title}, ${e.org} (${formatRange(e)})`).join('\n')}

## Projects

${PROJECTS.map(
	(p) =>
		`- [${p.name}](${repoUrl(p.repo)}) (${p.year}): ${p.summary}${p.live ? ` Live: ${p.live}` : ''}`,
).join('\n')}

## Links

${LINKS.map((l) => `- [${l.name}](${l.href})`).join('\n')}
`;
	return new Response(text, {
		headers: { 'Content-Type': 'text/plain; charset=utf-8' },
	});
}

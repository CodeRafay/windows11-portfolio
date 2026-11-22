import VSCode from '../../../components/windows/VSCode/VSCode';
import { pageMetadata } from '../../../lib/metadata';

export const metadata = pageMetadata({
	title: 'Projects',
	description:
		'Everything I have built, opened in VS Code: AI/ML, computer vision, full stack, security and systems projects with live demos and source.',
	path: '/vscode',
});

export default function VSCodePage() {
	return <VSCode />;
}

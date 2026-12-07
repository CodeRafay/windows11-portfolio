import FileExplorer from '../../../../../components/windows/FileExplorer/FileExplorer';
import { DRIVES } from '../../../../../lib/explorer';
import { pageMetadata } from '../../../../../lib/metadata';

type Props = { params: Promise<{ drive: string }> };

// Only C: and D: exist; any other letter gets the 404 page.
export const dynamicParams = false;

export const generateStaticParams = () =>
	DRIVES.map((d) => ({ drive: d.href.split('/').pop()! }));

const driveFor = (letter: string) =>
	DRIVES.find((d) => d.href.endsWith(`/${letter}`))!;

export async function generateMetadata({ params }: Props) {
	const drive = driveFor((await params).drive);
	return pageMetadata({
		title: drive.label,
		description: `The ${drive.label} drive. Nothing to see here.`,
		path: drive.href,
	});
}

export default async function Drive({ params }: Props) {
	const drive = driveFor((await params).drive);
	return <FileExplorer folder={drive.label} topNav={true} icon={drive.icon} />;
}

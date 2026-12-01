import MobileView from '../../../../components/mobile/MobileView';
import mobile from '../../../../components/mobile/Mobile.module.css';
import Notepad from '../../../../components/windows/Notepad/Notepad';
import { aboutText } from '../../../../lib/about';
import { OWNER, pageMetadata, ROLE } from '../../../../lib/metadata';

export const metadata = pageMetadata({
	title: 'About me',
	description: `About ${OWNER}: ${ROLE}, FAST NUCES computer science graduate, experience, skills, certifications and how to reach me.`,
	path: '/notepad/about',
});

// Age is computed on the server, so rebuild daily to keep it current.
export const revalidate = 86400;

function About() {
	const text = aboutText();
	return (
		<>
			<MobileView path="/notepad/about" title={`About ${OWNER}`}>
				<p className={mobile.prose}>{text}</p>
			</MobileView>
			<Notepad fileName="About me.txt" initialText={text} />
		</>
	);
}

export default About;

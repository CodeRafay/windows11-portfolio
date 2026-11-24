import MobileView from '../../../../components/mobile/MobileView';
import mobile from '../../../../components/mobile/Mobile.module.css';
import Notepad from '../../../../components/windows/Notepad/Notepad';
import {
	DISCORD_USERNAME,
	EMAIL,
	GITHUB_USER,
	LINKEDIN_URL,
	OWNER,
	pageMetadata,
	ROLE,
} from '../../../../lib/metadata';

export const metadata = pageMetadata({
	title: 'About me',
	description: `About ${OWNER}: ${ROLE}, FAST NUCES computer science graduate, experience, skills, certifications and how to reach me.`,
	path: '/notepad/about',
});

// Age is computed on the server, so rebuild daily to keep it current.
export const revalidate = 86400;

const BIRTH_DATE = new Date(2006, 3, 8); // April 8, 2006

function getAge(today = new Date()) {
	let age = today.getFullYear() - BIRTH_DATE.getFullYear();
	const beforeBirthday =
		today.getMonth() < BIRTH_DATE.getMonth() ||
		(today.getMonth() === BIRTH_DATE.getMonth() &&
			today.getDate() < BIRTH_DATE.getDate());
	return beforeBirthday ? age - 1 : age;
}

const aboutText = () => `Hi, I'm ${OWNER} 👋

I'm a ${getAge()}-year-old Full Stack & Automation Engineer. I graduated cum laude from FAST NUCES in June 2026 with a BS in Computer Science (CGPA 3.68).

My work spans full stack development (React, Next.js, Node.js, Flask, FastAPI), AI/ML and computer vision (PyTorch, OpenCV, YOLOv8, RAG pipelines) and infrastructure (SLURM, Docker, Prometheus). Longer term I want to move toward research in computer vision and applied machine learning, and pursue graduate studies.

EXPERIENCE
Aug 2026 - now     Full Stack & Automation Engineer, TheBrandSpur
                   APIs, integrations, KPI dashboards and AI-powered automation for supply-chain operations.
Sep - Nov 2025     AI Conversation Designer (freelance), Turing (remote)
Jul - Aug 2025     AI-First Web Development Intern, Nexium Global Ltd (remote)
2023 - 2026        Teaching Assistant, FAST NUCES: PF, OOP, Linear Algebra, Software Design, Database Systems

EDUCATION
2022 - 2026        BS Computer Science, FAST NUCES: Cum Laude, CGPA 3.68
                   Dean's List Fall '22 - Fall '25, Silver Medal (Fall '22)

CERTIFICATIONS
IBM: Python for AI & Data Science
Google: Cybersecurity, Project Management, Data Analytics, IT Support

LEADERSHIP
TEDxFAST: Event Lead, Daira '25; Management, Daira & Job Fair '23 - '25

SELECTED WORK
- HPC-Slurm-Hex: browser GUI for SLURM clusters with Ansible provisioning, RBAC and Prometheus/Grafana monitoring
- Veritas Forensics: image forgery inspector running 13 computer-vision techniques
- Self-Correcting RAG: LLM-graded retrieval with web-search fallback
- img2md: document photos to Markdown with Qwen2-VL + QLoRA
- Ephemeral P2P Chat: browser-to-browser WebRTC chat, no database
- Urdu2Roman: Urdu to Roman Urdu transliteration with a custom BPE tokenizer and BiLSTM
Open the Projects folder for all my repositories.

CONTACT
Open to full-time roles, onsite or remote.
Email: ${EMAIL}
LinkedIn: ${LINKEDIN_URL}
Discord: ${DISCORD_USERNAME}
GitHub: https://github.com/${GITHUB_USER}`;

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

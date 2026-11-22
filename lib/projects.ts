import { GITHUB_USER } from './metadata';

export type ProjectFolder = {
	id: string;
	name: string;
};

export type Project = {
	/** Shown as the file name in the VS Code explorer. */
	file: string;
	folder: string;
	name: string;
	year: number;
	summary: string;
	highlights?: string[];
	stack: string[];
	/** Repo path; defaults to the owner's account when no slash is given. */
	repo: string;
	live?: string;
	/** Screenshot in /public/images/projects; projects without one get a generated card. */
	image?: string;
};

export const PROJECT_FOLDERS: ProjectFolder[] = [
	{ id: 'ai', name: 'ai-and-ml' },
	{ id: 'vision', name: 'image-processing' },
	{ id: 'web', name: 'web-and-full-stack' },
	{ id: 'security', name: 'security' },
	{ id: 'systems', name: 'systems-and-tools' },
];

export const repoUrl = (repo: string) =>
	`https://github.com/${repo.includes('/') ? repo : `${GITHUB_USER}/${repo}`}`;

export const PROJECTS: Project[] = [
	// AI & ML
	{
		file: 'veritas.py',
		folder: 'ai',
		name: 'Veritas Forensics',
		year: 2025,
		summary:
			'A forensic inspector for suspect images. It runs 13 computer-vision techniques and shows the evidence from each, leaving the verdict to the analyst instead of a black-box real-or-fake score. My most-starred repo.',
		highlights: [
			'Error Level Analysis, Splicebuster noise analysis, double-JPEG and JPEG ghosts',
			'PRNU camera fingerprinting, copy-move, resampling and FFT/DCT analysis',
			'LSB steganalysis, EXIF metadata and C2PA checks',
			'Every test reports what it measured and its limits',
		],
		stack: ['Python', 'OpenCV', 'Streamlit'],
		repo: 'Forensic-Image-Analysis-Toolkit',
		live: 'https://veritas-forensics.streamlit.app',
		image: 'veritas.webp',
	},
	{
		file: 'deepfake-detect.py',
		folder: 'ai',
		name: 'Deepfake Detect',
		year: 2025,
		summary:
			'An open-source face deepfake detector for images and videos. A CLIP ViT-L/14 with tuned LayerNorms and self-blended-image training scores 0.914 AUC on the unseen Celeb-DF v2 benchmark.',
		highlights: [
			'pip-installable CLI and Python API',
			'Free Kaggle training and versioned models on Hugging Face',
			'An honest guide to how detectors fool their own authors',
		],
		stack: ['PyTorch', 'CLIP ViT-L/14', 'Hugging Face'],
		repo: 'deepfake-detect',
		live: 'https://huggingface.co/spaces/CodeRafay/deepfake-detect',
	},
	{
		file: 'realtime-object-detection.js',
		folder: 'ai',
		name: 'Real-Time Object Detection',
		year: 2025,
		summary:
			'Real-time object detection that runs entirely in the browser: no server, no uploads, no install. Everything stays on the device.',
		highlights: [
			'YOLO26 on WebGPU through ONNX Runtime Web',
			'ByteTrack-style object tracking, video upload and 3 quality modes',
			'Open-vocabulary YOLOE for 268 everyday objects',
		],
		stack: ['React', 'YOLO', 'ONNX Runtime Web', 'WebGPU'],
		repo: 'realtime-object-detection',
		live: 'https://webgpu-object-detection.vercel.app',
		image: 'realtime-object-detection.webp',
	},
	{
		file: 'img2md.ipynb',
		folder: 'ai',
		name: 'img2md',
		year: 2026,
		summary:
			'Turns photos of documents into clean Markdown. Qwen2-VL is fine-tuned with QLoRA; the base model is pulled from Hugging Face at runtime and only the small adapter weights ship with the app.',
		stack: ['Qwen2-VL', 'QLoRA', 'PyTorch', 'Streamlit'],
		repo: 'vlm-img2md-qlora',
		live: 'https://img2md.streamlit.app',
		image: 'img2md.webp',
	},
	{
		file: 'self-correcting-rag.py',
		folder: 'ai',
		name: 'Self-Correcting RAG',
		year: 2026,
		summary:
			'Retrieves context from PDFs, has an LLM grade each chunk for relevance, and falls back to web search when retrieval is weak, so answers stay grounded in sources instead of hallucinated.',
		stack: ['FastAPI', 'React', 'LangGraph', 'Pinecone', 'Hugging Face'],
		repo: 'Self-Correcting-RAG',
	},
	{
		file: 'ddpm-faces.py',
		folder: 'ai',
		name: 'DDPM Face Generator',
		year: 2026,
		summary:
			'A denoising diffusion model trained from scratch in pure PyTorch to generate and reconstruct 256×256 faces from CelebA-HQ, with no pretrained diffusion library.',
		highlights: [
			'Custom U-Net with GroupNorm, ResBlocks and bottleneck self-attention',
			'EMA weights, mixed precision and dual-GPU training',
			'Evaluated with PSNR and SSIM',
		],
		stack: ['PyTorch', 'Diffusion', 'Kaggle'],
		repo: 'DDPM-Face-Generator-Reconstructor',
	},
	{
		file: 'mae-reconstruction.ipynb',
		folder: 'ai',
		name: 'MAE Reconstruction',
		year: 2026,
		summary:
			'A ViT masked autoencoder trained from scratch on TinyImageNet (224px, 0.75 mask ratio) that rebuilds images from a quarter of their patches.',
		stack: ['PyTorch', 'Vision Transformer', 'Hugging Face', 'Streamlit'],
		repo: 'masked-autoencoder-image-reconstruction',
		live: 'https://mae-image-reconstruct.streamlit.app',
		image: 'mae-reconstruction.webp',
	},
	{
		file: 'smart-captions.ipynb',
		folder: 'ai',
		name: 'Smart Captions',
		year: 2026,
		summary:
			'An image captioning model: ResNet50 encoder and 2-layer LSTM decoder trained on Flickr30k (31,783 images), evaluated with BLEU, METEOR and ROUGE.',
		stack: ['PyTorch', 'ResNet50', 'LSTM', 'Streamlit'],
		repo: 'image-captioning-seq2seq',
		live: 'https://smartcaptions.streamlit.app',
		image: 'smart-captions.webp',
	},
	{
		file: 'urdu2roman.py',
		folder: 'ai',
		name: 'Urdu2Roman',
		year: 2025,
		summary:
			'Transliterates Urdu script into Roman Urdu with a BPE tokenizer written from scratch and a BiLSTM encoder with an LSTM decoder, evaluated with BLEU and CER.',
		stack: ['PyTorch', 'Custom BPE', 'Seq2Seq', 'Streamlit'],
		repo: 'urdu2roman-transliterator',
	},
	{
		file: 'wordhunt.py',
		folder: 'ai',
		name: 'WordHunt',
		year: 2026,
		summary:
			'A semantic word-guessing game: guess the daily word and get ranked feedback across 50,000 English words using sentence embeddings and FAISS vector search.',
		stack: ['Python', 'Sentence Embeddings', 'FAISS', 'Streamlit'],
		repo: 'wordHunt',
		live: 'https://wordhunt.streamlit.app',
		image: 'wordhunt.webp',
	},
	{
		file: 'ai-search-logic.ipynb',
		folder: 'ai',
		name: 'AI Search & Logic',
		year: 2025,
		summary:
			'Classic AI techniques in four projects: housing price prediction, Sudoku solvers in propositional and first-order logic, A* maze escape, and traffic-signal optimisation as a constraint satisfaction problem.',
		stack: ['Python', 'A*', 'CSP', 'Logic'],
		repo: 'ai-search-logic-projects',
	},

	// Image processing
	{
		file: 'noiselab.py',
		folder: 'vision',
		name: 'NoiseLab',
		year: 2025,
		summary:
			'An interactive app for exploring image noise: identify it, remove it with real-time filters, or add it in a controlled way, with theory modules and downloadable PDF summaries.',
		stack: ['Python', 'OpenCV', 'Streamlit'],
		repo: 'NoiseLab',
		live: 'https://noiselabs.streamlit.app',
		image: 'noiselab.webp',
	},
	{
		file: 'spatial-filtering.ipynb',
		folder: 'vision',
		name: 'Spatial Filtering',
		year: 2025,
		summary:
			'Smoothing (mean, median, mode) and sharpening (Sobel, Laplacian) filters side by side, showing noise reduction, edge detection and detail enhancement.',
		stack: ['Python', 'OpenCV', 'Streamlit'],
		repo: 'Spatial-Filtering-Image-Processing',
		live: 'https://spatial-filtering-image-processing.streamlit.app',
		image: 'spatial-filtering.webp',
	},
	{
		file: 'xray-enhancement.ipynb',
		folder: 'vision',
		name: 'X-ray Enhancement',
		year: 2025,
		summary:
			'X-ray preprocessing with gamma correction, histogram equalisation and contrast stretching to make medical images easier to read.',
		stack: ['Python', 'OpenCV', 'Streamlit'],
		repo: 'xray-image-enhancement',
		live: 'https://xray-image-enhancement.streamlit.app',
		image: 'xray-enhancement.webp',
	},

	// Web & full stack
	{
		file: 'quran-reader.tsx',
		folder: 'web',
		name: 'Quran Reader',
		year: 2026,
		summary:
			'A free online Quran reader with the Madinah mushaf, the 13-line colour-coded Tajweed Quran, and Urdu tafseer. Search surahs, jump to one, and resume where you left off.',
		highlights: [
			'Pages load one at a time, so it stays fast on mobile',
			'Built on PDF.js',
		],
		stack: ['Next.js', 'TypeScript', 'PDF.js'],
		repo: 'quran-reader',
		live: 'https://alquran-reader.vercel.app',
		image: 'quran-reader.webp',
	},
	{
		file: 'encrypted-chat.ts',
		folder: 'web',
		name: 'Encrypted Private Chat',
		year: 2026,
		summary:
			'End-to-end encrypted 1-to-1 chat in the browser with no sign-up and no message storage. Create a room, share the link, chat.',
		highlights: [
			'AES-GCM keys live in the URL fragment, so the relay only ever sees ciphertext',
			'Cloudflare Workers and Durable Objects relay',
		],
		stack: ['Next.js', 'TypeScript', 'Web Crypto', 'Cloudflare Workers'],
		repo: 'encrypted-private-chat',
		live: 'https://encrypted-private-chat.vercel.app',
		image: 'encrypted-chat.webp',
	},
	{
		file: 'feedia.js',
		folder: 'web',
		name: 'Feedia',
		year: 2025,
		summary:
			'A food-redistribution platform: restaurants and individuals list surplus food, pickup services move it to drop-off points, and charities collect it, with role-based workflows for each.',
		stack: ['MongoDB', 'Express', 'React', 'Node.js'],
		repo: 'Feedia',
	},
	{
		file: 'or-toolkit.jsx',
		folder: 'web',
		name: 'Operations Research Toolkit',
		year: 2025,
		summary:
			'Simplex, transportation and assignment-problem solvers that show every iteration step by step, built for students learning optimisation.',
		stack: ['React', 'FastAPI'],
		repo: 'operations-research-toolkit',
	},
	{
		file: 'recipe-genie.tsx',
		folder: 'web',
		name: 'Recipe Genie',
		year: 2025,
		summary:
			'Generates recipes from the ingredients you have, with magic-link email login and saved recipes.',
		stack: ['Next.js', 'Supabase', 'MongoDB', 'n8n'],
		repo: 'AI-Recipe-Generator',
		live: 'https://recipe-genie-gamma.vercel.app',
		image: 'recipe-genie.webp',
	},
	{
		file: 'blog-summariser.js',
		folder: 'web',
		name: 'Blog Summariser',
		year: 2025,
		summary:
			'Paste a blog URL to get a short summary in English and Urdu. Summaries are stored in Supabase and full text in MongoDB.',
		stack: ['Next.js', 'shadcn/ui', 'Supabase', 'MongoDB'],
		repo: 'Blog-Summariser',
		live: 'https://blog-summariser-delta.vercel.app',
		image: 'blog-summariser.webp',
	},
	{
		file: 'quote-generator.tsx',
		folder: 'web',
		name: 'Quote Generator',
		year: 2025,
		summary: 'Enter a topic and get three motivational quotes.',
		stack: ['Next.js', 'TypeScript', 'shadcn/ui'],
		repo: 'Quote-Generator',
		live: 'https://quote-generator-peach-two.vercel.app',
		image: 'quote-generator.webp',
	},
	{
		file: 'echokids.md',
		folder: 'web',
		name: 'EchoKids',
		year: 2025,
		summary:
			'An educational PWA for kids aged 4–10 that mixes interactive stories, vocabulary building and quizzes. Multi-language and offline-first for low-bandwidth areas.',
		stack: ['PWA', 'Offline-first'],
		repo: 'EchoKids',
	},
	{
		file: 'growvy.html',
		folder: 'web',
		name: 'Growvy',
		year: 2025,
		summary:
			'The front end of the Growvy website, built during the Social Swirl internship program.',
		stack: ['HTML', 'CSS', 'JavaScript'],
		repo: 'Growvy-Frontend',
	},
	{
		file: 'nodemailer-mvc.ejs',
		folder: 'web',
		name: 'Nodemailer MVC',
		year: 2025,
		summary:
			'REST endpoints for sending email, structured with the MVC pattern, with environment configuration, CORS and static file serving.',
		stack: ['Node.js', 'Express', 'Nodemailer', 'EJS'],
		repo: 'nodemailer-mvc-app',
	},
	{
		file: 'lan-chat.html',
		folder: 'web',
		name: 'LAN Chat',
		year: 2025,
		summary:
			'A lightweight real-time chat for devices on the same Wi-Fi or local network, with message logging.',
		stack: ['Node.js', 'JavaScript'],
		repo: 'chat-app_using-NodeJS--over-wifi-or-lan',
	},

	// Security
	{
		file: 'cipherlabs.py',
		folder: 'security',
		name: 'CipherLabs',
		year: 2025,
		summary:
			'Classical substitution and transposition ciphers (Caesar, Vigenère, Hill and more) with the encryption shown step by step. Each cipher is its own module, so it is easy to extend.',
		stack: ['Python', 'Streamlit', 'Cryptography'],
		repo: 'CipherLabs',
		live: 'https://cipherlabs.streamlit.app',
		image: 'cipherlabs.webp',
	},
	{
		file: 'web-vuln-lab.py',
		folder: 'security',
		name: 'Web Vulnerability Lab',
		year: 2025,
		summary:
			'Hands-on SQL injection, XSS and DOM-XSS labs next to their mitigations, for learning secure coding patterns.',
		stack: ['Flask', 'SQL'],
		repo: 'web-vulnerability-app',
		live: 'https://web-vulnerability-app.onrender.com',
	},
	{
		file: 'web-vuln-serverless.ts',
		folder: 'security',
		name: 'Web Vulnerability Lab (Serverless)',
		year: 2025,
		summary:
			'The vulnerability lab rebuilt to deploy serverless: Next.js front end, Flask back end, Supabase migrations, CI/CD and tests for the SQLi/XSS labs.',
		stack: ['Next.js', 'Flask', 'Supabase'],
		repo: 'web-vulnerability-serverless',
	},

	// Systems & tools
	{
		file: 'hpc-slurm-hex.js',
		folder: 'systems',
		name: 'HPC-Slurm-Hex',
		year: 2025,
		summary:
			'A browser GUI for SLURM clusters that lets researchers run jobs without SSH, on top of an existing installation with no reconfiguration.',
		highlights: [
			'Provisions nodes with Ansible',
			'Job submission and user management with RBAC',
			'Scans submitted code for malicious patterns',
			'Prometheus and Grafana monitoring',
		],
		stack: [
			'React',
			'Express',
			'Docker',
			'Ansible',
			'Prometheus',
			'Grafana',
		],
		repo: 'Questra-Digital/HPC-Slurm-Hex',
	},
	{
		file: 'c-compiler.y',
		folder: 'systems',
		name: 'C Compiler',
		year: 2026,
		summary:
			'An educational C compiler built from scratch that walks through every phase: lexing, parsing, semantic analysis with a scoped symbol table and type checking, and LLVM IR you can run with lli.',
		stack: ['Flex', 'Bison', 'LLVM', 'C++'],
		repo: 'c-compiler-flex-bison-llvm',
		live: 'https://coderafay.github.io/c-compiler-flex-bison-llvm/',
		image: 'c-compiler.webp',
	},
	{
		file: 'kill-port-safe.js',
		folder: 'systems',
		name: 'kill-port-safe',
		year: 2026,
		summary:
			'An npm CLI that frees a port with one command (npx kill-port-safe 3000) on Windows, macOS, Linux and Docker. A zero-dependency drop-in for kill-port with exact port matching and graceful shutdown.',
		stack: ['Node.js', 'TypeScript', 'npm'],
		repo: 'kill-port-safe',
		live: 'https://www.npmjs.com/package/kill-port-safe',
	},
	{
		file: 'snake.asm',
		folder: 'systems',
		name: 'Snake in x86 Assembly',
		year: 2025,
		summary:
			'Snake for real-mode DOS written in x86 NASM, using BIOS interrupts and writing straight to video memory, with collision detection and scoring.',
		stack: ['x86 Assembly', 'NASM', 'DOS'],
		repo: 'SnakeGame_x86_NASM',
	},
	{
		file: 'airline-management.cs',
		folder: 'systems',
		name: 'Airline Management System',
		year: 2025,
		summary:
			'A Windows Forms app on Oracle DB covering flight scheduling, employees, ticket booking and feedback, with role-based access for admins, employees and passengers.',
		stack: ['C#', 'Windows Forms', 'Oracle'],
		repo: 'Airline_Management_System_withDatabase',
	},
	{
		file: 'nyse-analysis.R',
		folder: 'systems',
		name: 'NYSE Stock Analysis',
		year: 2025,
		summary:
			'Statistical and regression analysis of NYSE prices from 2010 to 2016, with candlestick charts and a Shiny dashboard.',
		stack: ['R', 'Shiny'],
		repo: 'NY_StockExchange_Analysis',
	},
	{
		file: 'bingo.cpp',
		folder: 'systems',
		name: 'Bingo (2 players)',
		year: 2025,
		summary:
			'A two-player console Bingo with randomised boards, turns and automatic win detection across rows, columns and diagonals.',
		stack: ['C++'],
		repo: 'BingoGame_2Player',
	},
	{
		file: 'graph-relations.cpp',
		folder: 'systems',
		name: 'Graphs & Relations',
		year: 2025,
		summary:
			'Discrete-maths problems in C++: relation properties, logical equivalence, graph walks and adjacency-matrix analysis.',
		stack: ['C++', 'Discrete Maths'],
		repo: 'GraphAndRelationProblems',
	},
	{
		file: 'python-programming.py',
		folder: 'systems',
		name: 'Python Automation',
		year: 2025,
		summary:
			'Practical Python tools: file handling, web scraping, stock tracking and chatbots.',
		stack: ['Python'],
		repo: 'PythonProgramming',
	},
];

export interface ProjectItem {
  id: string;
  index: string;
  title: string;
  category: string;
  year: string;
  image: string;
  frameColor: string;
  accentColor: string;
  summary: string;
  highlights: string[];
  stack: string[];
  liveUrl?: string;
  repoUrl: string;
}

export const PROFILE = {
  name: 'Parth Thepale',
  handle: 'parth-thepale',
  domainLabel: 'PARTH-THEPALE.VERCEL.APP',
  portfolioLabel: 'PORTFOLIO 2026',
  role: 'COMPUTER SCIENCE (AI) | SOFTWARE & AI BUILDER',
  location: 'Gurgaon, India',
  timezoneLabel: 'DEL / IST',
  phone: '+91 91826 10796',
  phoneHref: 'tel:+919182610796',
  email: 'parth.24one@gmail.com',
  emailHref: 'mailto:parth.24one@gmail.com',
  githubUrl: 'https://github.com/parth-thepale',
  githubHandle: '@PARTH-THEPALE',
  linkedinUrl: 'https://www.linkedin.com/in/parth-thepale-32864b3a2',
  linkedinHandle: '@PARTH-THEPALE',
  heroTagline: 'I build sharp web apps, developer tools, and AI workflows that ship.',
  education: 'B.TECH CSE (AI), ZENITH SCHOOL OF AI (2026-2030)',
  availability: 'OPEN TO SWE & FRONT-END INTERNSHIPS',
  publicReposNote: '16 PUBLIC REPOSITORIES ON GITHUB',
  bioLeft:
    'First-year B.Tech Computer Science & Engineering (Artificial Intelligence) student at Zenith School of AI (K.R. Mangalam University) in Gurgaon, India.',
  bioRight:
    'Focused on shipping practical web applications, open-source developer tools, and local-first AI agent workflows across TypeScript, JavaScript, Python, and cloud runtimes.',
  stackGroups: [
    {
      label: 'LANGUAGES',
      items: ['Python', 'TypeScript', 'JavaScript (ES6+)', 'HTML5', 'CSS3'],
    },
    {
      label: 'AI & AGENTS',
      items: ['Google Gemini API', 'LangChain', 'ChromaDB', 'Hugging Face', 'Gradio', 'Streamlit', 'Local OCR'],
    },
    {
      label: 'CLOUD & TOOLS',
      items: ['Cloud Firestore', 'Supabase', 'Git & GitHub', 'Vercel', 'Netlify', 'Railway', 'DOMPurify'],
    },
  ],
};

export const PROJECTS: ProjectItem[] = [
  {
    id: 'repology',
    index: '01',
    title: 'REPOLOGY',
    category: 'DEVTOOL / GITHUB EXPLORER',
    year: '2026',
    image: '/projects/repology.png',
    frameColor: '#0A2736',
    accentColor: '#00CEFF',
    summary:
      'Dark-mode GitHub repository orientation platform helping developers map large file trees, setup paths, and open-source entry points before cloning.',
    highlights: [
      'Live GitHub API quota tracking backed by a 30-minute client cache to cut redundant calls.',
      'Offline Vite demo snapshot so the interface stays interactive without network access or API keys.',
      'DOMPurify sanitization for external README HTML and Markdown to mitigate XSS risk.',
      'Keyboard shortcuts and filters for GSoC, GSSoC, Hacktoberfest, Outreachy, MLH, LFX, and FOSS United.',
    ],
    stack: ['JavaScript (ES6+)', 'Vite', 'GitHub REST API', 'DOMPurify', 'HTML5', 'CSS3'],
    liveUrl: 'https://repology.vercel.app',
    repoUrl: 'https://github.com/parth-thepale/Repology',
  },
  {
    id: 'techknow',
    index: '02',
    title: 'TECHKNOW',
    category: 'INTELLIGENCE / WEB APP',
    year: '2026',
    image: '/projects/techknow.png',
    frameColor: '#0E1C36',
    accentColor: '#38BDF8',
    summary:
      'Minimal "Signal Over Noise" technology intelligence radar aggregating open technology RSS feeds and regional briefings for rapid scanning.',
    highlights: [
      'Tracks 470+ active stories across 8 categories, 8 geographic regions, and 17 curated feeds.',
      'Organizes breaking developments into category feeds, regional filters, and upcoming events.',
      'Built for instant topic filtering across AI agents, silicon, security, and Linux.',
    ],
    stack: ['JavaScript (ES6+)', 'HTML5', 'CSS3', 'Open RSS Feeds', 'Vercel'],
    liveUrl: 'https://techknow-six.vercel.app',
    repoUrl: 'https://github.com/parth-thepale/TechKnow',
  },
  {
    id: 'learnmate',
    index: '03',
    title: 'LEARNMATE',
    category: 'MULTI-AGENT AI / PLATFORM',
    year: '2026',
    image: '/projects/learnmate.png',
    frameColor: '#D6C7B2',
    accentColor: '#E0533C',
    summary:
      'AI-powered study platform for Class 11 and 12 JEE and NEET preparation, co-developed with teammates Harshit and Shreewardhan.',
    highlights: [
      'Designed a five-agent orchestration workflow (Conductor, Logic, Scribe, Sentinel, Studio) inside one workspace.',
      'Integrates interactive mind maps, AI-generated concept videos, and gamified active recall quizzes.',
      'Built with device-first privacy and fast scroll-driven onboarding.',
    ],
    stack: ['TypeScript', 'AI Agents', 'Web Development', 'Firebase Hosting'],
    liveUrl: 'https://learnmate-landing.web.app',
    repoUrl: 'https://github.com/parth-thepale/learnmate-finale-forked',
  },
  {
    id: 'audora',
    index: '04',
    title: 'AUDORA',
    category: 'PRODUCT UI / READING',
    year: '2026',
    image: '/projects/audora.png',
    frameColor: '#C5BBFF',
    accentColor: '#6D4AFF',
    summary:
      'Active reading and audio-listening workspace built to turn static book collections into measurable chapter-by-chapter progress.',
    highlights: [
      'Combines reading time, listening minutes, chapter progress bars, and session logs in one flow.',
      'Includes personal library organization alongside discovery recommendations.',
      'Deployed on Vercel with responsive desktop and mobile viewport framing.',
    ],
    stack: ['TypeScript', 'Responsive UI', 'Vercel'],
    liveUrl: 'https://audora-event.vercel.app',
    repoUrl: 'https://github.com/parth-thepale',
  },
  {
    id: 'ocrit',
    index: '05',
    title: 'OCR.IT',
    category: 'WASM OCR / AGENT SKILL',
    year: '2026',
    image: '/projects/ocrit-banner.svg',
    frameColor: '#0A2133',
    accentColor: '#00CEFF',
    summary:
      'Zero-egress, off-main-thread WebAssembly OCR engine (local-agent-ocr) paired with an Open Agent Skill so AI agents read attachments locally.',
    highlights: [
      'Runs Tesseract v7 LSTM inside a dedicated Web Worker with dark-mode auto-inversion.',
      'Reconstructs spatial Y/X layout and GFM Markdown tables for LLM context injection.',
      'Includes client-side PII scrubbing and universal Zod / JSON tool schemas via SKILL.md.',
    ],
    stack: ['TypeScript', 'WebAssembly', 'Web Workers', 'Tesseract', 'Agent Skills'],
    repoUrl: 'https://github.com/parth-thepale/OCR.it',
  },
  {
    id: 'spendl',
    index: '06',
    title: 'SPENDL',
    category: 'FINANCE / FULL-STACK',
    year: '2026',
    image: '/projects/spendl-preview.svg',
    frameColor: '#112722',
    accentColor: '#2DD4BF',
    summary:
      'Personal finance command center pairing a React TypeScript interface with a Python FastAPI backend for daily expense tracking and receipt OCR.',
    highlights: [
      'JWT-authenticated signup, login, and persistent expense/income categorization.',
      'Receipt OCR flow that extracts merchant, amount, category, and date from bill photos.',
      'Configured for multi-target deployment across Vercel, Netlify, and Railway.',
    ],
    stack: ['Python', 'FastAPI', 'SQLAlchemy', 'React', 'TypeScript', 'Receipt OCR'],
    repoUrl: 'https://github.com/parth-thepale/SpendL',
  },
  {
    id: 'aipdf',
    index: '07',
    title: 'AI PDF CHATBOT',
    category: 'RAG / VECTOR PIPELINE',
    year: '2026',
    image: '/projects/pdfbot-preview.svg',
    frameColor: '#2D141C',
    accentColor: '#FF2A4E',
    summary:
      'Retrieval-augmented PDF question-answering pipeline allowing users to upload documents and query contents in natural language.',
    highlights: [
      'Extracts and indexes uploaded PDF text inside ChromaDB vector embeddings.',
      'Pairs LangChain retrieval chains with Hugging Face models for grounded answers.',
      'Exposed through an interactive Gradio web interface tested via Google Colab.',
    ],
    stack: ['Python', 'LangChain', 'ChromaDB', 'Hugging Face', 'Gradio'],
    repoUrl: 'https://github.com/parth-thepale/AI-PDF-Chatbot',
  },
];

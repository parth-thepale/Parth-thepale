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
  timezoneLabel: 'IST',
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
  publicReposNote: '16+ PUBLIC REPOSITORIES ON GITHUB',
  bioLeft:
    'I’m a Computer Science & Engineering (AI) builder based in Gurgaon, India. I bring interface craft, full-stack engineering, and multi-agent AI together to ship products that stand out and feel effortless wherever they run.',
  bioRight:
    'From product architecture to responsive frontend execution and local-first AI tooling, I build across TypeScript, React, Python, and cloud runtimes—turning complex workflows into sharp, memorable experiences.',
  resumeUrl: '/Parth-Thepale-Resume.pdf',
  resumeFileName: 'Parth-Thepale-Resume.pdf',
};

export const PROJECTS: ProjectItem[] = [
  {
    id: 'repology',
    index: '01',
    title: 'REPOLOGY',
    category: 'DEVTOOL / GITHUB EXPLORER',
    year: '2026',
    image: '/projects/repology.png',
    frameColor: '#0B0B0C',
    accentColor: '#F34213',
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
    id: 'bmw-m340i',
    index: '02',
    title: 'BMW M340i',
    category: 'INTERACTIVE / EDITORIAL STORY',
    year: '2026',
    image: '/projects/bmw-m340i.png',
    frameColor: '#C9828F',
    accentColor: '#F34213',
    summary:
      'Scroll-driven illustrated automotive story celebrating the BMW M340i across twelve hand-painted gouache chapters, B58 engineering specs, and interactive heritage timelines.',
    highlights: [
      'Scroll-choreographed HTML5 canvas sequence weaving 12 gouache-illustrated scenes with parallax clouds and mist.',
      'Four interactive chapters (Exterior, Powertrain, Cockpit, Journey) with expandable preview navigation and frosted B58 spec callouts.',
      'Story note cards paired with a reference photograph modal viewer and a 7-generation BMW 3 Series heritage timeline.',
      'Deep twilight-plum and rose-dawn design system pairing Climate Crisis, Gasoek One, Syncopate, and Anek Latin typography.',
    ],
    stack: ['HTML5 Canvas', 'JavaScript (ES6+)', 'CSS3', 'Vite', 'Vercel'],
    liveUrl: 'https://bmw-m340i.vercel.app',
    repoUrl: 'https://github.com/parth-thepale',
  },
  {
    id: 'techknow',
    index: '03',
    title: 'TECHKNOW',
    category: 'INTELLIGENCE / WEB APP',
    year: '2026',
    image: '/projects/techknow.png',
    frameColor: '#0B0B0C',
    accentColor: '#F34213',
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
    index: '04',
    title: 'LEARNMATE',
    category: 'MULTI-AGENT AI / PLATFORM',
    year: '2026',
    image: '/projects/learnmate.png',
    frameColor: '#CBB89D',
    accentColor: '#F34213',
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
    index: '05',
    title: 'AUDORA',
    category: 'PRODUCT UI / READING',
    year: '2026',
    image: '/projects/audora.png',
    frameColor: '#B8ADE8',
    accentColor: '#F34213',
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
];

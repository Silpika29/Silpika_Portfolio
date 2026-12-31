import { SITE_CONTENT } from '../content';

export type DioramaChapterId =
  | 'home'
  | 'experience-gate'
  | 'experience'
  | 'narl'
  | 'ba'
  | 'projects-gate'
  | 'projects'
  | 'mine-minds'
  | 'rythuvani'
  | 'nomadcare'
  | 'education-support'
  | 'saree-try-on'
  | 'about'
  | 'journey'
  | 'skills'
  | 'off-duty'
  | 'contact';

export const GATE_STOP_IDS: DioramaChapterId[] = ['experience-gate', 'projects-gate'];

export const EXPERIENCE_AREA_IDS: DioramaChapterId[] = ['narl', 'ba'];

export const PROJECT_AREA_IDS: DioramaChapterId[] = [
  'mine-minds',
  'rythuvani',
  'nomadcare',
  'education-support',
  'saree-try-on',
];

export interface ProjectDioramaFact {
  id: string;
  title: string;
  tagline: string;
  summary: string;
  stack: string[];
  impact?: string;
  repoUrl: string;
  repoName: string;
  blockNote: string;
}

export interface DioramaChapter {
  id: DioramaChapterId;
  number: string;
  eyebrow: string;
  shortLabel: string;
  heading: string;
  oneLiner: string;
  activityHint: string;
  readMoreTitle: string;
  readMoreParagraphs: string[];
  readMoreBullets: string[];
  readMoreTags: string[];
  /** Scroll distance weight for this chapter band in vh units */
  scrollVh: number;
  /** Phase where this chapter diorama receives full 3D art */
  targetPhase: string;
}

export const APPROVED_NARL_BULLETS = [
  'Built 18 FastAPI endpoints & React 19 dashboard with rule-based anomaly detection (144-row sample surface CSV).',
  'Wrote 25 pytest tests and SHA-256 file integrity checks with 6-sheet Excel export.',
  'Separately processed 10,000+ radar & lidar records on HPC systems using parallel computing (internal NARL work).',
];

export const BA_BULLETS = [
  'Cleaned and preprocessed 1,000+ records using Python and Pandas.',
  'Performed exploratory data analysis to profile data and patterns.',
  'Applied data cleaning and EDA in a task-based industry simulation.',
];

/**
 * Verified project facts from src/content.ts and public repos on github.com/Silpika29.
 * Never invent unverified claims.
 */
export const VERIFIED_PROJECTS: ProjectDioramaFact[] = [
  {
    id: 'mine-minds',
    title: 'Mine Minds',
    tagline: 'AI-powered underground mine safety & rescue rover with live telemetry.',
    summary:
      'Trained an explainable Random Forest risk classifier across 6 ESP32 rover sensor channels streamed over WebSocket (2 s updates) to a React 18 dashboard, backed by a 45-endpoint FastAPI server and 13-table database.',
    stack: ['Python', 'Scikit-learn', 'FastAPI', 'ESP32', 'React', 'WebSocket', 'Random Forest'],
    impact: '98% accuracy (23 features, 6,000 synthetic samples, 3 risk classes); 11 pytest tests.',
    repoUrl: 'https://github.com/Silpika29/mine-minds-rover',
    repoName: 'Silpika29/mine-minds-rover',
    blockNote: 'Mine cutaway · drive rover',
  },
  {
    id: 'rythuvani',
    title: 'RythuVani',
    tagline: 'Voice-first Telugu/English RAG assistant for government farmer schemes.',
    summary:
      'Built a RAG pipeline on 5 schemes (PDF chunking, ChromaDB, Gemini) with cited answers and a no-evidence fallback, paired with a JWT-protected FastAPI backend and React 19 voice UI (Web Speech API, 233-key localization).',
    stack: ['Python', 'FastAPI', 'ChromaDB', 'Gemini API', 'React', 'RAG'],
    impact: '19/20 top-3 retrieval and 4/5 out-of-scope refusals on a 25-question test set.',
    repoUrl: 'https://github.com/Silpika29/RythuVani',
    repoName: 'Silpika29/RythuVani',
    blockNote: 'Field · route questions',
  },
  {
    id: 'nomadcare',
    title: 'NomadCare',
    tagline: 'Cross-platform medical companion for digital nomads, expats, and global travelers.',
    summary:
      'Built with Flutter and Dart for Android, iOS, Web, and Desktop. Provides localized emergency contacts, interactive translation tools, and location-aware doctor directories to help travelers navigate healthcare abroad.',
    stack: ['Flutter', 'Dart'],
    repoUrl: 'https://github.com/Silpika29/Nomad-Care',
    repoName: 'Silpika29/Nomad-Care',
    blockNote: 'Travel room · get help',
  },
  {
    id: 'education-support',
    title: 'Education Support',
    tagline: 'Web platform connecting volunteers, experts, and sponsors for education.',
    summary:
      'Built on Supabase with collaboration, resource-sharing, and sponsorship-matching features to coordinate educational support. Won Best Project Award.',
    stack: ['React', 'TypeScript', 'Vite', 'Supabase'],
    impact: 'Won Best Project Award.',
    repoUrl: 'https://github.com/Silpika29/eduforall-global',
    repoName: 'Silpika29/eduforall-global',
    blockNote: 'Village · connect threads',
  },
  {
    id: 'saree-try-on',
    title: 'Saree Try-On',
    tagline: 'Full-stack virtual saree try-on with real-time pose tracking and merchant analytics.',
    summary:
      'Built a FastAPI + SQLite backend using MediaPipe Pose and OpenCV perspective warping to overlay 5 seeded sarees over a live webcam WebSocket stream or uploaded photo, paired with a React + TypeScript catalog, try-on room, and merchant analytics dashboard.',
    stack: ['Python', 'FastAPI', 'OpenCV', 'MediaPipe', 'React', 'SQLite'],
    repoUrl: 'https://github.com/Silpika29/Saree_Try_On_Virtually',
    repoName: 'Silpika29/Saree_Try_On_Virtually',
    blockNote: 'Boutique · drag sarees',
  },
];

export const DIORAMA_CHAPTERS: DioramaChapter[] = [
  {
    id: 'home',
    number: '01',
    eyebrow: '01 · Tirupati · Night Edition',
    shortLabel: 'Home',
    heading: 'Silpika Jattimyni',
    oneLiner: 'AI/ML engineer. Teaching machines, aiming higher.',
    activityHint: 'Seven hills at night — gopuram, town lamps, drifting clouds, birds, and a tiny auto-rickshaw.',
    readMoreTitle: 'A signal from the seven hills',
    readMoreParagraphs: [
      SITE_CONTENT.profile.shortBio,
      'This continuous 3D miniature world travels from Tirupati past my internships, projects, skills, and quiet hours up to orbit.',
    ],
    readMoreBullets: [
      SITE_CONTENT.profile.location,
      'B.Tech AI & ML · Panimalar Engineering College, Chennai (2023 – 2027) · CGPA 8.86/10',
      SITE_CONTENT.profile.availability,
    ],
    readMoreTags: ['Python', 'Java', 'SQL', 'Machine Learning', 'RAG'],
    scrollVh: 155,
    targetPhase: 'Phase B',
  },
  {
    id: 'experience-gate',
    number: '02.0',
    eyebrow: '02 · Entrance',
    shortLabel: 'Experience',
    heading: 'EXPERIENCE',
    oneLiner: 'Scroll to enter.',
    activityHint: 'scroll to enter',
    readMoreTitle: 'Experience Entrance',
    readMoreParagraphs: ['Entrance gateway to NARL, ISRO and British Airways (Forage).'],
    readMoreBullets: [],
    readMoreTags: [],
    scrollVh: 105,
    targetPhase: 'Gates',
  },
  {
    id: 'experience',
    number: '02',
    eyebrow: '02 · Experience',
    shortLabel: 'Experience',
    heading: 'Experience',
    oneLiner: 'Two hands-on stops connected by one looping road inside a single island.',
    activityHint: 'Use the 2 dots or keep scrolling to visit NARL, ISRO and British Airways.',
    readMoreTitle: 'Internships & Experience',
    readMoreParagraphs: [
      'Combined view of my research internship at NARL, ISRO and virtual experience program with British Airways (Forage).',
    ],
    readMoreBullets: [...APPROVED_NARL_BULLETS, ...BA_BULLETS.slice(0, 2)],
    readMoreTags: ['FastAPI', 'React', 'pytest', 'Pandas', 'EDA', 'Rule-based Anomaly Detection'],
    scrollVh: 120,
    targetPhase: 'Experience Hub',
  },
  {
    id: 'narl',
    number: '02.1',
    eyebrow: '02 · EXPERIENCE · 1 OF 2',
    shortLabel: 'NARL, ISRO',
    heading: 'NARL, ISRO',
    oneLiner: 'AI/ML Research Intern · Jun 2025 – Jul 2025',
    activityHint: 'Spot 5 rule-based anomalies from sample surface telemetry.',
    readMoreTitle: 'NARL, ISRO — Atmospheric Observation Prototype',
    readMoreParagraphs: [
      'Research internship at the National Atmospheric Research Laboratory (NARL), ISRO.',
    ],
    readMoreBullets: APPROVED_NARL_BULLETS,
    readMoreTags: ['FastAPI', 'React', 'pytest', 'Pandas'],
    scrollVh: 135,
    targetPhase: 'Experience Hub',
  },
  {
    id: 'ba',
    number: '02.2',
    eyebrow: '02 · EXPERIENCE · 2 OF 2',
    shortLabel: 'British Airways',
    heading: 'British Airways',
    oneLiner: 'Virtual experience program (Forage) · Dec 2024',
    activityHint: 'Remove 4 bad rows to sharpen the booking trend chart.',
    readMoreTitle: 'British Airways (Forage) — Data Cleaning & EDA',
    readMoreParagraphs: [
      'Task-based Machine Learning Virtual Experience Program on Forage.',
    ],
    readMoreBullets: BA_BULLETS.slice(0, 2),
    readMoreTags: ['Python', 'Pandas', 'EDA', 'Data Cleaning'],
    scrollVh: 135,
    targetPhase: 'Experience Hub',
  },
  {
    id: 'projects-gate',
    number: '04.0',
    eyebrow: '04 · Entrance',
    shortLabel: 'Projects',
    heading: 'PROJECTS',
    oneLiner: 'Scroll to enter.',
    activityHint: 'scroll to enter',
    readMoreTitle: 'Projects Entrance',
    readMoreParagraphs: ['Entrance gateway to Project City.'],
    readMoreBullets: [],
    readMoreTags: [],
    scrollVh: 105,
    targetPhase: 'Gates',
  },
  {
    id: 'projects',
    number: '04',
    eyebrow: '04 · Project City',
    shortLabel: 'Projects',
    heading: 'Projects',
    oneLiner: 'Five areas connected by one looping road inside a single miniature island.',
    activityHint: 'Use the 5 dots or keep scrolling to visit each area.',
    readMoreTitle: 'Five verified projects',
    readMoreParagraphs: [
      'Every project shown comes directly from my resume, src/content.ts, and public GitHub repositories at github.com/Silpika29.',
    ],
    readMoreBullets: VERIFIED_PROJECTS.map(
      (p) => `${p.title}: ${p.tagline}${p.impact ? ` (${p.impact})` : ''}`,
    ),
    readMoreTags: ['FastAPI', 'React', 'Flutter', 'ChromaDB', 'Scikit-learn', 'Supabase'],
    scrollVh: 120,
    targetPhase: 'Project City',
  },
  {
    id: 'mine-minds',
    number: '04.1',
    eyebrow: '04 · Project City · 1 of 5',
    shortLabel: 'Mine Minds',
    heading: 'Mine Minds',
    oneLiner: 'Underground miners face silent gas hazards and delayed rescue awareness.',
    activityHint: 'Drive the rover, rescue 3 miners, and avoid drifting gas.',
    readMoreTitle: 'Mine Minds — Safety Rover',
    readMoreParagraphs: [VERIFIED_PROJECTS[0].summary],
    readMoreBullets: [VERIFIED_PROJECTS[0].impact ?? ''],
    readMoreTags: ['FastAPI', 'React 18', 'Random Forest', 'ESP32'],
    scrollVh: 125,
    targetPhase: 'Step 1',
  },
  {
    id: 'rythuvani',
    number: '04.2',
    eyebrow: '04 · Project City · 2 of 5',
    shortLabel: 'RythuVani',
    heading: 'RythuVani',
    oneLiner: 'Voice-first Telugu/English RAG assistant for government farmer schemes.',
    activityHint: 'Route 8 bilingual Telugu and English question slips to the matching scheme folder or No evidence.',
    readMoreTitle: 'RythuVani — Voice RAG Assistant',
    readMoreParagraphs: [VERIFIED_PROJECTS[1].summary],
    readMoreBullets: [
      '19/20 top-3 retrieval on a 25-question test set.',
      '4/5 out-of-scope refusals using the no-evidence fallback.',
    ],
    readMoreTags: ['FastAPI', 'ChromaDB', 'Gemini API', 'React'],
    scrollVh: 125,
    targetPhase: 'Step 1',
  },
  {
    id: 'nomadcare',
    number: '04.3',
    eyebrow: '04 · Project City · 3 of 5',
    shortLabel: 'NomadCare',
    heading: 'NomadCare',
    oneLiner: 'Cross-platform medical companion for digital nomads, expats, and global travelers.',
    activityHint: 'Localized emergency contacts, translation tools, and doctor directories.',
    readMoreTitle: 'NomadCare — Travel Health Companion',
    readMoreParagraphs: [VERIFIED_PROJECTS[2].summary],
    readMoreBullets: ['Platforms: Android, iOS, Web, Desktop.'],
    readMoreTags: ['Flutter', 'Dart'],
    scrollVh: 115,
    targetPhase: 'Step 2',
  },
  {
    id: 'education-support',
    number: '04.4',
    eyebrow: '04 · Project City · 4 of 5',
    shortLabel: 'Education Support',
    heading: 'Education Support',
    oneLiner: 'Web platform connecting volunteers, experts, and sponsors for education.',
    activityHint: 'Collaboration, resource-sharing, and sponsorship matching.',
    readMoreTitle: 'Education Support — Best Project Award',
    readMoreParagraphs: [VERIFIED_PROJECTS[3].summary],
    readMoreBullets: ['Won Best Project Award.'],
    readMoreTags: ['React', 'TypeScript', 'Vite', 'Supabase'],
    scrollVh: 115,
    targetPhase: 'Step 3',
  },
  {
    id: 'saree-try-on',
    number: '04.5',
    eyebrow: '04 · Project City · 5 of 5',
    shortLabel: 'Saree Try-On',
    heading: 'Saree Try-On',
    oneLiner: 'Virtual saree try-on boutique with real-time MediaPipe pose tracking and OpenCV warping.',
    activityHint: 'Boutique with 3 dressed mannequins, 5 swaying sarees, and a pose-scan mirror.',
    readMoreTitle: 'Saree Try-On Virtually',
    readMoreParagraphs: [VERIFIED_PROJECTS[4].summary],
    readMoreBullets: [
      'Live WebSocket stream (/api/tryon/ws) and photo upload (/api/tryon/process-image) with OpenCV alpha blending.',
      '5 seeded sarees across Wedding, Casual, and Party occasions with QR code lookup.',
      'Merchant Dashboard tracking views, selections, purchases, conversion rate, and peak hours.',
    ],
    readMoreTags: ['Python', 'FastAPI', 'OpenCV', 'MediaPipe', 'React', 'SQLite'],
    scrollVh: 115,
    targetPhase: 'Step 4',
  },
  {
    id: 'about',
    number: '05',
    eyebrow: '05 · First Signal',
    shortLabel: 'About',
    heading: 'About me',
    oneLiner: 'A quiet desk looking toward Tirumala.',
    activityHint: 'Night desk & laptop looking toward Tirumala.',
    readMoreTitle: 'Silpika Jattimyni',
    readMoreParagraphs: SITE_CONTENT.profile.longBio,
    readMoreBullets: SITE_CONTENT.leadershipAndAwards,
    readMoreTags: ['Tirupati', 'AI/ML', 'GLITCH Club', 'SIH 2026'],
    scrollVh: 155,
    targetPhase: 'Later phase',
  },
  {
    id: 'journey',
    number: '06',
    eyebrow: '06 · 2020 – 2027',
    shortLabel: 'Journey',
    heading: 'Journey',
    oneLiner: 'Education and experience inked as graphic-novel panels along the ridge.',
    activityHint: 'Five upright milestone panels rising along the ridge toward 2027.',
    readMoreTitle: 'Education & Experience Timeline',
    readMoreParagraphs: [
      'Every milestone below is sourced directly from my resume and src/content.ts.',
    ],
    readMoreBullets: SITE_CONTENT.journey.map(
      (item) => `${item.period} · ${item.title} — ${item.organization} (${item.summary})`,
    ),
    readMoreTags: ['2020–21', '2022–23', '2023–27', 'Dec 2024', 'Jun–Jul 2025'],
    scrollVh: 340,
    targetPhase: 'Part 4',
  },
  {
    id: 'skills',
    number: '07',
    eyebrow: '07 · Skill Observatory',
    shortLabel: 'Skills',
    heading: 'What I know',
    oneLiner: 'Pick up to 3. See what I built.',
    activityHint: 'Tap a star chip to turn the telescope and connect constellations.',
    readMoreTitle: 'Confirmed Technical Skills',
    readMoreParagraphs: [
      'Grouped from src/content.ts across Languages, AI and ML, Data, Web and Backend, and Hardware and Tools.',
    ],
    readMoreBullets: SITE_CONTENT.skills.map(
      (group) => `${group.category}: ${group.items.join(', ')}`,
    ),
    readMoreTags: ['Python', 'Java', 'SQL', 'FastAPI', 'React', 'ChromaDB', 'ESP32'],
    scrollVh: 155,
    targetPhase: 'Task 2',
  },
  {
    id: 'off-duty',
    number: '08',
    eyebrow: '08 · Off Duty',
    shortLabel: 'Off duty',
    heading: 'Night ride',
    oneLiner: 'Moonlit ghat road when the laptop closes.',
    activityHint: 'Hold Space or the button to accelerate and collect 10 stars.',
    readMoreTitle: 'Moonlit Ghat Road',
    readMoreParagraphs: [
      'A quiet ride past hills, temple lights, and a glowing viewpoint — when the laptop closes.',
    ],
    readMoreBullets: [
      'Hold Space (or the Accelerate button) to build speed and use Up/Down to change lanes.',
      'Collect 10 stars along the ghat road; stones only slow you down.',
    ],
    readMoreTags: ['Quiet hours', 'Moonlit ride'],
    scrollVh: 150,
    targetPhase: 'Step 6',
  },
  {
    id: 'contact',
    number: '09',
    eyebrow: '09 · Over and Out',
    shortLabel: 'Contact',
    heading: 'Ground station',
    oneLiner: 'Send a note down the line, then pull back to orbit.',
    activityHint: 'Dish, hut, mailbox & satellite above — send a postcard or rise to orbit.',
    readMoreTitle: 'Direct lines',
    readMoreParagraphs: [SITE_CONTENT.contact.prompt],
    readMoreBullets: [
      `Email: ${SITE_CONTENT.contact.email}`,
      ...SITE_CONTENT.links
        .filter((l) => l.id !== 'resume')
        .map((l) => `${l.label}: ${l.url}`),
    ],
    readMoreTags: ['Email', 'LinkedIn', 'GitHub', 'LeetCode'],
    scrollVh: 200,
    targetPhase: 'Step 7',
  },
];

export const RECRUITER_SKILLS_GROUPS = [
  {
    title: 'Languages',
    items: ['Python', 'Java', 'SQL'],
  },
  {
    title: 'ML & AI',
    items: ['Supervised Learning', 'Classification', 'Random Forest', 'LSTM', 'Scikit-learn', 'Anomaly Detection', 'LLMs', 'Prompt Engineering', 'RAG', 'Embeddings', 'Semantic Search'],
  },
  {
    title: 'Data',
    items: ['Pandas', 'EDA', 'Data Cleaning', 'Data Preprocessing', 'Validation'],
  },
  {
    title: 'Web & Backend',
    items: ['FastAPI', 'REST APIs', 'JWT Authentication', 'React', 'HTML', 'CSS', 'MySQL', 'MongoDB', 'Supabase'],
  },
  {
    title: 'Hardware, Cloud & Tools',
    items: ['ESP32', 'Arduino', 'Oracle Cloud Infrastructure (OCI)', 'ChromaDB', 'Gemini API', 'OpenAI APIs', 'pytest', 'Vitest', 'Git', 'GitHub', 'OOP', 'DSA', 'DBMS'],
  },
];

export type ChapterId =
  | 'launchpad'
  | 'first-signal'
  | 'satellites'
  | 'orbit'
  | 'payload'
  | 'off-duty'
  | 'ground-station';

export interface ChapterMeta {
  id: ChapterId;
  number: string;
  title: string;
  shortLabel: string;
  subtitle: string;
  note: string;
  placeholderTodo: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  tagline: string;
  summary: string;
  role: string;
  date: string;
  tags: string[];
  impact: string;
  highlights: string[];
  repoUrl: string;
  liveUrl: string;
}

export interface JourneyItem {
  id: string;
  kind: 'experience' | 'education';
  sketch: 'dish' | 'satellite' | 'cap' | 'notebook' | 'telescope';
  title: string;
  organization: string;
  location: string;
  period: string;
  summary: string;
  highlights: string[];
}

export interface SkillGroup {
  id: string;
  category: string;
  items: string[];
}

export interface HobbyItem {
  id: string;
  title: string;
  note: string;
  interaction?: 'stamp' | 'spin' | 'sparkle';
}

export interface LinkItem {
  id: string;
  label: string;
  url: string;
  handle: string;
}

export interface HeroContent {
  introCountdown: string[];
  introSkipLabel: string;
  introLabel: string;
  altitudeMarker: string;
  heading: string;
  tagline: string;
  lampHint: string;
  scrollNote: string;
  primaryCta: { label: string; targetId: ChapterId };
  secondaryCta: { label: string; targetId: ChapterId };
}

export interface SignalSticker {
  id: string;
  label: string;
  caption: string;
  icon: 'spark' | 'chip' | 'rocket' | 'star' | 'orbit' | 'wave';
}

export interface StoryNote {
  id: string;
  number: string;
  label: string;
  title: string;
  body: string;
  accent: 'yellow' | 'saffron' | 'teal';
}

export interface FirstSignalContent {
  heading: string;
  chapterBadge: string;
  subtitle: string;
  introNote: string;
  terminalLabel: string;
  terminalPrompt: string;
  autoTypeLine: string;
  idleHint: string;
  typingHint: string;
  runLabel: string;
  rerunLabel: string;
  clearLabel: string;
  outputPrefix: string;
  outputMessage: string;
  emptyRunMessage: string;
  stickers: SignalSticker[];
  storyNotes: StoryNote[];
}

export interface OrbitContent {
  chapterBadge: string;
  heading: string;
  subtitle: string;
  note: string;
  pathStartLabel: string;
  pathEndLabel: string;
  emptyStopsTodo: string;
}

export interface PayloadContent {
  chapterBadge: string;
  heading: string;
  subtitle: string;
  note: string;
  trayTitle: string;
  bayTitle: string;
  bayHint: string;
  clearBayLabel: string;
  matchesTitle: string;
  noSelectionNote: string;
  noMatchesNote: string;
  marqueeLabel: string;
}

export interface OffDutyContent {
  chapterBadge: string;
  heading: string;
  subtitle: string;
  note: string;
  missingHint: string;
}

export interface GroundStationContent {
  chapterBadge: string;
  heading: string;
  subtitle: string;
  note: string;
  formName: string;
  nameLabel: string;
  namePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  messageLabel: string;
  messagePlaceholder: string;
  submitLabel: string;
  sendingLabel: string;
  linksHeading: string;
  successTitle: string;
  successMessage: string;
  sendAnotherLabel: string;
  errorTitle: string;
  localDevErrorMessage: string;
  networkErrorMessage: string;
  earthCaption: string;
  backToLaunchpadLabel: string;
}

export interface SiteContent {
  siteTitle: string;
  editionTag: string;
  foundationBadge: string;
  skipToContentLabel: string;
  progressNavLabel: string;
  altitudeLabelTop: string;
  altitudeLabelBottom: string;
  profile: {
    name: string;
    role: string;
    location: string;
    shortBio: string;
    longBio: string[];
    availability: string;
    resumeUrl: string;
  };
  certifications: string[];
  leadershipAndAwards: string[];
  hero: HeroContent;
  firstSignal: FirstSignalContent;
  orbit: OrbitContent;
  payload: PayloadContent;
  offDuty: OffDutyContent;
  groundStation: GroundStationContent;
  chapters: ChapterMeta[];
  projects: ProjectItem[];
  journey: JourneyItem[];
  skills: SkillGroup[];
  hobbies: HobbyItem[];
  contact: {
    heading: string;
    prompt: string;
    email: string;
    responseNote: string;
  };
  links: LinkItem[];
  footer: {
    credit: string;
    locationNote: string;
  };
  todos: string[];
}

/**
 * ALL site text and data lives here — populated from resume.pdf.
 * Edit values below without touching React components.
 * Unprovided facts remain "TODO" — never invented.
 */
export const SITE_CONTENT: SiteContent = {
  siteTitle: 'A signal from the seven hills',
  editionTag: 'Tirupati · Night Edition',
  foundationBadge: 'Plate reserved — awaiting content',
  skipToContentLabel: 'Skip to main content',
  progressNavLabel: 'Page chapters',
  altitudeLabelTop: 'Orbit',
  altitudeLabelBottom: 'Town',

  profile: {
    name: 'Silpika Jattimyni',
    role: 'AI/ML Engineer & ISRO Research Intern',
    location: 'Tirupati, Andhra Pradesh, India',
    shortBio:
      'Aspiring AI/ML Engineer with knowledge of Java, Python, SQL, Machine Learning, and AI application development.',
    longBio: [
      'Aspiring AI/ML Engineer with knowledge of Java, Python, SQL, Machine Learning, and AI application development. Seeking opportunities to apply my technical skills, solve real-world problems, and grow professionally. Passionate about exploring emerging technologies and building efficient, scalable, and intelligent solutions.',
    ],
    availability:
      'Seeking opportunities to apply my technical skills, solve real-world problems, and grow professionally.',
    resumeUrl: '/resume.pdf',
  },

  certifications: [
    'Oracle – Cloud Infrastructure Generative AI Certified Professional',
    'OpenAI – GPT-3 for Developers | Generative AI | Prompt Engineering',
    'NPTEL – Python for Data Science',
    'NASSCOM – Acquiring Data (Gold)',
    'Test Yantra – Fundamentals of Java',
  ],

  leadershipAndAwards: [
    'Co-founder & Vice President – GLITCH Club',
    'Best Project Award – Education Support Platform',
    'SIH 2026 Participant',
  ],

  hero: {
    introCountdown: ['3', '2', '1'],
    introSkipLabel: 'Skip',
    introLabel: 'Acquiring signal',
    altitudeMarker: '0 km',
    heading: 'Silpika Jattimyni',
    tagline: 'AI/ML engineer. Teaching machines, aiming higher.',
    lampHint: 'move the lamp to uncover hidden ink',
    scrollNote: 'scroll to ascend',
    primaryCta: { label: 'See my projects', targetId: 'satellites' },
    secondaryCta: { label: 'Say hello', targetId: 'ground-station' },
  },

  firstSignal: {
    heading: 'First signal',
    chapterBadge: '02 · About',
    subtitle: 'Type a line on the laptop and press Run to pin my story.',
    introNote: 'a quiet desk looking toward Tirumala',
    terminalLabel: 'about_silpika.py',
    terminalPrompt: '>',
    autoTypeLine: 'print("Hello from Tirupati")',
    idleHint: 'Click inside the laptop to type, or wait 6s to watch.',
    typingHint: 'Press Run (or Enter) to brighten the lamp and pin 3 notes.',
    runLabel: 'Run',
    rerunLabel: 'Run again',
    clearLabel: 'Clear',
    outputPrefix: 'signal',
    outputMessage: 'Lamp lit — 3 notes pinned.',
    emptyRunMessage: 'Type a line first, then press Run.',
    stickers: [
      {
        id: 'signal-1',
        label: 'Python · Java · SQL',
        caption: 'Core languages I build backends, ML pipelines, and queries with.',
        icon: 'chip',
      },
      {
        id: 'signal-2',
        label: 'NARL, ISRO',
        caption: '18 FastAPI endpoints & 10,000+ radar/lidar records processed on HPC.',
        icon: 'orbit',
      },
      {
        id: 'signal-3',
        label: 'RAG & LLMs',
        caption: 'ChromaDB, Gemini API, embeddings, and grounded citation pipelines.',
        icon: 'spark',
      },
      {
        id: 'signal-4',
        label: 'Random Forest & LSTM',
        caption: 'Classification, anomaly detection, and scikit-learn modeling.',
        icon: 'wave',
      },
      {
        id: 'signal-5',
        label: 'B.Tech AI & ML',
        caption: 'Panimalar Engineering College, Chennai · CGPA 8.86/10.',
        icon: 'star',
      },
      {
        id: 'signal-6',
        label: 'GLITCH Club',
        caption: 'Co-founder & Vice President · SIH 2026 Participant.',
        icon: 'rocket',
      },
    ],
    storyNotes: [
      {
        id: 'story-1',
        number: '01',
        label: 'Who I am',
        title: 'Silpika Jattimyni',
        body: 'AI/ML Engineer from Tirupati building intelligent applications with Python, Java, SQL, and Machine Learning.',
        accent: 'yellow',
      },
      {
        id: 'story-2',
        number: '02',
        label: 'What I study',
        title: 'B.Tech AI & ML',
        body: 'Panimalar Engineering College, Chennai (2023 – 2027), CGPA 8.86/10. Co-founder & VP of GLITCH Club.',
        accent: 'teal',
      },
      {
        id: 'story-3',
        number: '03',
        label: 'What I did at NARL',
        title: 'NARL, ISRO Intern',
        body: 'Built 18 FastAPI endpoints, a React anomaly-detection prototype, and 25 pytest tests. Processed 10,000+ radar & lidar records on HPC.',
        accent: 'saffron',
      },
    ],
  },

  orbit: {
    chapterBadge: '04 — Journey',
    heading: 'Journey',
    subtitle: 'Education and experience mapped as stops along a single line.',
    note: 'every stop bent the arc upward',
    pathStartLabel: '2020',
    pathEndLabel: '2027',
    emptyStopsTodo: 'TODO: Add real education and experience stops in SITE_CONTENT.journey.',
  },

  payload: {
    chapterBadge: '05 — Skills',
    heading: 'Skills',
    subtitle: 'Tap or drag tools onto the bench to see which projects used them.',
    note: 'only the tools I actually reach for',
    trayTitle: 'Tool index',
    bayTitle: 'Workbench',
    bayHint: 'Drop tags here, or select any tag to inspect project matches.',
    clearBayLabel: 'Clear bench',
    matchesTitle: 'Projects using these tools',
    noSelectionNote: 'Select one or more tags to filter real projects.',
    noMatchesNote: 'No projects in content.ts match those tags yet.',
    marqueeLabel: 'Skills ledger',
  },

  offDuty: {
    chapterBadge: '06 — Off duty',
    heading: 'Off duty',
    subtitle: 'Three quiet cards for life away from the keyboard.',
    note: 'when the laptop closes',
    missingHint: 'TODO: Share your 3 real hobbies to replace the placeholders below.',
  },

  groundStation: {
    chapterBadge: '07 — Contact',
    heading: 'Ground station',
    subtitle: 'Send a note down the line — questions, collaborations, or a quick hello.',
    note: 'over and out',
    formName: 'ground-station',
    nameLabel: 'Your name',
    namePlaceholder: 'Ada Lovelace',
    emailLabel: 'Email address',
    emailPlaceholder: 'you@example.com',
    messageLabel: 'Message',
    messagePlaceholder: 'Write a short note…',
    submitLabel: 'Send message',
    sendingLabel: 'Sending…',
    linksHeading: 'Direct lines',
    successTitle: 'Message sent',
    successMessage: 'Your note reached the station. I will reply soon.',
    sendAnotherLabel: 'Write another note',
    errorTitle: 'Could not send',
    localDevErrorMessage:
      'Local preview: Netlify Forms only records submissions on a deployed Netlify site, so confirmation stays paused until a real send succeeds.',
    networkErrorMessage:
      'Could not reach Netlify Forms right now. Please try again shortly or use one of the direct links.',
    earthCaption: 'looking back from orbit',
    backToLaunchpadLabel: 'Back to the hills',
  },

  chapters: [
    {
      id: 'launchpad',
      number: '01',
      title: 'Seven hills',
      shortLabel: 'Hills',
      subtitle: 'Night over Tirupati',
      note: 'start at the bottom',
      placeholderTodo: 'TODO: Hero headline copy, tagline, and scene.',
    },
    {
      id: 'first-signal',
      number: '02',
      title: 'First signal',
      shortLabel: 'About',
      subtitle: 'About me',
      note: 'where the wire hummed first',
      placeholderTodo: 'TODO: Personal story and background.',
    },
    {
      id: 'satellites',
      number: '03',
      title: 'Projects',
      shortLabel: 'Projects',
      subtitle: 'Selected work',
      note: 'built, tested, put in flight',
      placeholderTodo: 'TODO: Real projects with descriptions, stack, links, and metrics.',
    },
    {
      id: 'orbit',
      number: '04',
      title: 'Journey',
      shortLabel: 'Journey',
      subtitle: 'Experience & education',
      note: 'each stop bends the path',
      placeholderTodo: 'TODO: ISRO internship dates/details, education, and milestones.',
    },
    {
      id: 'payload',
      number: '05',
      title: 'Skills',
      shortLabel: 'Skills',
      subtitle: 'Tools on the bench',
      note: 'packed lightly',
      placeholderTodo: 'TODO: Confirmed AI/ML, engineering, and tooling skill groups.',
    },
    {
      id: 'off-duty',
      number: '06',
      title: 'Off duty',
      shortLabel: 'Off duty',
      subtitle: 'Life outside code',
      note: 'the quiet hours',
      placeholderTodo: 'TODO: Real hobbies and short notes.',
    },
    {
      id: 'ground-station',
      number: '07',
      title: 'Contact',
      shortLabel: 'Contact',
      subtitle: 'Postcard & direct lines',
      note: 'over and out',
      placeholderTodo: 'TODO: Email address, social links, resume download.',
    },
  ],

  projects: [
    {
      id: 'rythuvani',
      title: 'RythuVani',
      tagline: 'Voice-first Telugu/English RAG assistant for government farmer schemes.',
      summary:
        'Built a RAG pipeline on 5 schemes (PDF chunking, ChromaDB, Gemini) with cited answers and a no-evidence fallback, paired with a JWT-protected FastAPI backend and React 19 voice UI (Web Speech API, 233-key localization).',
      role: 'Developer',
      date: '2026',
      tags: ['Python', 'FastAPI', 'ChromaDB', 'Gemini API', 'React', 'RAG'],
      impact: '19/20 top-3 retrieval and 4/5 out-of-scope refusals on a 25-question test set.',
      highlights: [
        'Built a FastAPI backend (JWT, rate limiting) and a React 19 UI (Web Speech API, 233-key localization).',
        'Built a RAG pipeline on 5 schemes (PDF chunking, ChromaDB, Gemini) with cited answers and a no-evidence fallback; scored 19/20 top-3 retrieval and 4/5 out-of-scope refusals on a 25-question test set.',
        'Designed a voice-first Telugu/English assistant so farmers can ask about government schemes by speaking.',
      ],
      repoUrl: 'TODO',
      liveUrl: 'TODO',
    },
    {
      id: 'mine-minds',
      title: 'Mine Minds',
      tagline: 'AI-powered underground mine safety & rescue rover with live telemetry.',
      summary:
        'Trained an explainable Random Forest risk classifier across 6 ESP32 rover sensor channels streamed over WebSocket (2 s updates) to a React 18 dashboard, backed by a 45-endpoint FastAPI server and 13-table database.',
      role: 'Developer',
      date: '2026',
      tags: ['Python', 'Scikit-learn', 'FastAPI', 'ESP32', 'React', 'WebSocket', 'Random Forest'],
      impact: '98% accuracy (23 features, 6,000 synthetic samples, 3 risk classes); 11 pytest tests.',
      highlights: [
        'Built a FastAPI backend with 45 REST endpoints, a 13-table DB and 3 role-based access levels.',
        'Built a React 18 dashboard streaming 6 ESP32 rover sensor channels via WebSocket (2 s updates).',
        'Trained an explainable Random Forest (23 features, 6,000 synthetic samples, 3 risk classes), 98% accuracy; 11 pytest tests.',
      ],
      repoUrl: 'TODO',
      liveUrl: 'TODO',
    },
    {
      id: 'education-support',
      title: 'Education Support',
      tagline: 'Web platform connecting volunteers, experts, and sponsors for education.',
      summary:
        'Built a React, TypeScript, and Vite web platform on Supabase with collaboration, resource-sharing, and sponsorship-matching features to coordinate educational support.',
      role: 'Developer',
      date: '2025',
      tags: ['React', 'TypeScript', 'Vite', 'Supabase'],
      impact: 'Won Best Project Award.',
      highlights: [
        'Built a React, TypeScript, and Vite web platform on Supabase connecting volunteers, experts and sponsors for educational support.',
        'Implemented collaboration, resource-sharing and sponsorship-matching features; won Best Project Award.',
      ],
      repoUrl: 'https://github.com/Silpika29/eduforall-global',
      liveUrl: 'TODO',
    },
  ],

  journey: [
    {
      id: 'class-x',
      kind: 'education',
      sketch: 'notebook',
      title: 'Class X – Secondary Education',
      organization: 'Bharatiya Vidya Bhavan, SV Vidyalaya',
      location: 'TODO',
      period: '2020 – 2021',
      summary: 'Score: 84%.',
      highlights: ['Secondary Education (84%).'],
    },
    {
      id: 'class-xii',
      kind: 'education',
      sketch: 'notebook',
      title: 'Class XII – Higher Secondary Education',
      organization: 'Viswasai Jr. College',
      location: 'TODO',
      period: '2022 – 2023',
      summary: 'Score: 91.6%.',
      highlights: ['Higher Secondary Education (91.6%).'],
    },
    {
      id: 'btech-aiml',
      kind: 'education',
      sketch: 'cap',
      title: 'B.Tech – Artificial Intelligence & Machine Learning',
      organization: 'Panimalar Engineering College, Chennai',
      location: 'Chennai',
      period: '2023 – 2027',
      summary: 'CGPA: 8.86/10.',
      highlights: [
        'Co-founder & Vice President – GLITCH Club.',
        'Best Project Award – Education Support Platform.',
        'SIH 2026 Participant.',
      ],
    },
    {
      id: 'forage-ba',
      kind: 'experience',
      sketch: 'telescope',
      title: 'Machine Learning Virtual Experience Program',
      organization: 'British Airways (Forage)',
      location: 'Virtual',
      period: 'Dec 2024',
      summary: 'Cleaned and analyzed 1,000+ records using Python, Pandas, and EDA.',
      highlights: [
        'Cleaned and preprocessed 1,000+ records using Python and Pandas.',
        'Performed exploratory data analysis to profile the data and understand patterns before modelling.',
        'Applied data cleaning and EDA techniques in a structured, task-based industry simulation.',
      ],
    },
    {
      id: 'isro-intern',
      kind: 'experience',
      sketch: 'dish',
      title: 'AI/ML Research Intern',
      organization: 'National Atmospheric Research Laboratory (NARL), ISRO',
      location: 'TODO',
      period: 'Jun 2025 – Jul 2025',
      summary: 'Built an anomaly-detection monitoring prototype and processed 10,000+ radar & lidar records on HPC.',
      highlights: [
        'Developed 18 FastAPI REST endpoints and a React front end for a data monitoring prototype with anomaly detection.',
        "Wrote 25 pytest tests to validate the prototype's outputs.",
        'Processed 10,000+ radar and lidar records on HPC systems, applying parallel computing concepts.',
      ],
    },
  ],

  skills: [
    {
      id: 'languages',
      category: 'Programming Languages',
      items: ['Python', 'Java', 'SQL'],
    },
    {
      id: 'ml',
      category: 'Machine Learning',
      items: ['Supervised Learning', 'Classification', 'Random Forest', 'LSTM', 'Scikit-learn', 'Anomaly Detection'],
    },
    {
      id: 'llm-nlp',
      category: 'LLM & NLP',
      items: ['Large Language Models (LLMs)', 'Prompt Engineering', 'RAG', 'Embeddings', 'Semantic Search'],
    },
    {
      id: 'cloud-ai',
      category: 'Cloud & AI Tools',
      items: ['Oracle Cloud Infrastructure (OCI)', 'ChromaDB', 'Gemini API', 'OpenAI APIs'],
    },
    {
      id: 'data',
      category: 'Data Processing & Analytics',
      items: ['Pandas', 'Exploratory Data Analysis (EDA)', 'Data Cleaning', 'Data Preprocessing', 'Validation'],
    },
    {
      id: 'testing',
      category: 'Testing & Version Control',
      items: ['pytest', 'Vitest', 'Git', 'GitHub'],
    },
    {
      id: 'frontend-hw',
      category: 'Frontend & Hardware',
      items: ['React', 'HTML', 'CSS', 'ESP32', 'Arduino'],
    },
    {
      id: 'backend-db',
      category: 'Backend & Databases',
      items: ['FastAPI', 'REST APIs', 'JWT Authentication', 'MySQL', 'MongoDB', 'Supabase'],
    },
    {
      id: 'core',
      category: 'Core Concepts',
      items: ['OOP', 'DSA', 'DBMS'],
    },
  ],

  hobbies: [
    {
      id: 'hobby-todo-1',
      title: 'TODO',
      note: 'TODO',
    },
  ],

  contact: {
    heading: 'Ground station',
    prompt: 'Open to AI/ML roles, research collaborations, and thoughtful engineering chats.',
    email: 'silpikajattimyni@gmail.com',
    responseNote: 'Tirupati, Andhra Pradesh, India',
  },

  links: [
    {
      id: 'linkedin',
      label: 'LinkedIn',
      url: 'https://linkedin.com/in/silpika-jattimyni',
      handle: 'silpika-jattimyni',
    },
    {
      id: 'github',
      label: 'GitHub',
      url: 'https://github.com/Silpika29',
      handle: 'Silpika29',
    },
    {
      id: 'leetcode',
      label: 'LeetCode',
      url: 'https://leetcode.com/u/Silpika_J',
      handle: 'Silpika_J',
    },
    {
      id: 'resume',
      label: 'Resume',
      url: '/resume.pdf',
      handle: 'PDF',
    },
  ],

  footer: {
    credit: 'Silpika Jattimyni',
    locationNote: 'Tirupati, Andhra Pradesh, India — A signal from the seven hills',
  },

  todos: [
    '3 real hobbies for Off duty (not listed on resume.pdf)',
    'GitHub repo / live URLs for RythuVani, Mine Minds, and Education Support',
    'Confirm whether to link resume.pdf from public/ as a downloadable Resume link',
    'Confirm whether to display phone number publicly (kept out of links for privacy)',
  ],
};

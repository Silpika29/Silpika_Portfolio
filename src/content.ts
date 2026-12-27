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
  accent: 'marigold' | 'coral' | 'teal' | 'cream';
  theme: 'ground' | 'transition' | 'space';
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

export interface OrbitContent {
  chapterBadge: string;
  heading: string;
  subtitle: string;
  note: string;
  pathStartLabel: string;
  pathEndLabel: string;
  emptyStopsTodo: string;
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
  heading: string;
  tagline: string;
  scrollNote: string;
  primaryCta: { label: string; targetId: ChapterId };
  secondaryCta: { label: string; targetId: ChapterId };
  rocketButtonLabel: string;
  rocketClickHint: string;
}

export interface SignalSticker {
  id: string;
  label: string;
  caption: string;
  accent: 'marigold' | 'coral' | 'teal' | 'cream';
  icon: 'spark' | 'chip' | 'rocket' | 'star' | 'orbit' | 'wave';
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
}

export interface SiteContent {
  siteTitle: string;
  missionTag: string;
  foundationBadge: string;
  skipToContentLabel: string;
  progressNavLabel: string;
  altitudeLabelTop: string;
  altitudeLabelBottom: string;
  profile: {
    name: string;
    role: string;
    location: string;
    greeting: string;
    headline: string;
    shortBio: string;
    longBio: string[];
    availability: string;
    resumeUrl: string;
  };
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
 * ALL site text and data lives here.
 * Edit values below without touching React components.
 * Unprovided facts are marked "TODO" — never invented.
 */
export const SITE_CONTENT: SiteContent = {
  siteTitle: 'Mission to Orbit',
  missionTag: 'LOG · STEP 1',
  foundationBadge: 'Empty chapter shell — ready for Step 2',
  skipToContentLabel: 'Skip to main content',
  progressNavLabel: 'Mission chapters',
  altitudeLabelTop: 'ORBIT',
  altitudeLabelBottom: 'PAD',

  profile: {
    name: 'Silpika Jattimyni',
    role: 'AI/ML Engineer & ISRO Research Intern',
    location: 'Tirupati',
    greeting: 'Hi! Mission Control to Earth —',
    headline: 'Mission to Orbit',
    shortBio: 'TODO: Add a short 1–2 sentence intro bio.',
    longBio: ['TODO: Add First Signal (About) story paragraphs.'],
    availability: 'TODO: Add current availability (e.g. open to roles / collaborations).',
    resumeUrl: 'TODO',
  },

  hero: {
    introCountdown: ['3', '2', '1'],
    introSkipLabel: 'Skip intro',
    introLabel: 'Launching mission countdown',
    heading: 'Silpika Jattimyni',
    tagline: 'AI/ML engineer. Teaching machines, aiming higher.',
    scrollNote: 'psst... scroll to launch',
    primaryCta: { label: 'See my projects', targetId: 'satellites' },
    secondaryCta: { label: 'Say hello', targetId: 'ground-station' },
    rocketButtonLabel: 'Tap the rocket to make it shake and puff smoke',
    rocketClickHint: 'boop the rocket!',
  },

  firstSignal: {
    heading: 'First Signal',
    chapterBadge: 'CH. 02 · FIRST SIGNAL',
    subtitle: 'Type a line on your keyboard — or tap the keys — then hit Run.',
    introNote: 'late-night desk · where the curiosity started',
    terminalLabel: 'first_signal.py',
    terminalPrompt: '>>>',
    autoTypeLine: 'print("Hello, orbit!")',
    idleHint: 'try typing anything, or tap the keys below',
    typingHint: 'nice! hit Run (or Enter) to launch the stickers',
    runLabel: 'Run',
    rerunLabel: 'Run again',
    clearLabel: 'Clear',
    outputPrefix: 'signal:',
    outputMessage: 'first transmission received — stickers deployed!',
    emptyRunMessage: 'type a line first (or click Run again to replay)',
    stickers: [
      {
        id: 'signal-1',
        label: 'TODO: Skill 1',
        caption: 'TODO: how you first got curious about this',
        accent: 'marigold',
        icon: 'spark',
      },
      {
        id: 'signal-2',
        label: 'TODO: Skill 2',
        caption: 'TODO: short note on your first experiment',
        accent: 'coral',
        icon: 'chip',
      },
      {
        id: 'signal-3',
        label: 'TODO: Skill 3',
        caption: 'TODO: favorite tool you reach for first',
        accent: 'teal',
        icon: 'rocket',
      },
      {
        id: 'signal-4',
        label: 'TODO: Skill 4',
        caption: 'TODO: what surprised you when learning it',
        accent: 'cream',
        icon: 'star',
      },
      {
        id: 'signal-5',
        label: 'TODO: Skill 5',
        caption: 'TODO: short note on aiming higher in AI/ML',
        accent: 'marigold',
        icon: 'orbit',
      },
      {
        id: 'signal-6',
        label: 'TODO: Skill 6',
        caption: 'TODO: late-night study habit or fun note',
        accent: 'teal',
        icon: 'wave',
      },
    ],
  },

  orbit: {
    chapterBadge: 'CH. 04 · ORBIT',
    heading: 'Orbit',
    subtitle: 'My education and experience as stops along the flight path.',
    note: 'every stop shaped the trajectory',
    pathStartLabel: 'launch',
    pathEndLabel: 'orbit',
    emptyStopsTodo: 'TODO: Add real education and experience stops in SITE_CONTENT.journey.',
  },

  payload: {
    chapterBadge: 'CH. 05 · PAYLOAD',
    heading: 'Payload',
    subtitle: 'Tap or drag skill stickers into the cargo bay to see which projects used them.',
    note: 'packed carefully for the trip',
    trayTitle: 'Skill Stickers (tap or drag)',
    bayTitle: 'Rocket Cargo Bay',
    bayHint: 'Drop stickers here — or tap any sticker above',
    clearBayLabel: 'Unload bay',
    matchesTitle: 'Projects using these tools',
    noSelectionNote: 'Load one or more stickers into the cargo bay to filter your real projects.',
    noMatchesNote: 'No projects in content.ts match those tags yet.',
    marqueeLabel: 'Skills marquee',
  },

  offDuty: {
    chapterBadge: 'CH. 06 · OFF DUTY',
    heading: 'Off Duty',
    subtitle: 'Three little playable cards for life outside the terminal.',
    note: 'floating in zero-g',
    missingHint: 'TODO: Share your 3 hobbies and I will plug them straight in!',
  },

  groundStation: {
    chapterBadge: 'CH. 07 · GROUND STATION',
    heading: 'Ground Station',
    subtitle: 'Send a signal my way — questions, ideas, or just a friendly hello.',
    note: 'over and out!',
    formName: 'ground-station',
    nameLabel: 'Your name',
    namePlaceholder: 'Ada Lovelace',
    emailLabel: 'Email address',
    emailPlaceholder: 'you@example.com',
    messageLabel: 'Message',
    messagePlaceholder: 'Write a note for mission control…',
    submitLabel: 'Send transmission',
    sendingLabel: 'Sending…',
    linksHeading: 'Direct frequencies',
    successTitle: 'Message sent!',
    successMessage: 'Your signal reached the ground station. Thanks for writing!',
    sendAnotherLabel: 'Send another message',
    errorTitle: 'Signal did not go through',
    localDevErrorMessage:
      'Local dev preview: Netlify Forms only processes submissions once deployed on Netlify, so the rocket launch confirmation stays paused until a real send succeeds.',
    networkErrorMessage:
      'Could not reach Netlify Forms right now. Please try again shortly or use one of the links below.',
    earthCaption: 'Pale blue dot · looking back from orbit',
    backToLaunchpadLabel: 'Back to launchpad ↑',
  },

  chapters: [
    {
      id: 'launchpad',
      number: '01',
      title: 'Launchpad',
      shortLabel: 'Launch',
      subtitle: 'Hero & lift-off',
      note: 'ground level · starting point',
      accent: 'marigold',
      theme: 'ground',
      placeholderTodo: 'TODO: Hero headline copy, CTA buttons, tagline, and launch illustration.',
    },
    {
      id: 'first-signal',
      number: '02',
      title: 'First Signal',
      shortLabel: 'About',
      subtitle: 'About me',
      note: 'ping! receiving transmission',
      accent: 'coral',
      theme: 'ground',
      placeholderTodo: 'TODO: Personal story, background, and portrait or sticker photo.',
    },
    {
      id: 'satellites',
      number: '03',
      title: 'Satellites',
      shortLabel: 'Projects',
      subtitle: 'Projects in flight',
      note: 'each build in its own orbit',
      accent: 'teal',
      theme: 'ground',
      placeholderTodo: 'TODO: Real projects with descriptions, stack, links, and metrics.',
    },
    {
      id: 'orbit',
      number: '04',
      title: 'Orbit',
      shortLabel: 'Journey',
      subtitle: 'Experience & education journey',
      note: 'crossing into space',
      accent: 'marigold',
      theme: 'transition',
      placeholderTodo: 'TODO: ISRO internship dates/details, education, and milestones.',
    },
    {
      id: 'payload',
      number: '05',
      title: 'Payload',
      shortLabel: 'Skills',
      subtitle: 'Tools & skills aboard',
      note: 'packed carefully for the trip',
      accent: 'teal',
      theme: 'space',
      placeholderTodo: 'TODO: Confirmed AI/ML, engineering, and tooling skill groups.',
    },
    {
      id: 'off-duty',
      number: '06',
      title: 'Off Duty',
      shortLabel: 'Hobbies',
      subtitle: 'Hobbies & curiosity outside code',
      note: 'floating in zero-g',
      accent: 'coral',
      theme: 'space',
      placeholderTodo: 'TODO: Real hobbies, interests, books, music, or fun facts.',
    },
    {
      id: 'ground-station',
      number: '07',
      title: 'Ground Station',
      shortLabel: 'Contact',
      subtitle: 'Say hello & links',
      note: 'over and out!',
      accent: 'marigold',
      theme: 'space',
      placeholderTodo: 'TODO: Email address, social links, resume download, and contact form.',
    },
  ],

  projects: [
    {
      id: 'project-todo-1',
      title: 'TODO',
      tagline: 'TODO',
      summary: 'TODO',
      role: 'TODO',
      date: 'TODO',
      tags: ['TODO'],
      impact: 'TODO',
      repoUrl: 'TODO',
      liveUrl: 'TODO',
    },
  ],

  journey: [
    {
      id: 'isro-intern',
      kind: 'experience',
      sketch: 'dish',
      title: 'ISRO Research Intern',
      organization: 'ISRO',
      location: 'TODO',
      period: 'TODO',
      summary: 'TODO',
      highlights: ['TODO'],
    },
  ],

  skills: [
    {
      id: 'skills-todo',
      category: 'TODO',
      items: ['TODO'],
    },
  ],

  hobbies: [
    {
      id: 'hobby-todo',
      title: 'TODO',
      note: 'TODO',
    },
  ],

  contact: {
    heading: 'Ground Station',
    prompt: 'TODO: Add a friendly contact invitation line.',
    email: 'TODO',
    responseNote: 'TODO',
  },

  links: [
    {
      id: 'github',
      label: 'GitHub',
      url: 'TODO',
      handle: 'TODO',
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      url: 'TODO',
      handle: 'TODO',
    },
    {
      id: 'resume',
      label: 'Resume',
      url: 'TODO',
      handle: 'TODO',
    },
  ],

  footer: {
    credit: 'Silpika Jattimyni · Mission to Orbit',
    locationNote: 'From Tirupati',
  },

  todos: [
    'Existing project / resume files (e:\\portfolio was empty — share resume or old repo if available)',
    'Short intro bio and First Signal (About) story',
    'Availability status (e.g. internships, full-time, research collaboration)',
    'ISRO Research Intern details: center/location, dates, project summary, highlights',
    'Education history: degree, college, dates, relevant coursework/achievements',
    'Projects list for Satellites: titles, descriptions, tech stack, dates, metrics, GitHub/live URLs',
    'Skills list grouped by category for Payload',
    'Hobbies / Off Duty notes and any fun personal touches',
    'Contact email, GitHub URL, LinkedIn URL, and any other social links',
    'Resume PDF file or download URL',
    'Optional photo or sticker portrait preference',
  ],
};

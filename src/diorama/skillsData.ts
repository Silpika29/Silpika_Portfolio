import type { DioramaChapterId } from './chapters';

export type ToolboxId = 'languages' | 'ml-ai' | 'data' | 'web-backend' | 'hardware-tools';

export interface ToolboxDef {
  id: ToolboxId;
  label: string;
  shortLabel: string;
  color: string;
  accent: string;
  tools: string[];
}

export interface SkillUsageRef {
  id: DioramaChapterId;
  title: string;
  kind: 'Project' | 'Internship' | 'Program';
}

export const MAX_SELECTED_SKILLS = 3;

export const TOOLBOXES: ToolboxDef[] = [
  {
    id: 'languages',
    label: 'Languages',
    shortLabel: 'Languages',
    color: '#D9822B',
    accent: '#F7C843',
    tools: ['Python', 'Java', 'SQL', 'TypeScript'],
  },
  {
    id: 'ml-ai',
    label: 'AI and ML',
    shortLabel: 'AI & ML',
    color: '#3E8C84',
    accent: '#85E2D7',
    tools: [
      'Random Forest',
      'Scikit-learn',
      'RAG',
      'ChromaDB',
      'Supervised Learning',
      'Classification',
      'LSTM',
      'Anomaly Detection',
      'LLMs',
      'Prompt Engineering',
      'Embeddings',
      'Semantic Search',
      'Gemini API',
      'OpenAI APIs',
    ],
  },
  {
    id: 'data',
    label: 'Data',
    shortLabel: 'Data',
    color: '#4A6FA5',
    accent: '#A4C8FF',
    tools: ['Pandas', 'EDA', 'Data Cleaning', 'Validation', 'Data Preprocessing'],
  },
  {
    id: 'web-backend',
    label: 'Web and Backend',
    shortLabel: 'Web & API',
    color: '#C7493A',
    accent: '#F7C843',
    tools: [
      'FastAPI',
      'React',
      'Supabase',
      'Flutter',
      'Vite',
      'HTML',
      'CSS',
      'REST APIs',
      'JWT Authentication',
      'WebSocket',
      'MySQL',
      'MongoDB',
      'Dart',
    ],
  },
  {
    id: 'hardware-tools',
    label: 'Hardware and Tools',
    shortLabel: 'HW & Tools',
    color: '#6E5A82',
    accent: '#EFE6D2',
    tools: [
      'ESP32',
      'OpenCV',
      'MediaPipe',
      'pytest',
      'Arduino',
      'SQLite',
      'Vitest',
      'Git',
      'GitHub',
      'Oracle Cloud (OCI)',
    ],
  },
];

/** Top 20 strongest verified skills (4 per group) shown initially in the observatory. */
export const TOP_20_SKILLS: Set<string> = new Set([
  // Languages (4)
  'Python', 'Java', 'SQL', 'TypeScript',
  // AI and ML (4)
  'Random Forest', 'Scikit-learn', 'RAG', 'ChromaDB',
  // Data (4)
  'Pandas', 'EDA', 'Data Cleaning', 'Validation',
  // Web and Backend (4)
  'FastAPI', 'React', 'Supabase', 'Flutter',
  // Hardware and Tools (4)
  'ESP32', 'OpenCV', 'MediaPipe', 'pytest',
]);

/** Flat ordered list of all unique skills across the 5 observatory groups. */
export const ALL_SKILLS: Array<{ skill: string; groupId: ToolboxId; accent: string }> =
  TOOLBOXES.flatMap((g) => g.tools.map((skill) => ({ skill, groupId: g.id, accent: g.accent })));

/**
 * Deterministic 3D sky coordinate cleanly ABOVE the observatory dome
 * (spread nicely so 1–3 picked stars always form a legible constellation with labels).
 */
export function getSkillStarPosition(skill: string): [number, number, number] {
  const idx = ALL_SKILLS.findIndex((s) => s.skill.toLowerCase() === skill.toLowerCase());
  const safeIdx = idx >= 0 ? idx : 0;
  // Wide fan squarely above the observatory dome (y: 4.5..5.95)
  const slots: Array<[number, number, number]> = [
    [-2.1, 4.95, -0.55],
    [0.05, 5.55, -0.75],
    [2.15, 4.9, -0.55],
    [-1.4, 5.75, -0.8],
    [1.35, 5.65, -0.8],
    [-2.65, 4.55, -0.45],
    [2.65, 4.5, -0.45],
    [-0.65, 4.85, -0.5],
    [0.85, 4.75, -0.5],
  ];
  const base = slots[safeIdx % slots.length];
  const jx = Math.sin(safeIdx * 7.3) * 0.16;
  const jy = Math.cos(safeIdx * 5.1) * 0.1;
  return [
    Number((base[0] + jx).toFixed(2)),
    Number((base[1] + jy).toFixed(2)),
    base[2],
  ];
}

/**
 * Verified skill -> project / internship usage mapping derived ONLY from
 * src/content.ts and VERIFIED_PROJECTS in chapters.ts. Never invent links.
 */
const VERIFIED_USAGE: Array<SkillUsageRef & { skills: string[] }> = [
  {
    id: 'narl',
    title: 'NARL, ISRO',
    kind: 'Internship',
    skills: ['Python', 'FastAPI', 'REST APIs', 'React', 'Pandas', 'pytest', 'Anomaly Detection'],
  },
  {
    id: 'ba',
    title: 'British Airways',
    kind: 'Program',
    skills: ['Python', 'Pandas', 'EDA', 'Data Cleaning', 'Data Preprocessing', 'Validation'],
  },
  {
    id: 'mine-minds',
    title: 'Mine Minds',
    kind: 'Project',
    skills: [
      'Python',
      'Scikit-learn',
      'Random Forest',
      'Supervised Learning',
      'Classification',
      'FastAPI',
      'REST APIs',
      'React',
      'WebSocket',
      'ESP32',
      'pytest',
      'Git',
      'GitHub',
    ],
  },
  {
    id: 'rythuvani',
    title: 'RythuVani',
    kind: 'Project',
    skills: [
      'Python',
      'FastAPI',
      'REST APIs',
      'JWT Authentication',
      'ChromaDB',
      'Gemini API',
      'LLMs',
      'RAG',
      'Embeddings',
      'Semantic Search',
      'Prompt Engineering',
      'React',
      'Git',
      'GitHub',
    ],
  },
  {
    id: 'nomadcare',
    title: 'NomadCare',
    kind: 'Project',
    skills: ['Flutter', 'Dart', 'Git', 'GitHub'],
  },
  {
    id: 'education-support',
    title: 'Education Support',
    kind: 'Project',
    skills: ['React', 'TypeScript', 'Vite', 'Supabase', 'HTML', 'CSS', 'Git', 'GitHub'],
  },
  {
    id: 'saree-try-on',
    title: 'Saree Try-On',
    kind: 'Project',
    skills: [
      'Python',
      'FastAPI',
      'OpenCV',
      'MediaPipe',
      'React',
      'TypeScript',
      'SQLite',
      'WebSocket',
      'Git',
      'GitHub',
    ],
  },
];

export function getProjectsUsingSkill(skill: string): SkillUsageRef[] {
  const key = skill.toLowerCase();
  return VERIFIED_USAGE.filter((entry) => entry.skills.some((s) => s.toLowerCase() === key)).map(
    ({ id, title, kind }) => ({ id, title, kind }),
  );
}

/**
 * Returns verified projects/internships that match ALL selected skills when multiple are picked,
 * plus exact per-match skill count so the result card can stay strictly factual.
 */
export function getProjectsMatchingSkills(selectedSkills: string[]): Array<SkillUsageRef & { matched: string[] }> {
  if (selectedSkills.length === 0) return [];
  const lowerSel = selectedSkills.map((s) => s.toLowerCase());
  const rows = VERIFIED_USAGE.map((entry) => {
    const matched = selectedSkills.filter((_sel, idx) =>
      entry.skills.some((es) => es.toLowerCase() === lowerSel[idx]),
    );
    return {
      id: entry.id,
      title: entry.title,
      kind: entry.kind,
      matched,
    };
  }).filter((row) => row.matched.length > 0);

  // Put full intersections first (e.g. projects using all 2 or 3 selected skills),
  // then partial matches ordered by how many selected skills they use.
  rows.sort((a, b) => b.matched.length - a.matched.length);
  return rows;
}

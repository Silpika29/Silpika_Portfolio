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
    tools: ['Python', 'Java', 'SQL'],
  },
  {
    id: 'ml-ai',
    label: 'AI and ML',
    shortLabel: 'AI & ML',
    color: '#3E8C84',
    accent: '#85E2D7',
    tools: [
      'Supervised Learning',
      'Classification',
      'Random Forest',
      'LSTM',
      'Scikit-learn',
      'Anomaly Detection',
      'LLMs',
      'Prompt Engineering',
      'RAG',
      'Embeddings',
      'Semantic Search',
      'ChromaDB',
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
    tools: ['Pandas', 'EDA', 'Data Cleaning', 'Data Preprocessing', 'Validation'],
  },
  {
    id: 'web-backend',
    label: 'Web and Backend',
    shortLabel: 'Web & API',
    color: '#C7493A',
    accent: '#F7C843',
    tools: [
      'React',
      'TypeScript',
      'Vite',
      'HTML',
      'CSS',
      'FastAPI',
      'REST APIs',
      'JWT Authentication',
      'WebSocket',
      'MySQL',
      'MongoDB',
      'Supabase',
      'Flutter',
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
      'Arduino',
      'OpenCV',
      'MediaPipe',
      'SQLite',
      'pytest',
      'Vitest',
      'Git',
      'GitHub',
      'Oracle Cloud (OCI)',
    ],
  },
];

/** Flat ordered list of all unique skills across the 5 observatory groups. */
export const ALL_SKILLS: Array<{ skill: string; groupId: ToolboxId; accent: string }> =
  TOOLBOXES.flatMap((g) => g.tools.map((skill) => ({ skill, groupId: g.id, accent: g.accent })));

/**
 * Deterministic 3D sky coordinate in SkillObservatoryIsland local space
 * for every skill so each tapped star sits cleanly above the dome inside view.
 */
export function getSkillStarPosition(skill: string): [number, number, number] {
  const idx = ALL_SKILLS.findIndex((s) => s.skill.toLowerCase() === skill.toLowerCase());
  const safeIdx = idx >= 0 ? idx : 0;
  // Spread across a wide curved sky canopy directly behind/above the hilltop dome
  const col = safeIdx % 9;
  const row = Math.floor(safeIdx / 9);
  const s1 = Math.sin(safeIdx * 12.9898 + 1.3) * 43758.5453;
  const r1 = s1 - Math.floor(s1);
  const s2 = Math.sin(safeIdx * 78.233 + 2.7) * 43758.5453;
  const r2 = s2 - Math.floor(s2);

  const x = -3.7 + col * 0.94 + (r1 - 0.5) * 0.34;
  const y = 3.65 + (row % 3) * 0.72 + (r2 - 0.5) * 0.24 - Math.abs(x) * 0.08;
  const z = -1.65 - (row % 2) * 0.55;
  return [Number(x.toFixed(2)), Number(y.toFixed(2)), Number(z.toFixed(2))];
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

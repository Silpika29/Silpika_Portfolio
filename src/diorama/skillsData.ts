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
    label: 'ML and AI',
    shortLabel: 'ML & AI',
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
    tools: ['Pandas', 'EDA', 'Data Cleaning', 'Data Preprocessing', 'Validation', 'SQL'],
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

/**
 * Verified skill -> project / internship usage mapping derived ONLY from
 * src/content.ts and VERIFIED_PROJECTS in chapters.ts. Never invent links.
 */
const VERIFIED_USAGE: Array<SkillUsageRef & { skills: string[] }> = [
  {
    id: 'experience',
    title: 'NARL, ISRO',
    kind: 'Internship',
    skills: ['Python', 'FastAPI', 'REST APIs', 'React', 'Pandas', 'pytest', 'Anomaly Detection'],
  },
  {
    id: 'experience',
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
    skills: ['Python', 'FastAPI', 'OpenCV', 'MediaPipe', 'React', 'TypeScript', 'SQLite', 'WebSocket', 'Git', 'GitHub'],
  },
];

export function getProjectsUsingSkill(skill: string): SkillUsageRef[] {
  const key = skill.toLowerCase();
  return VERIFIED_USAGE.filter((entry) => entry.skills.some((s) => s.toLowerCase() === key)).map(
    ({ id, title, kind }) => ({ id, title, kind }),
  );
}

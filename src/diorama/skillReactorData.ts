import type { DioramaChapterId } from './chapters';

export type SkillFamilyId =
  | 'languages'
  | 'ml-ai'
  | 'data'
  | 'web-backend'
  | 'hardware-tools';

export interface SkillFamilyDef {
  id: SkillFamilyId;
  label: string;
  color: string;
  bgTint: string;
}

export interface ReactorElement {
  id: string;
  symbol: string;
  name: string;
  shortName: string;
  family: SkillFamilyId;
  color: string;
  note?: string;
}

export interface ReactorProjectRef {
  id: DioramaChapterId;
  title: string;
  kind: 'Project' | 'Internship' | 'Program';
  oneLiner: string;
  crystalColor: string;
  skills: string[];
}

export const MAX_REACTOR_SLOTS = 3;

export const SKILL_FAMILIES: SkillFamilyDef[] = [
  { id: 'languages', label: 'Languages', color: '#E8862E', bgTint: 'rgba(232,134,46,0.14)' },
  { id: 'ml-ai', label: 'AI and ML', color: '#3E8C84', bgTint: 'rgba(62,140,132,0.16)' },
  { id: 'data', label: 'Data', color: '#F7C843', bgTint: 'rgba(247,200,67,0.14)' },
  { id: 'web-backend', label: 'Web and Backend', color: '#E0452F', bgTint: 'rgba(224,69,47,0.14)' },
  { id: 'hardware-tools', label: 'Hardware and Tools', color: '#EFE6D2', bgTint: 'rgba(239,230,210,0.11)' },
];

const familyColor = (id: SkillFamilyId) => SKILL_FAMILIES.find((f) => f.id === id)!.color;

/** Approved 24 elements in 5 families (5 + 5 + 4 + 5 + 5). Zero invented skills. */
export const REACTOR_ELEMENTS: ReactorElement[] = [
  // Languages (5 · Saffron)
  { id: 'Python', symbol: 'Py', name: 'Python', shortName: 'Python', family: 'languages', color: familyColor('languages') },
  { id: 'Java', symbol: 'Jv', name: 'Java', shortName: 'Java', family: 'languages', color: familyColor('languages'), note: 'Resume skill' },
  { id: 'SQL', symbol: 'Sq', name: 'SQL', shortName: 'SQL', family: 'languages', color: familyColor('languages'), note: 'Resume skill' },
  { id: 'TypeScript', symbol: 'Ts', name: 'TypeScript', shortName: 'TypeScript', family: 'languages', color: familyColor('languages') },
  { id: 'Dart', symbol: 'Dt', name: 'Dart', shortName: 'Dart', family: 'languages', color: familyColor('languages') },

  // AI and ML (5 · Teal)
  { id: 'Random Forest', symbol: 'Rf', name: 'Random Forest', shortName: 'Random Forest', family: 'ml-ai', color: familyColor('ml-ai') },
  { id: 'Scikit-learn', symbol: 'Sk', name: 'Scikit-learn', shortName: 'Scikit-learn', family: 'ml-ai', color: familyColor('ml-ai') },
  { id: 'RAG', symbol: 'Rg', name: 'RAG', shortName: 'RAG', family: 'ml-ai', color: familyColor('ml-ai') },
  { id: 'ChromaDB', symbol: 'Cd', name: 'ChromaDB', shortName: 'ChromaDB', family: 'ml-ai', color: familyColor('ml-ai') },
  { id: 'Gemini API', symbol: 'Gm', name: 'Gemini API', shortName: 'Gemini API', family: 'ml-ai', color: familyColor('ml-ai') },

  // Data (4 · Yellow)
  { id: 'Pandas', symbol: 'Pd', name: 'Pandas', shortName: 'Pandas', family: 'data', color: familyColor('data') },
  { id: 'EDA', symbol: 'Ed', name: 'EDA', shortName: 'EDA', family: 'data', color: familyColor('data') },
  { id: 'Data Cleaning', symbol: 'Dc', name: 'Data Cleaning', shortName: 'Data Clean', family: 'data', color: familyColor('data') },
  { id: 'Anomaly Detection', symbol: 'Ad', name: 'Anomaly Detection (rule-based)', shortName: 'Anomaly', family: 'data', color: familyColor('data'), note: 'Rule-based' },

  // Web and Backend (5 · Red)
  { id: 'FastAPI', symbol: 'Fa', name: 'FastAPI', shortName: 'FastAPI', family: 'web-backend', color: familyColor('web-backend') },
  { id: 'React', symbol: 'Re', name: 'React', shortName: 'React', family: 'web-backend', color: familyColor('web-backend') },
  { id: 'WebSocket', symbol: 'Ws', name: 'WebSocket', shortName: 'WebSocket', family: 'web-backend', color: familyColor('web-backend') },
  { id: 'Supabase', symbol: 'Sb', name: 'Supabase', shortName: 'Supabase', family: 'web-backend', color: familyColor('web-backend') },
  { id: 'Flutter', symbol: 'Fl', name: 'Flutter', shortName: 'Flutter', family: 'web-backend', color: familyColor('web-backend') },

  // Hardware and Tools (5 · Cream)
  { id: 'ESP32', symbol: 'Es', name: 'ESP32', shortName: 'ESP32', family: 'hardware-tools', color: familyColor('hardware-tools') },
  { id: 'OpenCV', symbol: 'Cv', name: 'OpenCV', shortName: 'OpenCV', family: 'hardware-tools', color: familyColor('hardware-tools') },
  { id: 'MediaPipe', symbol: 'Mp', name: 'MediaPipe', shortName: 'MediaPipe', family: 'hardware-tools', color: familyColor('hardware-tools') },
  { id: 'pytest', symbol: 'Pt', name: 'pytest', shortName: 'pytest', family: 'hardware-tools', color: familyColor('hardware-tools') },
  { id: 'SQLite', symbol: 'Sl', name: 'SQLite', shortName: 'SQLite', family: 'hardware-tools', color: familyColor('hardware-tools') },
];

/** Verified project, internship, and program skill usages from content.ts & repos. */
export const REACTOR_PROJECTS: ReactorProjectRef[] = [
  {
    id: 'narl',
    title: 'NARL, ISRO',
    kind: 'Internship',
    oneLiner: '18 FastAPI endpoints, React dashboard & rule-based anomaly detection.',
    crystalColor: '#6CE5D8',
    skills: ['Python', 'FastAPI', 'React', 'Pandas', 'pytest', 'Anomaly Detection'],
  },
  {
    id: 'ba',
    title: 'British Airways',
    kind: 'Program',
    oneLiner: 'Cleaned & profiled 1,000+ records with Python, Pandas, and EDA.',
    crystalColor: '#F7C843',
    skills: ['Python', 'Pandas', 'EDA', 'Data Cleaning'],
  },
  {
    id: 'mine-minds',
    title: 'Mine Minds',
    kind: 'Project',
    oneLiner: 'Underground mine safety rover streaming ESP32 telemetry with Random Forest.',
    crystalColor: '#E8862E',
    skills: ['Python', 'Random Forest', 'Scikit-learn', 'FastAPI', 'React', 'WebSocket', 'ESP32', 'pytest'],
  },
  {
    id: 'rythuvani',
    title: 'RythuVani',
    kind: 'Project',
    oneLiner: 'Voice-first Telugu/English RAG assistant for farmer schemes.',
    crystalColor: '#46C93A',
    skills: ['Python', 'RAG', 'ChromaDB', 'Gemini API', 'FastAPI', 'React'],
  },
  {
    id: 'nomadcare',
    title: 'NomadCare',
    kind: 'Project',
    oneLiner: 'Cross-platform Flutter travel health companion UI prototype.',
    crystalColor: '#76B5FF',
    skills: ['Flutter', 'Dart'],
  },
  {
    id: 'education-support',
    title: 'Education Support',
    kind: 'Project',
    oneLiner: 'Role-based web platform on Supabase connecting volunteers, experts & sponsors.',
    crystalColor: '#E0452F',
    skills: ['React', 'TypeScript', 'Supabase'],
  },
  {
    id: 'saree-try-on',
    title: 'Saree Try-On',
    kind: 'Project',
    oneLiner: 'Real-time MediaPipe & OpenCV saree warping over webcam WebSocket.',
    crystalColor: '#E08BFF',
    skills: ['Python', 'TypeScript', 'FastAPI', 'React', 'WebSocket', 'OpenCV', 'MediaPipe', 'SQLite'],
  },
];

export const REACTOR_PRESETS: Array<{ id: string; label: string; skills: string[] }> = [
  { id: 'ai-voice', label: 'AI voice app', skills: ['RAG', 'ChromaDB', 'Gemini API'] },
  { id: 'iot-safety', label: 'IoT safety', skills: ['ESP32', 'Random Forest', 'WebSocket'] },
  { id: 'web-app', label: 'Web app', skills: ['React', 'TypeScript', 'Supabase'] },
];

export function countProjectsForSkill(skillId: string): number {
  return REACTOR_PROJECTS.filter((p) => p.skills.includes(skillId)).length;
}

export interface ReactionResult {
  exact: ReactorProjectRef[];
  closest: Array<ReactorProjectRef & { matchedCount: number; matchedSkills: string[] }>;
}

/** Projects using ALL selected skills first; otherwise closest partial matches. */
export function computeReaction(selected: string[]): ReactionResult {
  if (selected.length === 0) return { exact: [], closest: [] };
  const exact = REACTOR_PROJECTS.filter((p) => selected.every((s) => p.skills.includes(s)));
  if (exact.length > 0) return { exact, closest: [] };
  const closest = REACTOR_PROJECTS.map((p) => {
    const matchedSkills = selected.filter((s) => p.skills.includes(s));
    return { ...p, matchedCount: matchedSkills.length, matchedSkills };
  })
    .filter((p) => p.matchedCount > 0)
    .sort((a, b) => b.matchedCount - a.matchedCount)
    .slice(0, 3);
  return { exact: [], closest };
}

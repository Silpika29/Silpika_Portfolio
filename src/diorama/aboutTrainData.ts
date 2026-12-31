export type AboutCardId = 'roots' | 'study' | 'build' | 'teamwork' | 'off-duty';

export interface AboutTrainCard {
  id: AboutCardId;
  keyNum: number;
  label: string;
  objectLabel: string;
  line: string;
  color: string;
}

/**
 * Exact approved 5 first-person lines grounded strictly in src/content.ts.
 */
export const ABOUT_TRAIN_CARDS: AboutTrainCard[] = [
  {
    id: 'roots',
    keyNum: 1,
    label: 'Roots (Tirupati)',
    objectLabel: 'Seven-hills model',
    line: "I'm Silpika Jattimyni, based in Tirupati, Andhra Pradesh — under the quiet silhouette of the seven hills.",
    color: '#E8862E',
  },
  {
    id: 'study',
    keyNum: 2,
    label: 'Study',
    objectLabel: 'College books',
    line: "I'm pursuing B.Tech in AI & ML at Panimalar Engineering College, Chennai (2023–2027), with a CGPA of 8.86/10.",
    color: '#F7C843',
  },
  {
    id: 'build',
    keyNum: 3,
    label: 'Build',
    objectLabel: 'Mini rover',
    line: 'I build with Python, Java, SQL, ML, FastAPI, and React — from a NARL, ISRO research prototype to projects like Mine Minds, RythuVani, and Education Support.',
    color: '#3E8C84',
  },
  {
    id: 'teamwork',
    keyNum: 4,
    label: 'Teamwork',
    objectLabel: 'GLITCH badge',
    line: "I'm Co-founder & Vice President of GLITCH Club, an SIH 2026 participant, and won Best Project Award for Education Support.",
    color: '#E0452F',
  },
  {
    id: 'off-duty',
    keyNum: 5,
    label: 'Off duty (bikes)',
    objectLabel: 'Green bike',
    line: 'When I close the laptop, I unwind with quiet night rides past the hills and viewpoint.',
    color: '#52C446',
  },
];

/**
 * Verified facts for Journey: "Living pop-up book" (sourced verbatim from src/content.ts
 * and the user-supplied trophy photo engraving photo5.jpg).
 *
 * Phase A builds: Cover, Page turn, and Spread 1 (Class X).
 * Phase B (after "next") will add Spread 2 (Class XII), Spread 3 (B.Tech), and End.
 */

export type BookSpreadId = 'cover' | 's1' | 's2' | 's3' | 'end';

export interface BookSpreadInfo {
  id: Exclude<BookSpreadId, 'cover' | 'end'>;
  pageNumber: number;
  pageLabel: string;
  year: string;
  name: string;
  marks: string;
  line: string;
  accent: string;
  tabLabel: string;
  tabDoneLabel: string;
  lampColor: string;
  availableInPhaseA: boolean;
}

export const BOOK_SPREADS: BookSpreadInfo[] = [
  {
    id: 's1',
    pageNumber: 1,
    pageLabel: 'Page 1 of 3',
    year: '2020–21',
    name: 'Bharatiya Vidya Bhavan, SV Vidyalaya',
    marks: 'Class X · 84%',
    line: 'Athletics champion in Class V, 2015-16.',
    accent: '#E8862E',
    tabLabel: 'Ring the bell',
    tabDoneLabel: 'Bell rang!',
    lampColor: '#FFE7A8',
    availableInPhaseA: true,
  },
  {
    id: 's2',
    pageNumber: 2,
    pageLabel: 'Page 2 of 3',
    year: '2022–23',
    name: 'Viswasai Jr. College',
    marks: 'Class XII · 91.6%',
    line: 'Higher Secondary Education.',
    accent: '#F7C843',
    tabLabel: 'Switch on window',
    tabDoneLabel: 'Window lit!',
    lampColor: '#FFCB7D',
    availableInPhaseA: false,
  },
  {
    id: 's3',
    pageNumber: 3,
    pageLabel: 'Page 3 of 3',
    year: '2023–27',
    name: 'Panimalar Engineering College, Chennai',
    marks: 'B.Tech AI & ML · CGPA 8.86/10',
    line: 'Expected 2027 · Co-founder & VP, GLITCH Club.',
    accent: '#3E8C84',
    tabLabel: 'Toss the cap',
    tabDoneLabel: 'Cap tossed!',
    lampColor: '#8EDBD4',
    availableInPhaseA: false,
  },
];

export const BOOK_ORDER_PHASE_A: BookSpreadId[] = ['cover', 's1'];

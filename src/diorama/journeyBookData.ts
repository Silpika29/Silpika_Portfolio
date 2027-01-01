/**
 * Verified facts for Journey: "Living pop-up book" (sourced verbatim from src/content.ts
 * and the user-supplied trophy photo engraving photo5.jpg).
 *
 * Full Phase A + B: Cover, S1 (Class X), S2 (Class XII), S3 (B.Tech AI & ML), End ("What's next?").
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
  tabShort: string;
  lampColor: string;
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
    tabShort: 'RING BELL ▸',
    lampColor: '#FFE7A8',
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
    tabShort: 'LIGHT ON ▸',
    lampColor: '#FFBA66',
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
    tabShort: 'TOSS CAP ▸',
    lampColor: '#7FD8D0',
  },
];

export const BOOK_ORDER: BookSpreadId[] = ['cover', 's1', 's2', 's3', 'end'];

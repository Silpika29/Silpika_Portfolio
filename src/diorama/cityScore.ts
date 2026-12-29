export type ScoredProjectId =
  | 'mine-minds'
  | 'rythuvani'
  | 'nomadcare'
  | 'education-support'
  | 'saree-try-on';

export const SCORED_PROJECT_IDS: ScoredProjectId[] = [
  'mine-minds',
  'rythuvani',
  'nomadcare',
  'education-support',
  'saree-try-on',
];

export const MAX_STARS_PER_GAME = 3;
export const TOTAL_MAX_CITY_STARS = SCORED_PROJECT_IDS.length * MAX_STARS_PER_GAME;

const STORAGE_KEY = 'silpika-project-city-score-v1';

export type CityScoreState = Record<ScoredProjectId, number>;

export function emptyCityScore(): CityScoreState {
  return {
    'mine-minds': 0,
    rythuvani: 0,
    nomadcare: 0,
    'education-support': 0,
    'saree-try-on': 0,
  };
}

export function loadCityScore(): CityScoreState {
  const base = emptyCityScore();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Record<string, unknown>>;
    for (const id of SCORED_PROJECT_IDS) {
      const val = parsed[id];
      if (typeof val === 'number' && Number.isFinite(val)) {
        base[id] = Math.max(0, Math.min(MAX_STARS_PER_GAME, Math.round(val)));
      }
    }
  } catch {
    // Ignore storage access errors in private/restricted browsers
  }
  return base;
}

export function saveCityScore(state: CityScoreState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage access errors
  }
}

export function clearCityScore(): CityScoreState {
  const cleared = emptyCityScore();
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
  return cleared;
}

export function getTotalCityStars(state: CityScoreState): number {
  return SCORED_PROJECT_IDS.reduce((sum, id) => sum + (state[id] || 0), 0);
}

/** 3★ = 3 lives left on win, 2★ = 2 lives, 1★ = 1 life, 0★ = lose */
export function starsForMineMinds(won: boolean, livesLeft: number): number {
  if (!won) return 0;
  return Math.max(1, Math.min(3, livesLeft));
}

/** 3★ = 8/8, 2★ = 6–7/8, 1★ = 1–5/8, 0★ = 0/8 */
export function starsForRythuVani(score: number, total: number): number {
  if (score <= 0) return 0;
  if (score >= total) return 3;
  if (score >= total - 2) return 2;
  return 1;
}

/** 3★ = 3/3, 2★ = 2/3, 1★ = 1/3, 0★ = 0/3 */
export function starsForNomadCare(score: number, total: number): number {
  if (score <= 0) return 0;
  if (score >= total) return 3;
  if (score >= 2) return 2;
  return 1;
}

export function formatStarRow(earned: number): string {
  const clamped = Math.max(0, Math.min(3, earned));
  return '★'.repeat(clamped) + '☆'.repeat(3 - clamped);
}

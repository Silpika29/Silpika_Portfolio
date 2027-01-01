export interface SwatchOption {
  id: string;
  label: string;
  hex: string;
}

export const BIKE_MODEL_URL = '/models/bike.glb';

/** Exact CC BY 4.0 credit copied verbatim from vinish.dev/free-3d-models/motorcycles & GLB asset.copyright */
export const BIKE_MODEL_CREDIT =
  '"Sport Motorcycle" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0';

export const BIKE_COLORS: SwatchOption[] = [
  { id: 'emerald', label: 'Emerald', hex: '#2EB838' },
  { id: 'saffron', label: 'Saffron', hex: '#E8862E' },
  { id: 'red', label: 'Crimson', hex: '#C81E2B' },
  { id: 'teal', label: 'Teal', hex: '#2B8F85' },
];

export const HELMET_COLORS: SwatchOption[] = [
  { id: 'cream', label: 'Cream', hex: '#EFE6D2' },
  { id: 'obsidian', label: 'Obsidian', hex: '#1E1D1C' },
  { id: 'sun', label: 'Yellow', hex: '#F7C843' },
  { id: 'teal', label: 'Teal', hex: '#3E8C84' },
];

export interface OffDutyStyle {
  bikeColorId: string;
  helmetColorId: string;
}

const STYLE_KEY = 'portfolio:offDutyStyle';
const BEST_DIST_KEY = 'portfolio:offDutyBestDistM';

export function loadOffDutyStyle(): OffDutyStyle {
  try {
    const raw = window.localStorage.getItem(STYLE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<OffDutyStyle>;
      const bikeOk = BIKE_COLORS.some((c) => c.id === parsed.bikeColorId);
      const helmOk = HELMET_COLORS.some((c) => c.id === parsed.helmetColorId);
      if (bikeOk && helmOk) {
        return {
          bikeColorId: parsed.bikeColorId!,
          helmetColorId: parsed.helmetColorId!,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { bikeColorId: 'emerald', helmetColorId: 'cream' };
}

export function saveOffDutyStyle(style: OffDutyStyle): void {
  try {
    window.localStorage.setItem(STYLE_KEY, JSON.stringify(style));
  } catch {
    // ignore storage errors
  }
}

export function loadBestDistanceM(): number {
  try {
    const raw = window.localStorage.getItem(BEST_DIST_KEY);
    const n = raw ? Number(raw) : 0;
    return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
  } catch {
    return 0;
  }
}

export function saveBestDistanceM(distM: number): number {
  const prev = loadBestDistanceM();
  const next = Math.max(prev, Math.round(distM));
  try {
    window.localStorage.setItem(BEST_DIST_KEY, String(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function getBikeHex(id: string): string {
  return BIKE_COLORS.find((c) => c.id === id)?.hex ?? BIKE_COLORS[0].hex;
}

export function getHelmetHex(id: string): string {
  return HELMET_COLORS.find((c) => c.id === id)?.hex ?? HELMET_COLORS[0].hex;
}

/**
 * Five verified lines from src/content.ts (zero claims of a licence, real trips, or owning a bike).
 */
export interface ZoneBadge {
  id: 'tirupati' | 'study' | 'build' | 'team' | 'bikes';
  label: string;
  line: string;
  /** Distance threshold (metres) when the badge pops once during the endless ride. */
  unlockAtM: number;
}

export const OFF_DUTY_BADGES: ZoneBadge[] = [
  {
    id: 'tirupati',
    label: 'Tirupati',
    line: 'Aspiring AI/ML Engineer from Tirupati, Andhra Pradesh, India.',
    unlockAtM: 120,
  },
  {
    id: 'study',
    label: 'Study',
    line: 'B.Tech AI & ML, Panimalar Engineering College, Chennai (2023–27), CGPA 8.86/10.',
    unlockAtM: 1050,
  },
  {
    id: 'build',
    label: 'Build',
    line: 'Built Mine Minds, RythuVani, NomadCare, Education Support & Saree Try-On.',
    unlockAtM: 2050,
  },
  {
    id: 'team',
    label: 'Team',
    line: 'Co-founder & Vice President – GLITCH Club · Best Project Award.',
    unlockAtM: 3050,
  },
  {
    id: 'bikes',
    label: 'Bikes',
    line: 'Bikes are my favourite way to unwind off duty.',
    unlockAtM: 4050,
  },
];

export interface RideZone {
  id: 'tirupati' | 'fields' | 'river' | 'highway' | 'city';
  name: string;
  skyHex: string;
  fogHex: string;
  groundHex: string;
  sunMoonHex: string;
  accentHex: string;
}

/** Five scenic zones cycling every 1 km (1000 m), fading smoothly between them forever. */
export const RIDE_ZONES: RideZone[] = [
  {
    id: 'tirupati',
    name: 'Tirupati hills',
    skyHex: '#0C1220',
    fogHex: '#152030',
    groundHex: '#1D2F27',
    sunMoonHex: '#FFF4C8',
    accentHex: '#F7C843',
  },
  {
    id: 'fields',
    name: 'Fields',
    skyHex: '#122026',
    fogHex: '#1B3A2C',
    groundHex: '#25522D',
    sunMoonHex: '#FFE9A8',
    accentHex: '#7BC950',
  },
  {
    id: 'river',
    name: 'River bridge',
    skyHex: '#0B1D30',
    fogHex: '#123850',
    groundHex: '#0B3E5A',
    sunMoonHex: '#D8F1FF',
    accentHex: '#5BB0A6',
  },
  {
    id: 'highway',
    name: 'Highway',
    skyHex: '#3A1F28',
    fogHex: '#593126',
    groundHex: '#3D2A20',
    sunMoonHex: '#FF9E5A',
    accentHex: '#E8862E',
  },
  {
    id: 'city',
    name: 'City',
    skyHex: '#090C18',
    fogHex: '#1C1A32',
    groundHex: '#1C182A',
    sunMoonHex: '#E8ECFF',
    accentHex: '#FF5C8D',
  },
];

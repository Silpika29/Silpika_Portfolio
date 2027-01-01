export interface SwatchOption {
  id: string;
  label: string;
  hex: string;
}

export const BIKE_COLORS: SwatchOption[] = [
  { id: 'emerald', label: 'Emerald', hex: '#46C93A' },
  { id: 'saffron', label: 'Saffron', hex: '#E8862E' },
  { id: 'red', label: 'Crimson', hex: '#E0452F' },
  { id: 'teal', label: 'Teal', hex: '#3E8C84' },
];

export const HELMET_COLORS: SwatchOption[] = [
  { id: 'cream', label: 'Cream', hex: '#EFE6D2' },
  { id: 'obsidian', label: 'Obsidian', hex: '#23201E' },
  { id: 'sun', label: 'Yellow', hex: '#F7C843' },
  { id: 'teal', label: 'Teal', hex: '#3E8C84' },
];

export interface OffDutyStyle {
  bikeColorId: string;
  helmetColorId: string;
}

const STYLE_KEY = 'portfolio:offDutyStyle';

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
}

export const OFF_DUTY_BADGES: ZoneBadge[] = [
  {
    id: 'tirupati',
    label: 'Tirupati',
    line: 'Aspiring AI/ML Engineer from Tirupati, Andhra Pradesh, India.',
  },
  {
    id: 'study',
    label: 'Study',
    line: 'B.Tech AI & ML, Panimalar Engineering College, Chennai (2023–27), CGPA 8.86/10.',
  },
  {
    id: 'build',
    label: 'Build',
    line: 'Built Mine Minds, RythuVani, NomadCare, Education Support & Saree Try-On.',
  },
  {
    id: 'team',
    label: 'Team',
    line: 'Co-founder & Vice President – GLITCH Club · Best Project Award.',
  },
  {
    id: 'bikes',
    label: 'Bikes',
    line: 'Bikes are my favourite way to unwind off duty.',
  },
];

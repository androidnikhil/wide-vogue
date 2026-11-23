export interface SizeChartEntry {
  value: string;
  size: string;
  name: string;
  heightInches: string;
  heightCm: string;
  poshakDiameter: string;
  poshakCm: string;
  mukutSize: string;
  bansuriSize: string;
  badge: string | null;
  isPopular?: boolean;
}

export const LADDU_GOPAL_SIZE_NUMBERS = [
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
] as const;

export const LADDU_GOPAL_SIZE_SET = new Set<string>(LADDU_GOPAL_SIZE_NUMBERS);

export const LADDU_GOPAL_SIZE_CHART: SizeChartEntry[] = [
  {
    value: '0',
    size: '0 No.',
    name: 'Mini / Chhota Bal Gopal',
    heightInches: '1.5" - 2.0"',
    heightCm: '3.8 - 5.0 cm',
    poshakDiameter: '4.0" - 5.0"',
    poshakCm: '10 - 13 cm',
    mukutSize: '0 No. (Smallest)',
    bansuriSize: '1.5" - 2.0"',
    badge: 'Popular',
  },
  {
    value: '1',
    size: '1 No.',
    name: '1 Number Laddu Gopal',
    heightInches: '2.0" - 2.5"',
    heightCm: '5.0 - 6.5 cm',
    poshakDiameter: '5.0" - 6.0"',
    poshakCm: '13 - 15 cm',
    mukutSize: '1 No.',
    bansuriSize: '2.0" - 2.5"',
    badge: null,
  },
  {
    value: '2',
    size: '2 No.',
    name: '2 Number Laddu Gopal',
    heightInches: '2.5" - 3.2"',
    heightCm: '6.5 - 8.0 cm',
    poshakDiameter: '6.0" - 7.0"',
    poshakCm: '15 - 18 cm',
    mukutSize: '2 No.',
    bansuriSize: '2.5" - 3.0"',
    badge: 'Most Popular',
    isPopular: true,
  },
  {
    value: '3',
    size: '3 No.',
    name: '3 Number Laddu Gopal',
    heightInches: '3.2" - 4.0"',
    heightCm: '8.0 - 10.0 cm',
    poshakDiameter: '7.0" - 8.5"',
    poshakCm: '18 - 22 cm',
    mukutSize: '3 No.',
    bansuriSize: '3.0" - 3.5"',
    badge: 'Most Popular',
  },
  {
    value: '4',
    size: '4 No.',
    name: '4 Number Laddu Gopal',
    heightInches: '4.0" - 4.8"',
    heightCm: '10.0 - 12.0 cm',
    poshakDiameter: '8.5" - 10.0"',
    poshakCm: '22 - 25 cm',
    mukutSize: '4 No.',
    bansuriSize: '3.5" - 4.0"',
    badge: 'Popular',
  },
  {
    value: '5',
    size: '5 No.',
    name: '5 Number Laddu Gopal',
    heightInches: '4.8" - 5.8"',
    heightCm: '12.0 - 15.0 cm',
    poshakDiameter: '10.0" - 12.0"',
    poshakCm: '25 - 30 cm',
    mukutSize: '5 No.',
    bansuriSize: '4.0" - 5.0"',
    badge: null,
  },
  {
    value: '6',
    size: '6 No.',
    name: '6 Number Laddu Gopal',
    heightInches: '5.8" - 7.0"',
    heightCm: '15.0 - 18.0 cm',
    poshakDiameter: '12.0" - 14.0"',
    poshakCm: '30 - 35 cm',
    mukutSize: '6 No.',
    bansuriSize: '5.0" - 6.0"',
    badge: null,
  },
  {
    value: '7',
    size: '7 No.',
    name: '7 Number Laddu Gopal',
    heightInches: '7.0" - 8.0"',
    heightCm: '18.0 - 20.5 cm',
    poshakDiameter: '14.0" - 15.5"',
    poshakCm: '35 - 39 cm',
    mukutSize: '7 No.',
    bansuriSize: '6.0" - 6.5"',
    badge: 'Large Seva',
  },
  {
    value: '8',
    size: '8 No.',
    name: '8 Number Laddu Gopal',
    heightInches: '8.0" - 9.0"',
    heightCm: '20.5 - 23.0 cm',
    poshakDiameter: '15.5" - 17.5"',
    poshakCm: '39 - 44 cm',
    mukutSize: '8 No.',
    bansuriSize: '6.5" - 7.5"',
    badge: 'Mandir Special',
  },
  {
    value: '9',
    size: '9 No.',
    name: '9 Number Laddu Gopal',
    heightInches: '9.0" - 10.5"',
    heightCm: '23.0 - 26.5 cm',
    poshakDiameter: '17.5" - 19.5"',
    poshakCm: '44 - 50 cm',
    mukutSize: '9 No.',
    bansuriSize: '7.5" - 8.5"',
    badge: 'Mandir Special',
  },
  {
    value: '10',
    size: '10 No.',
    name: '10 Number Laddu Gopal',
    heightInches: '10.5" - 12.0"',
    heightCm: '26.5 - 30.5 cm',
    poshakDiameter: '19.5" - 22.0"',
    poshakCm: '50 - 56 cm',
    mukutSize: '10 No.',
    bansuriSize: '8.5" - 9.5"',
    badge: 'Grand Vigraha',
  },
];

/**
 * Normalizes strings like "2 No.", "2 no", "2" into the canonical numeric string "2".
 */
export function cleanSizeValue(size?: string): string {
  if (!size) return '';
  return size.toLowerCase().replace(/no\.?/gi, '').replace(/\+/g, '').trim();
}

/**
 * Sorts deity sizes numerically (0, 1, 2, ..., 9, 10) instead of lexicographically (0, 1, 10, 2).
 */
export function sortSizesNumerically(sizes: string[]): string[] {
  return [...sizes].sort((a, b) => {
    const na = parseFloat(cleanSizeValue(a));
    const nb = parseFloat(cleanSizeValue(b));
    if (!isNaN(na) && !isNaN(nb)) return na - nb;
    if (!isNaN(na)) return -1;
    if (!isNaN(nb)) return 1;
    return a.localeCompare(b);
  });
}


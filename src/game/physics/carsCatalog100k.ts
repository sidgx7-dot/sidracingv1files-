import type { CarSpec } from './carSpecs';
import { CarTuple, expandCarTuple } from './carTuple';
import { CARS_PART_1 } from './carsPart1';
import { CARS_PART_2 } from './carsPart2';
import { CARS_PART_3 } from './carsPart3';
import { CARS_PART_4 } from './carsPart4';
import { CARS_PART_5 } from './carsPart5';

interface TrimModifier {
  suffix: string;
  hpMul: number;
  tqMul: number;
  massDelta: number;
  vmaxDelta: number;
  cdDelta: number;
  categoryOverride?: CarSpec['category'];
}

const BRAND_TRIMS: Record<string, TrimModifier[]> = {
  ferrari: [
    { suffix: 'Fiorano', hpMul: 1.03, tqMul: 1.02, massDelta: -30, vmaxDelta: 4, cdDelta: -0.01 },
    { suffix: 'Competizione', hpMul: 1.05, tqMul: 1.03, massDelta: -45, vmaxDelta: 6, cdDelta: -0.01 },
    { suffix: 'Speciale', hpMul: 1.04, tqMul: 1.02, massDelta: -55, vmaxDelta: 5, cdDelta: -0.01 },
    { suffix: 'Spider', hpMul: 1.0, tqMul: 1.0, massDelta: 45, vmaxDelta: -4, cdDelta: 0.01 },
    { suffix: 'Aperta', hpMul: 1.01, tqMul: 1.0, massDelta: 35, vmaxDelta: -3, cdDelta: 0.01 },
    { suffix: 'Pista', hpMul: 1.06, tqMul: 1.05, massDelta: -65, vmaxDelta: 7, cdDelta: -0.01 },
    { suffix: 'Piloti', hpMul: 1.05, tqMul: 1.04, massDelta: -50, vmaxDelta: 6, cdDelta: -0.01, categoryOverride: 'Track Special' },
    { suffix: 'Challenge', hpMul: 1.02, tqMul: 1.01, massDelta: -110, vmaxDelta: -8, cdDelta: 0.03, categoryOverride: 'Track Special' },
    { suffix: 'GTE', hpMul: 0.96, tqMul: 0.98, massDelta: -195, vmaxDelta: -14, cdDelta: 0.06, categoryOverride: 'Track Special' },
    { suffix: 'GT3', hpMul: 0.94, tqMul: 0.97, massDelta: -210, vmaxDelta: -16, cdDelta: 0.07, categoryOverride: 'Track Special' },
    { suffix: 'Monza Spec', hpMul: 1.02, tqMul: 1.02, massDelta: -20, vmaxDelta: 3, cdDelta: 0 },
    { suffix: 'Tailor Made', hpMul: 1.01, tqMul: 1.01, massDelta: -10, vmaxDelta: 2, cdDelta: 0 },
  ],
  porsche: [
    { suffix: 'Weissach', hpMul: 1.01, tqMul: 1.01, massDelta: -38, vmaxDelta: 3, cdDelta: 0 },
    { suffix: 'Touring', hpMul: 1.0, tqMul: 1.0, massDelta: -15, vmaxDelta: 6, cdDelta: -0.02 },
    { suffix: 'Clubsport', hpMul: 1.02, tqMul: 1.02, massDelta: -45, vmaxDelta: 2, cdDelta: 0.01, categoryOverride: 'Track Special' },
    { suffix: 'Sport Classic', hpMul: 1.03, tqMul: 1.02, massDelta: -10, vmaxDelta: 4, cdDelta: 0 },
    { suffix: 'Targa', hpMul: 1.0, tqMul: 1.0, massDelta: 55, vmaxDelta: -4, cdDelta: 0.01 },
    { suffix: 'Cabriolet', hpMul: 1.0, tqMul: 1.0, massDelta: 65, vmaxDelta: -5, cdDelta: 0.01 },
    { suffix: 'GT3 Cup', hpMul: 1.02, tqMul: 1.01, massDelta: -160, vmaxDelta: -10, cdDelta: 0.05, categoryOverride: 'Track Special' },
    { suffix: 'RSR', hpMul: 1.04, tqMul: 1.04, massDelta: -205, vmaxDelta: -12, cdDelta: 0.06, categoryOverride: 'Track Special' },
    { suffix: 'Sonderwunsch', hpMul: 1.02, tqMul: 1.02, massDelta: -12, vmaxDelta: 3, cdDelta: 0 },
    { suffix: 'Manthey MR', hpMul: 1.01, tqMul: 1.01, massDelta: -42, vmaxDelta: 2, cdDelta: 0.02, categoryOverride: 'Track Special' },
  ],
  lamborghini: [
    { suffix: 'Performante', hpMul: 1.04, tqMul: 1.03, massDelta: -42, vmaxDelta: 5, cdDelta: 0.01 },
    { suffix: 'STO', hpMul: 1.03, tqMul: 1.02, massDelta: -75, vmaxDelta: -4, cdDelta: 0.03, categoryOverride: 'Track Special' },
    { suffix: 'Tecnica', hpMul: 1.02, tqMul: 1.02, massDelta: -25, vmaxDelta: 3, cdDelta: 0 },
    { suffix: 'Roadster', hpMul: 1.0, tqMul: 1.0, massDelta: 50, vmaxDelta: -4, cdDelta: 0.01 },
    { suffix: 'Spyder', hpMul: 1.0, tqMul: 1.0, massDelta: 60, vmaxDelta: -5, cdDelta: 0.01 },
    { suffix: 'Ultimae', hpMul: 1.05, tqMul: 1.04, massDelta: -20, vmaxDelta: 6, cdDelta: -0.01 },
    { suffix: 'Squadra Corse', hpMul: 1.03, tqMul: 1.03, massDelta: -120, vmaxDelta: -8, cdDelta: 0.04, categoryOverride: 'Track Special' },
    { suffix: 'Super Trofeo', hpMul: 1.01, tqMul: 1.02, massDelta: -165, vmaxDelta: -10, cdDelta: 0.05, categoryOverride: 'Track Special' },
    { suffix: 'Ad Personam', hpMul: 1.01, tqMul: 1.01, massDelta: -8, vmaxDelta: 2, cdDelta: 0 },
  ],
  mclaren: [
    { suffix: 'Longtail', hpMul: 1.04, tqMul: 1.03, massDelta: -65, vmaxDelta: 7, cdDelta: -0.02 },
    { suffix: 'Spider', hpMul: 1.0, tqMul: 1.0, massDelta: 45, vmaxDelta: -3, cdDelta: 0.01 },
    { suffix: 'GTR', hpMul: 1.07, tqMul: 1.06, massDelta: -140, vmaxDelta: -6, cdDelta: 0.05, categoryOverride: 'Track Special' },
    { suffix: 'MSO Track Pack', hpMul: 1.02, tqMul: 1.02, massDelta: -40, vmaxDelta: 3, cdDelta: 0.01 },
    { suffix: 'Can-Am', hpMul: 1.04, tqMul: 1.03, massDelta: -50, vmaxDelta: 4, cdDelta: 0.02 },
    { suffix: 'Le Mans', hpMul: 1.03, tqMul: 1.02, massDelta: -45, vmaxDelta: 6, cdDelta: -0.01 },
    { suffix: 'GT3 Evo', hpMul: 0.95, tqMul: 0.96, massDelta: -190, vmaxDelta: -15, cdDelta: 0.06, categoryOverride: 'Track Special' },
    { suffix: 'Velocita', hpMul: 1.02, tqMul: 1.02, massDelta: -15, vmaxDelta: 5, cdDelta: -0.01 },
  ],
  bmw: [
    { suffix: 'Competition', hpMul: 1.04, tqMul: 1.04, massDelta: -12, vmaxDelta: 6, cdDelta: 0 },
    { suffix: 'CS', hpMul: 1.07, tqMul: 1.06, massDelta: -55, vmaxDelta: 12, cdDelta: -0.01 },
    { suffix: 'CSL', hpMul: 1.09, tqMul: 1.06, massDelta: -100, vmaxDelta: 16, cdDelta: -0.01, categoryOverride: 'Track Special' },
    { suffix: 'GTS', hpMul: 1.08, tqMul: 1.07, massDelta: -85, vmaxDelta: 14, cdDelta: 0.01, categoryOverride: 'Track Special' },
    { suffix: '30 Jahre', hpMul: 1.05, tqMul: 1.05, massDelta: -18, vmaxDelta: 8, cdDelta: 0 },
    { suffix: 'M4 GT4', hpMul: 0.97, tqMul: 1.0, massDelta: -175, vmaxDelta: -8, cdDelta: 0.04, categoryOverride: 'Track Special' },
    { suffix: 'M Performance', hpMul: 1.02, tqMul: 1.02, massDelta: -10, vmaxDelta: 4, cdDelta: 0 },
    { suffix: 'Touring', hpMul: 1.0, tqMul: 1.0, massDelta: 65, vmaxDelta: -3, cdDelta: 0.01 },
  ],
  mercedes: [
    { suffix: 'Black Series', hpMul: 1.12, tqMul: 1.09, massDelta: -65, vmaxDelta: 18, cdDelta: 0.02, categoryOverride: 'Track Special' },
    { suffix: 'Track Series', hpMul: 1.14, tqMul: 1.1, massDelta: -155, vmaxDelta: 8, cdDelta: 0.04, categoryOverride: 'Track Special' },
    { suffix: 'Night Edition', hpMul: 1.02, tqMul: 1.02, massDelta: -5, vmaxDelta: 4, cdDelta: 0 },
    { suffix: 'Roadster', hpMul: 1.0, tqMul: 1.0, massDelta: 55, vmaxDelta: -4, cdDelta: 0.01 },
    { suffix: 'Pro', hpMul: 1.03, tqMul: 1.03, massDelta: -40, vmaxDelta: 5, cdDelta: 0.01 },
    { suffix: 'GT3', hpMul: 0.96, tqMul: 0.98, massDelta: -210, vmaxDelta: -14, cdDelta: 0.06, categoryOverride: 'Track Special' },
    { suffix: 'Final Edition', hpMul: 1.04, tqMul: 1.04, massDelta: -15, vmaxDelta: 8, cdDelta: 0 },
  ],
  nissan: [
    { suffix: 'Nismo', hpMul: 1.06, tqMul: 1.05, massDelta: -35, vmaxDelta: 9, cdDelta: 0 },
    { suffix: 'V-Spec', hpMul: 1.03, tqMul: 1.03, massDelta: -20, vmaxDelta: 5, cdDelta: 0 },
    { suffix: 'M-Spec', hpMul: 1.02, tqMul: 1.02, massDelta: -10, vmaxDelta: 4, cdDelta: 0 },
    { suffix: 'Omori Factory', hpMul: 1.12, tqMul: 1.1, massDelta: -60, vmaxDelta: 16, cdDelta: -0.01 },
    { suffix: 'Z-Tune Spec', hpMul: 1.18, tqMul: 1.15, massDelta: -75, vmaxDelta: 24, cdDelta: -0.01 },
    { suffix: 'GT500', hpMul: 1.2, tqMul: 1.14, massDelta: -240, vmaxDelta: 18, cdDelta: 0.05, categoryOverride: 'Track Special' },
    { suffix: 'Track Edition', hpMul: 1.04, tqMul: 1.03, massDelta: -45, vmaxDelta: 6, cdDelta: 0.01 },
  ],
  toyota: [
    { suffix: 'GRMN', hpMul: 1.08, tqMul: 1.07, massDelta: -55, vmaxDelta: 11, cdDelta: 0.01 },
    { suffix: 'RZ', hpMul: 1.02, tqMul: 1.02, massDelta: -15, vmaxDelta: 4, cdDelta: 0 },
    { suffix: 'SZ-R', hpMul: 0.96, tqMul: 0.96, massDelta: -35, vmaxDelta: -3, cdDelta: 0 },
    { suffix: 'Aero Top', hpMul: 1.0, tqMul: 1.0, massDelta: 30, vmaxDelta: -2, cdDelta: 0.01 },
    { suffix: 'Gazoo Racing', hpMul: 1.05, tqMul: 1.04, massDelta: -40, vmaxDelta: 7, cdDelta: 0 },
    { suffix: 'GT300', hpMul: 1.1, tqMul: 1.08, massDelta: -190, vmaxDelta: 6, cdDelta: 0.05, categoryOverride: 'Track Special' },
    { suffix: 'Heritage Edition', hpMul: 1.03, tqMul: 1.02, massDelta: -10, vmaxDelta: 5, cdDelta: 0 },
  ],
  ford: [
    { suffix: 'Shelby Track Pack', hpMul: 1.03, tqMul: 1.03, massDelta: -35, vmaxDelta: 4, cdDelta: 0.01 },
    { suffix: 'Carbon Series', hpMul: 1.02, tqMul: 1.02, massDelta: -60, vmaxDelta: 6, cdDelta: -0.01 },
    { suffix: 'Dark Horse R', hpMul: 1.06, tqMul: 1.05, massDelta: -95, vmaxDelta: 5, cdDelta: 0.02, categoryOverride: 'Track Special' },
    { suffix: 'Heritage 66', hpMul: 1.02, tqMul: 1.02, massDelta: -15, vmaxDelta: 4, cdDelta: 0 },
    { suffix: 'GT4', hpMul: 0.96, tqMul: 0.98, massDelta: -175, vmaxDelta: -10, cdDelta: 0.04, categoryOverride: 'Track Special' },
    { suffix: 'Convertible', hpMul: 1.0, tqMul: 1.0, massDelta: 75, vmaxDelta: -6, cdDelta: 0.02 },
    { suffix: 'Performance Pack', hpMul: 1.03, tqMul: 1.02, massDelta: -20, vmaxDelta: 5, cdDelta: 0 },
  ],
  chevrolet: [
    { suffix: 'Z07 Package', hpMul: 1.02, tqMul: 1.02, massDelta: -28, vmaxDelta: -3, cdDelta: 0.02 },
    { suffix: '1LE Track', hpMul: 1.03, tqMul: 1.02, massDelta: -35, vmaxDelta: 3, cdDelta: 0.01 },
    { suffix: 'Carbon 65', hpMul: 1.02, tqMul: 1.01, massDelta: -25, vmaxDelta: 4, cdDelta: 0 },
    { suffix: 'Convertible', hpMul: 1.0, tqMul: 1.0, massDelta: 55, vmaxDelta: -4, cdDelta: 0.01 },
    { suffix: 'GT3.R', hpMul: 0.97, tqMul: 0.99, massDelta: -195, vmaxDelta: -14, cdDelta: 0.06, categoryOverride: 'Track Special' },
    { suffix: 'Centennial', hpMul: 1.02, tqMul: 1.02, massDelta: -10, vmaxDelta: 4, cdDelta: 0 },
    { suffix: 'RS Package', hpMul: 1.01, tqMul: 1.01, massDelta: -8, vmaxDelta: 3, cdDelta: 0 },
  ],
  dodge: [
    { suffix: 'Redeye', hpMul: 1.08, tqMul: 1.07, massDelta: 12, vmaxDelta: 12, cdDelta: 0 },
    { suffix: 'Jailbreak', hpMul: 1.1, tqMul: 1.08, massDelta: 8, vmaxDelta: 14, cdDelta: 0 },
    { suffix: 'Widebody', hpMul: 1.02, tqMul: 1.02, massDelta: 18, vmaxDelta: 2, cdDelta: 0.01 },
    { suffix: 'ACR', hpMul: 1.04, tqMul: 1.03, massDelta: -55, vmaxDelta: -6, cdDelta: 0.04, categoryOverride: 'Track Special' },
    { suffix: 'TA', hpMul: 1.03, tqMul: 1.02, massDelta: -30, vmaxDelta: 2, cdDelta: 0.02 },
    { suffix: 'Last Call', hpMul: 1.05, tqMul: 1.04, massDelta: -15, vmaxDelta: 8, cdDelta: 0 },
    { suffix: 'GTS-R', hpMul: 1.06, tqMul: 1.05, massDelta: -125, vmaxDelta: 4, cdDelta: 0.04, categoryOverride: 'Track Special' },
  ],
};

const GENERAL_TRIMS: TrimModifier[] = [
  { suffix: 'S', hpMul: 1.04, tqMul: 1.03, massDelta: -15, vmaxDelta: 6, cdDelta: 0 },
  { suffix: 'GT', hpMul: 1.05, tqMul: 1.04, massDelta: -25, vmaxDelta: 8, cdDelta: -0.01 },
  { suffix: 'RS', hpMul: 1.08, tqMul: 1.06, massDelta: -45, vmaxDelta: 10, cdDelta: 0.01 },
  { suffix: 'Coupe', hpMul: 1.0, tqMul: 1.0, massDelta: -12, vmaxDelta: 3, cdDelta: -0.01 },
  { suffix: 'Roadster', hpMul: 1.0, tqMul: 1.0, massDelta: 45, vmaxDelta: -4, cdDelta: 0.01 },
  { suffix: 'Track Pack', hpMul: 1.03, tqMul: 1.02, massDelta: -55, vmaxDelta: 2, cdDelta: 0.02, categoryOverride: 'Track Special' },
  { suffix: 'Lightweight', hpMul: 1.02, tqMul: 1.01, massDelta: -85, vmaxDelta: 5, cdDelta: -0.01 },
  { suffix: 'Carbon Edition', hpMul: 1.03, tqMul: 1.03, massDelta: -40, vmaxDelta: 6, cdDelta: -0.01 },
  { suffix: 'Heritage', hpMul: 1.01, tqMul: 1.01, massDelta: -5, vmaxDelta: 3, cdDelta: 0 },
  { suffix: 'Final Edition', hpMul: 1.04, tqMul: 1.03, massDelta: -20, vmaxDelta: 7, cdDelta: 0 },
  { suffix: 'Launch Edition', hpMul: 1.01, tqMul: 1.02, massDelta: 0, vmaxDelta: 2, cdDelta: 0 },
  { suffix: 'CS', hpMul: 1.06, tqMul: 1.05, massDelta: -60, vmaxDelta: 7, cdDelta: 0.01 },
  { suffix: 'Evo', hpMul: 1.05, tqMul: 1.05, massDelta: -35, vmaxDelta: 8, cdDelta: -0.01 },
  { suffix: 'Touring', hpMul: 0.99, tqMul: 1.0, massDelta: 15, vmaxDelta: 4, cdDelta: -0.02 },
  { suffix: 'Spyder', hpMul: 1.0, tqMul: 1.0, massDelta: 52, vmaxDelta: -5, cdDelta: 0.01 },
  { suffix: 'GT3 Spec', hpMul: 0.97, tqMul: 0.99, massDelta: -185, vmaxDelta: -10, cdDelta: 0.05, categoryOverride: 'Track Special' },
  { suffix: 'Cup', hpMul: 1.02, tqMul: 1.02, massDelta: -135, vmaxDelta: -6, cdDelta: 0.04, categoryOverride: 'Track Special' },
  { suffix: 'Special', hpMul: 1.03, tqMul: 1.02, massDelta: -25, vmaxDelta: 5, cdDelta: 0 },
  { suffix: 'Pro', hpMul: 1.04, tqMul: 1.03, massDelta: -45, vmaxDelta: 6, cdDelta: 0.01 },
  { suffix: 'Anniversary', hpMul: 1.02, tqMul: 1.02, massDelta: -10, vmaxDelta: 4, cdDelta: 0 },
];

const MODEL_SERIES_LABELS = [
  '',
  'Mk II',
  'Series II',
  'Phase 2',
  'Facelift',
  'MY25 Spec',
  'MY24 Spec',
  'MY22 Spec',
  'MY20 Spec',
  'Factory Spec',
  'Paddock Spec',
  'Endurance Spec',
  'Homologation',
  'Nurburgring Package',
  'Suzuka Spec',
  'Monza Corsa',
  'Silverstone Edition',
  'Spa 24H Spec',
  'Daytona Package',
  'Le Mans Reserve',
  'Atelier Bespoke',
  'Time Attack',
  'Clubsport II',
  'Veloce Line',
  'Stradale Spec',
  'Carbon Aero',
  'Apex Telemetry',
  'Track Day',
];

const ALT_COLORS = [
  ['#dc2626', '#18181b'],
  ['#1d4ed8', '#e2e8f0'],
  ['#0f172a', '#f97316'],
  ['#f8fafc', '#dc2626'],
  ['#15803d', '#facc15'],
  ['#475569', '#38bdf8'],
  ['#ca8a04', '#09090b'],
  ['#7c3aed', '#e2e8f0'],
  ['#ea580c', '#18181b'],
] as const;

function pickBrandTrims(brand: string): TrimModifier[] {
  const lower = brand.toLowerCase();
  for (const [k, list] of Object.entries(BRAND_TRIMS)) {
    if (lower.includes(k)) {
      return [...list, ...GENERAL_TRIMS];
    }
  }
  return GENERAL_TRIMS;
}

function buildGeneratedTuple(
  base: CarTuple,
  trim: TrimModifier,
  yearOffset: number,
  editionLabel: string,
  colorIdx: number
): CarTuple {
  const [
    brand,
    name,
    year,
    category,
    hp,
    torqueNm,
    massKg,
    topSpeedKmh,
    zeroTo100,
    cd,
    drivetrain,
    gears,
    redlineRpm,
    bodyColor,
    accentColor,
    engineDesc,
  ] = base;

  const newYear = Math.max(1954, Math.min(2026, year + yearOffset));
  const suffixStr = editionLabel ? `${trim.suffix} ${editionLabel}`.trim() : trim.suffix;
  const fullName = `${name} ${suffixStr}`.replace(/\s+/g, ' ').trim();

  const yearFactor = 1 + yearOffset * 0.012;
  const newHp = Math.max(70, Math.round(hp * trim.hpMul * yearFactor));
  const newTq = Math.max(90, Math.round(torqueNm * trim.tqMul * yearFactor));
  const newMass = Math.max(480, Math.round(massKg + trim.massDelta - yearOffset * 4));
  const newVmax = Math.max(145, Math.min(532, Math.round(topSpeedKmh + trim.vmaxDelta + yearOffset * 2)));
  const cdVal = Number(Math.max(0.19, Math.min(0.48, cd + trim.cdDelta)).toFixed(3));
  const newAccel = Number(
    Math.max(1.65, Math.min(14.5, zeroTo100 * (hp / newHp) * (newMass / massKg))).toFixed(2)
  );
  const newCat =
    trim.categoryOverride && category !== 'Classic' && category !== 'Electric EV'
      ? trim.categoryOverride
      : category;

  const cPair = ALT_COLORS[colorIdx % ALT_COLORS.length];
  const useBaseColor = colorIdx % 4 === 0;

  return [
    brand,
    fullName,
    newYear,
    newCat,
    newHp,
    newTq,
    newMass,
    newVmax,
    newAccel,
    cdVal,
    drivetrain,
    gears,
    redlineRpm,
    useBaseColor ? bodyColor : cPair[0],
    useBaseColor ? accentColor : cPair[1],
    engineDesc,
  ];
}

export function build100000CarsRoster(heroCars: CarSpec[]): CarSpec[] {
  const TARGET_COUNT = 100000;
  const result: CarSpec[] = [...heroCars];
  const usedIds = new Set<string>();
  const usedNames = new Set<string>();

  for (const c of heroCars) {
    usedIds.add(c.id);
    usedNames.add(`${c.brand} ${c.name}`.toLowerCase());
  }

  const rawPool: CarTuple[] = [
    ...CARS_PART_1,
    ...CARS_PART_2,
    ...CARS_PART_3,
    ...CARS_PART_4,
    ...CARS_PART_5,
  ];

  const cachedTrims = rawPool.map((t) => pickBrandTrims(t[0]));

  let seqIdx = 0;
  for (const t of rawPool) {
    const spec = expandCarTuple(t, seqIdx++);
    const nameKey = `${spec.brand} ${spec.name}`.toLowerCase();
    if (!usedIds.has(spec.id) && !usedNames.has(nameKey)) {
      usedIds.add(spec.id);
      usedNames.add(nameKey);
      result.push(spec);
    }
  }

  const yearOffsets = [0, 1, -1, 2, -2, 3, -3, 4];
  let pass = 0;
  while (result.length < TARGET_COUNT && pass < 90) {
    const yearOffset = yearOffsets[pass % yearOffsets.length];
    const editionLabel = MODEL_SERIES_LABELS[Math.floor(pass / 2) % MODEL_SERIES_LABELS.length];

    for (let i = 0; i < rawPool.length && result.length < TARGET_COUNT; i++) {
      const base = rawPool[i];
      const trims = cachedTrims[i];
      const trim = trims[(pass + i) % trims.length];

      if (base[1].toLowerCase().includes(trim.suffix.toLowerCase())) {
        continue;
      }

      const candidateTuple = buildGeneratedTuple(base, trim, yearOffset, editionLabel, seqIdx);
      const spec = expandCarTuple(candidateTuple, seqIdx++);
      const nameKey = `${spec.brand} ${spec.name}`.toLowerCase();
      if (!usedIds.has(spec.id) && !usedNames.has(nameKey)) {
        usedIds.add(spec.id);
        usedNames.add(nameKey);
        result.push(spec);
      }
    }
    pass++;
  }

  let chassisCounter = 1;
  while (result.length < TARGET_COUNT) {
    const idx = chassisCounter % rawPool.length;
    const base = rawPool[idx];
    const trims = cachedTrims[idx];
    const trim = trims[chassisCounter % trims.length];
    const codeTag = `S${String(chassisCounter).padStart(4, '0')}`;
    const candidateTuple = buildGeneratedTuple(base, trim, (chassisCounter % 5) - 2, codeTag, seqIdx);
    const spec = expandCarTuple(candidateTuple, seqIdx++);
    const nameKey = `${spec.brand} ${spec.name}`.toLowerCase();
    if (!usedIds.has(spec.id) && !usedNames.has(nameKey)) {
      usedIds.add(spec.id);
      usedNames.add(nameKey);
      result.push(spec);
    }
    chassisCounter++;
  }

  return result;
}

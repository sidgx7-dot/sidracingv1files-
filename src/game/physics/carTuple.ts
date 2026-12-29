import type { CarSpec, CarColorPreset } from './carSpecs';

export type CarTuple = readonly [
  brand: string,
  name: string,
  year: number,
  category: CarSpec['category'],
  hp: number,
  torqueNm: number,
  massKg: number,
  topSpeedKmh: number,
  zeroTo100: number,
  cd: number,
  drivetrain: CarSpec['drivetrain'],
  gears: number,
  redlineRpm: number,
  bodyColor: string,
  accentColor: string,
  engineDesc: string
];

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const EV_SINGLE = [1.0];
const EV_DUAL = [1.85, 1.0];
const GEAR_TABLE: Record<number, number[]> = {
  3: [2.52, 1.52, 1.0],
  4: [2.85, 1.88, 1.29, 0.92],
  5: [3.36, 2.1, 1.48, 1.12, 0.82],
  6: [3.48, 2.24, 1.62, 1.24, 0.97, 0.77],
  7: [3.75, 2.48, 1.82, 1.4, 1.12, 0.91, 0.74],
  8: [4.2, 2.82, 2.12, 1.65, 1.32, 1.06, 0.86, 0.69],
  9: [4.5, 3.1, 2.35, 1.85, 1.48, 1.21, 0.99, 0.82, 0.68],
  10: [4.7, 3.2, 2.45, 1.95, 1.58, 1.29, 1.05, 0.87, 0.72, 0.6],
};

function getSharedGearRatios(gears: number, isEv: boolean): number[] {
  if (isEv && gears <= 1) return EV_SINGLE;
  if (isEv && gears === 2) return EV_DUAL;
  return GEAR_TABLE[gears] || GEAR_TABLE[6];
}

function deriveStyle(category: CarSpec['category'], name: string): {
  bodyStyle: CarSpec['bodyStyle'];
  spoilerType: CarSpec['spoilerType'];
  exhaustCount: number;
} {
  const lower = name.toLowerCase();
  if (category === 'Electric EV') {
    return {
      bodyStyle: 'ev',
      spoilerType: lower.includes('plaid') || lower.includes('gt') || lower.includes('r ') ? 'lip' : 'active',
      exhaustCount: 0,
    };
  }
  if (category === 'Hypercar') {
    return {
      bodyStyle: 'hypercar',
      spoilerType:
        lower.includes('gt') || lower.includes('r') || lower.includes('evo') || lower.includes('svr')
          ? 'gt-wing'
          : 'active',
      exhaustCount: 4,
    };
  }
  if (category === 'Track Special') {
    return {
      bodyStyle: 'prototype',
      spoilerType: lower.includes('lm') || lower.includes('gt1') ? 'prototype-fin' : 'gt-wing',
      exhaustCount: 2,
    };
  }
  if (category === 'Muscle') {
    return { bodyStyle: 'muscle', spoilerType: 'ducktail', exhaustCount: 4 };
  }
  if (category === 'Rally') {
    return { bodyStyle: 'rally', spoilerType: 'rally-wing', exhaustCount: 2 };
  }
  if (category === 'Tuner / JDM') {
    return {
      bodyStyle: 'jdm',
      spoilerType:
        lower.includes('r') || lower.includes('evo') || lower.includes('sti') || lower.includes('gt')
          ? 'gt-wing'
          : 'lip',
      exhaustCount: 2,
    };
  }
  if (category === 'Classic') {
    return { bodyStyle: 'classic', spoilerType: 'none', exhaustCount: 2 };
  }
  return {
    bodyStyle: 'supercar',
    spoilerType:
      lower.includes('gt') || lower.includes('sv') || lower.includes('sc') || lower.includes('rs')
        ? 'gt-wing'
        : 'active',
    exhaustCount: 4,
  };
}

const ALT_PAINTS: readonly [string, string, string][] = [
  ['Stealth Obsidian', '#18181b', '#f97316'],
  ['Arctic Pearl', '#f1f5f9', '#0f172a'],
  ['Sapphire Metallic', '#1d4ed8', '#e2e8f0'],
  ['Crimson Corsa', '#dc2626', '#18181b'],
  ['British Racing Green', '#14532d', '#facc15'],
  ['Solar Titanium', '#64748b', '#38bdf8'],
];

const COLOR_PRESETS_CACHE = new Map<string, CarColorPreset[]>();

function getSharedColorPresets(
  bodyColor: string,
  accentColor: string,
  category: CarSpec['category'],
  index: number
): CarColorPreset[] {
  const aIdx = index % ALT_PAINTS.length;
  const bIdx = (index + 3) % ALT_PAINTS.length;
  const finish: CarColorPreset['finish'] =
    category === 'Hypercar' || category === 'Supercar' ? 'metallic' : 'gloss';
  const rimColor = category === 'Classic' ? '#cbd5e1' : '#18181b';
  const cacheKey = `${bodyColor}|${accentColor}|${finish}|${rimColor}|${aIdx}|${bIdx}`;
  const existing = COLOR_PRESETS_CACHE.get(cacheKey);
  if (existing) return existing;

  const altA = ALT_PAINTS[aIdx];
  const altB = ALT_PAINTS[bIdx];
  const presets: CarColorPreset[] = [
    {
      name: 'Factory Spec',
      bodyColor,
      accentColor,
      caliperColor: accentColor === '#0f172a' || accentColor === '#18181b' ? '#ef4444' : accentColor,
      rimColor,
      finish,
    },
    {
      name: altA[0],
      bodyColor: altA[1],
      accentColor: altA[2],
      caliperColor: altA[2],
      rimColor: '#0f172a',
      finish: 'metallic',
    },
    {
      name: altB[0],
      bodyColor: altB[1],
      accentColor: altB[2],
      caliperColor: altB[2],
      rimColor: '#1e293b',
      finish: 'gloss',
    },
  ];
  COLOR_PRESETS_CACHE.set(cacheKey, presets);
  return presets;
}

export function expandCarTuple(t: CarTuple, index: number): CarSpec {
  const [
    brand,
    name,
    year,
    category,
    hp,
    torqueNm,
    mass,
    topSpeedKmh,
    zeroToHundredSec,
    cd,
    drivetrain,
    gears,
    redlineRpm,
    bodyColor,
    accentColor,
    engineType,
  ] = t;

  const engineLower = engineType.toLowerCase();
  const isEv = category === 'Electric EV' || engineLower.includes('electric') || engineLower.includes('ev');
  const id = slugify(`${brand}-${name}-${year}`);
  const gearRatios = getSharedGearRatios(gears, isEv);
  const topRatio = gearRatios[gearRatios.length - 1];
  const tireRadiusM =
    category === 'Hypercar' || category === 'Supercar' || category === 'Track Special'
      ? 0.35
      : category === 'Classic'
      ? 0.32
      : 0.335;

  const targetTopMs = (topSpeedKmh * 1.07) / 3.6;
  const wheelOmega = targetTopMs / tireRadiusM;
  const motorOmega = (redlineRpm * 2 * Math.PI) / 60;
  const finalDrive = Number(Math.max(2.1, Math.min(9.5, motorOmega / (wheelOmega * topRatio))).toFixed(2));

  const { bodyStyle, spoilerType, exhaustCount } = deriveStyle(category, name);
  const colorPresets = getSharedColorPresets(bodyColor, accentColor, category, index);

  const frontalAreaM2 =
    category === 'Hypercar' || category === 'Track Special'
      ? 1.94
      : category === 'Supercar'
      ? 2.02
      : category === 'Muscle'
      ? 2.24
      : category === 'Classic'
      ? 1.88
      : 2.1;

  const downforceCoefficient =
    category === 'Track Special'
      ? 1.65
      : category === 'Hypercar'
      ? 0.92
      : category === 'Supercar'
      ? 0.65
      : category === 'Rally'
      ? 0.45
      : 0.32;

  const tireGripBase =
    category === 'Track Special'
      ? 1.62
      : category === 'Hypercar'
      ? 1.54
      : category === 'Supercar'
      ? 1.48
      : category === 'Electric EV'
      ? 1.46
      : category === 'Rally'
      ? 1.42
      : category === 'Classic'
      ? 1.24
      : 1.38;

  const wheelbaseM = category === 'Hypercar' || category === 'Electric EV' ? 2.72 : category === 'Classic' ? 2.52 : 2.66;
  const trackWidthM = category === 'Hypercar' || category === 'Track Special' ? 1.7 : category === 'Classic' ? 1.48 : 1.62;

  return {
    id,
    name,
    brand,
    year,
    category,
    description: `${year} ${brand} ${name} (${engineType}, ${hp} hp, ${topSpeedKmh} km/h).`,
    tagline: `${year} · ${engineType} · ${topSpeedKmh} km/h`,
    mass,
    engineType,
    maxHorsepower: hp,
    maxTorqueNm: torqueNm,
    idleRpm: isEv ? 0 : 850,
    redlineRpm,
    drivetrain,
    gearRatios,
    finalDrive,
    reverseRatio: 3.1,
    tireRadiusM,
    dragCoefficient: cd,
    frontalAreaM2,
    downforceCoefficient,
    wheelbaseM,
    trackWidthM,
    brakeForceMaxN: Math.round(mass * 14.2),
    tireGripBase,
    steeringLockRad: 0.5,
    topSpeedKmh,
    zeroToHundredSec,
    bodyStyle,
    spoilerType,
    exhaustCount: isEv ? 0 : exhaustCount,
    colorPresets,
  };
}

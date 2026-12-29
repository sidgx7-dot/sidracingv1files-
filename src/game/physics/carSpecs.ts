import { build100000CarsRoster } from './carsCatalog100k';

export interface CarColorPreset {
  name: string;
  bodyColor: string;
  accentColor: string;
  caliperColor: string;
  rimColor: string;
  finish: 'gloss' | 'metallic' | 'matte';
}

export interface CarSpec {
  id: string;
  name: string;
  brand: string;
  year: number;
  category: 'Supercar' | 'Hypercar' | 'Tuner / JDM' | 'Muscle' | 'Track Special' | 'Electric EV' | 'Rally' | 'Classic';
  description: string;
  tagline: string;

  mass: number;
  engineType: string;
  maxHorsepower: number;
  maxTorqueNm: number;
  idleRpm: number;
  redlineRpm: number;
  drivetrain: 'RWD' | 'AWD' | 'FWD';
  gearRatios: number[];
  finalDrive: number;
  reverseRatio: number;
  tireRadiusM: number;
  dragCoefficient: number;
  frontalAreaM2: number;
  downforceCoefficient: number;
  wheelbaseM: number;
  trackWidthM: number;
  brakeForceMaxN: number;
  tireGripBase: number;
  steeringLockRad: number;

  topSpeedKmh: number;
  zeroToHundredSec: number;

  bodyStyle: 'supercar' | 'hypercar' | 'jdm' | 'muscle' | 'prototype' | 'ev' | 'rally' | 'classic';
  spoilerType: 'active' | 'gt-wing' | 'ducktail' | 'lip' | 'prototype-fin' | 'rally-wing' | 'none';
  exhaustCount: number;
  colorPresets: CarColorPreset[];
}

const HERO_CARS: CarSpec[] = [
  {
    id: 'bugatti-chiron-ss',
    name: 'Chiron Super Sport',
    brand: 'Bugatti',
    year: 2022,
    category: 'Hypercar',
    description: '8.0L quad-turbocharged W16 producing 1,578 hp (1,600 PS) and 1,600 Nm of torque. Electronically limited to 440 km/h in Top Speed mode with a 0.35 Cd longtail body.',
    tagline: '2022 · 8.0L Quad-Turbo W16 · 440 km/h',
    mass: 1995,
    engineType: '8.0L Quad-Turbo W16',
    maxHorsepower: 1578,
    maxTorqueNm: 1600,
    idleRpm: 800,
    redlineRpm: 7100,
    drivetrain: 'AWD',
    gearRatios: [3.18, 2.26, 1.68, 1.29, 1.02, 0.84, 0.68],
    finalDrive: 2.75,
    reverseRatio: 3.15,
    tireRadiusM: 0.365,
    dragCoefficient: 0.35,
    frontalAreaM2: 2.07,
    downforceCoefficient: 0.95,
    wheelbaseM: 2.711,
    trackWidthM: 1.705,
    brakeForceMaxN: 29000,
    tireGripBase: 1.52,
    steeringLockRad: 0.48,
    topSpeedKmh: 440,
    zeroToHundredSec: 2.4,
    bodyStyle: 'hypercar',
    spoilerType: 'active',
    exhaustCount: 4,
    colorPresets: [
      { name: 'French Racing Blue', bodyColor: '#1d4ed8', accentColor: '#0f172a', caliperColor: '#3b82f6', rimColor: '#0f172a', finish: 'metallic' },
      { name: 'Blanc Glacier', bodyColor: '#f8fafc', accentColor: '#ea580c', caliperColor: '#ea580c', rimColor: '#18181b', finish: 'gloss' },
      { name: 'Nocturne Carbon', bodyColor: '#18181b', accentColor: '#f59e0b', caliperColor: '#f59e0b', rimColor: '#09090b', finish: 'matte' },
    ],
  },
  {
    id: 'koenigsegg-jesko',
    name: 'Jesko Absolut',
    brand: 'Koenigsegg',
    year: 2024,
    category: 'Hypercar',
    description: 'Low-drag speed-record variant with a 5.0L flat-plane twin-turbo V8 producing 1,600 hp on E85 and 1,500 Nm, paired with a 9-speed Light Speed Transmission and 0.278 Cd.',
    tagline: '2024 · 5.0L Twin-Turbo V8 · 0.278 Cd',
    mass: 1390,
    engineType: '5.0L Twin-Turbo V8 (E85)',
    maxHorsepower: 1600,
    maxTorqueNm: 1500,
    idleRpm: 850,
    redlineRpm: 8500,
    drivetrain: 'RWD',
    gearRatios: [3.22, 2.38, 1.85, 1.48, 1.21, 1.01, 0.85, 0.72, 0.61],
    finalDrive: 2.95,
    reverseRatio: 3.1,
    tireRadiusM: 0.355,
    dragCoefficient: 0.278,
    frontalAreaM2: 1.92,
    downforceCoefficient: 0.62,
    wheelbaseM: 2.70,
    trackWidthM: 1.72,
    brakeForceMaxN: 26000,
    tireGripBase: 1.54,
    steeringLockRad: 0.49,
    topSpeedKmh: 500,
    zeroToHundredSec: 2.5,
    bodyStyle: 'hypercar',
    spoilerType: 'prototype-fin',
    exhaustCount: 2,
    colorPresets: [
      { name: 'Graphite Grey', bodyColor: '#52525b', accentColor: '#f97316', caliperColor: '#f97316', rimColor: '#18181b', finish: 'metallic' },
      { name: 'Crystal White', bodyColor: '#f1f5f9', accentColor: '#0284c7', caliperColor: '#0284c7', rimColor: '#0f172a', finish: 'gloss' },
      { name: 'Tang Orange', bodyColor: '#ea580c', accentColor: '#18181b', caliperColor: '#000000', rimColor: '#18181b', finish: 'gloss' },
    ],
  },
  {
    id: 'rimac-nevera',
    name: 'Nevera',
    brand: 'Rimac',
    year: 2023,
    category: 'Electric EV',
    description: 'All-electric quad-motor hypercar generating 1,914 hp and 2,340 Nm of instant torque with independent wheel torque vectoring and a verified 412 km/h top speed.',
    tagline: '2023 · Quad-Motor EV · 1,914 hp',
    mass: 2300,
    engineType: 'Quad Permanent Magnet EV',
    maxHorsepower: 1914,
    maxTorqueNm: 2340,
    idleRpm: 0,
    redlineRpm: 19000,
    drivetrain: 'AWD',
    gearRatios: [1.0],
    finalDrive: 5.9,
    reverseRatio: 5.9,
    tireRadiusM: 0.355,
    dragCoefficient: 0.30,
    frontalAreaM2: 2.04,
    downforceCoefficient: 0.85,
    wheelbaseM: 2.745,
    trackWidthM: 1.72,
    brakeForceMaxN: 30000,
    tireGripBase: 1.56,
    steeringLockRad: 0.49,
    topSpeedKmh: 412,
    zeroToHundredSec: 1.81,
    bodyStyle: 'ev',
    spoilerType: 'active',
    exhaustCount: 0,
    colorPresets: [
      { name: 'Callisto Green', bodyColor: '#0f766e', accentColor: '#0f172a', caliperColor: '#14b8a6', rimColor: '#1e293b', finish: 'metallic' },
      { name: 'Pearlescent White', bodyColor: '#e2e8f0', accentColor: '#0284c7', caliperColor: '#0284c7', rimColor: '#334155', finish: 'metallic' },
      { name: 'Stellar Black', bodyColor: '#18181b', accentColor: '#38bdf8', caliperColor: '#38bdf8', rimColor: '#09090b', finish: 'gloss' },
    ],
  },
  {
    id: 'lamborghini-aventador-svj',
    name: 'Aventador SVJ',
    brand: 'Lamborghini',
    year: 2019,
    category: 'Supercar',
    description: 'Naturally aspirated 6.5L V12 revving to 8,500 rpm with 759 bhp (770 CV), 720 Nm, ALA 2.0 active aerodynamics, and all-wheel drive traction.',
    tagline: '2019 · 6.5L NA V12 · 8,500 RPM',
    mass: 1708,
    engineType: '6.5L Naturally Aspirated V12',
    maxHorsepower: 759,
    maxTorqueNm: 720,
    idleRpm: 900,
    redlineRpm: 8500,
    drivetrain: 'AWD',
    gearRatios: [3.91, 2.44, 1.81, 1.46, 1.19, 0.97, 0.84],
    finalDrive: 3.19,
    reverseRatio: 2.92,
    tireRadiusM: 0.355,
    dragCoefficient: 0.34,
    frontalAreaM2: 2.08,
    downforceCoefficient: 1.15,
    wheelbaseM: 2.70,
    trackWidthM: 1.70,
    brakeForceMaxN: 24500,
    tireGripBase: 1.46,
    steeringLockRad: 0.51,
    topSpeedKmh: 350,
    zeroToHundredSec: 2.8,
    bodyStyle: 'supercar',
    spoilerType: 'gt-wing',
    exhaustCount: 2,
    colorPresets: [
      { name: 'Verde Alceo', bodyColor: '#65a30d', accentColor: '#18181b', caliperColor: '#84cc16', rimColor: '#18181b', finish: 'matte' },
      { name: 'Giallo Orion', bodyColor: '#eab308', accentColor: '#0f172a', caliperColor: '#000000', rimColor: '#1c1917', finish: 'gloss' },
      { name: 'Rosso Mars', bodyColor: '#dc2626', accentColor: '#171717', caliperColor: '#dc2626', rimColor: '#18181b', finish: 'metallic' },
      { name: 'Bianco Isi', bodyColor: '#f8fafc', accentColor: '#0f172a', caliperColor: '#ef4444', rimColor: '#18181b', finish: 'gloss' },
    ],
  },
  {
    id: 'mclaren-f1',
    name: 'F1',
    brand: 'McLaren',
    year: 1993,
    category: 'Classic',
    description: 'Iconic BMW S70/2 6.1L naturally aspirated V12 delivering 618 bhp (627 PS) in a featherweight 1,260 kg carbon monocoque. Recorded 386.4 km/h (240.1 mph).',
    tagline: '1993 · 6.1L NA V12 · 386 km/h Legend',
    mass: 1260,
    engineType: '6.1L Naturally Aspirated V12',
    maxHorsepower: 618,
    maxTorqueNm: 650,
    idleRpm: 850,
    redlineRpm: 7500,
    drivetrain: 'RWD',
    gearRatios: [3.23, 2.19, 1.71, 1.39, 1.16, 0.93],
    finalDrive: 2.75,
    reverseRatio: 3.1,
    tireRadiusM: 0.358,
    dragCoefficient: 0.32,
    frontalAreaM2: 1.79,
    downforceCoefficient: 0.30,
    wheelbaseM: 2.718,
    trackWidthM: 1.52,
    brakeForceMaxN: 17500,
    tireGripBase: 1.28,
    steeringLockRad: 0.53,
    topSpeedKmh: 386,
    zeroToHundredSec: 3.2,
    bodyStyle: 'classic',
    spoilerType: 'none',
    exhaustCount: 4,
    colorPresets: [
      { name: 'Magnesium Silver', bodyColor: '#cbd5e1', accentColor: '#1e293b', caliperColor: '#1e293b', rimColor: '#94a3b8', finish: 'metallic' },
      { name: 'Papaya Spark', bodyColor: '#f97316', accentColor: '#18181b', caliperColor: '#f97316', rimColor: '#18181b', finish: 'gloss' },
      { name: 'British Racing Green', bodyColor: '#14532d', accentColor: '#fef08a', caliperColor: '#000000', rimColor: '#e2e8f0', finish: 'gloss' },
    ],
  },
  {
    id: 'porsche-911-gt3-rs',
    name: '911 GT3 RS (992)',
    brand: 'Porsche',
    year: 2023,
    category: 'Track Special',
    description: 'High-downforce circuit weapon with a 4.0L flat-six revving to 9,000 rpm, DRS active rear wing, 518 bhp (525 PS), and a 1,450 kg DIN curb weight.',
    tagline: '2023 · 4.0L NA Flat-6 · 9,000 RPM',
    mass: 1450,
    engineType: '4.0L Naturally Aspirated Flat-6',
    maxHorsepower: 518,
    maxTorqueNm: 465,
    idleRpm: 950,
    redlineRpm: 9000,
    drivetrain: 'RWD',
    gearRatios: [3.75, 2.38, 1.72, 1.34, 1.11, 0.96, 0.84],
    finalDrive: 3.89,
    reverseRatio: 3.33,
    tireRadiusM: 0.355,
    dragCoefficient: 0.39,
    frontalAreaM2: 2.09,
    downforceCoefficient: 1.85,
    wheelbaseM: 2.457,
    trackWidthM: 1.606,
    brakeForceMaxN: 24000,
    tireGripBase: 1.62,
    steeringLockRad: 0.50,
    topSpeedKmh: 296,
    zeroToHundredSec: 3.2,
    bodyStyle: 'prototype',
    spoilerType: 'gt-wing',
    exhaustCount: 2,
    colorPresets: [
      { name: 'Ice Grey & Pyro Red', bodyColor: '#e2e8f0', accentColor: '#dc2626', caliperColor: '#dc2626', rimColor: '#dc2626', finish: 'gloss' },
      { name: 'Shark Blue', bodyColor: '#0284c7', accentColor: '#0f172a', caliperColor: '#eab308', rimColor: '#18181b', finish: 'gloss' },
      { name: 'Lizard Green', bodyColor: '#65a30d', accentColor: '#18181b', caliperColor: '#18181b', rimColor: '#09090b', finish: 'gloss' },
    ],
  },
  {
    id: 'shelby-gt500',
    name: 'Mustang Shelby GT500',
    brand: 'Ford',
    year: 2020,
    category: 'Muscle',
    description: 'Supercharged 5.2L cross-plane Predator V8 delivering 760 hp and 847 Nm through a 7-speed dual-clutch gearbox. Electronically capped at 290 km/h (180 mph).',
    tagline: '2020 · 5.2L Supercharged V8 · 760 hp',
    mass: 1897,
    engineType: '5.2L Supercharged V8',
    maxHorsepower: 760,
    maxTorqueNm: 847,
    idleRpm: 750,
    redlineRpm: 7500,
    drivetrain: 'RWD',
    gearRatios: [3.15, 2.05, 1.48, 1.14, 0.90, 0.72, 0.58],
    finalDrive: 3.73,
    reverseRatio: 3.1,
    tireRadiusM: 0.35,
    dragCoefficient: 0.37,
    frontalAreaM2: 2.22,
    downforceCoefficient: 0.55,
    wheelbaseM: 2.72,
    trackWidthM: 1.625,
    brakeForceMaxN: 21500,
    tireGripBase: 1.32,
    steeringLockRad: 0.54,
    topSpeedKmh: 290,
    zeroToHundredSec: 3.4,
    bodyStyle: 'muscle',
    spoilerType: 'ducktail',
    exhaustCount: 4,
    colorPresets: [
      { name: 'Twister Orange', bodyColor: '#ea580c', accentColor: '#18181b', caliperColor: '#dc2626', rimColor: '#09090b', finish: 'gloss' },
      { name: 'Velocity Blue', bodyColor: '#0369a1', accentColor: '#f8fafc', caliperColor: '#dc2626', rimColor: '#18181b', finish: 'metallic' },
      { name: 'Shadow Black', bodyColor: '#18181b', accentColor: '#cbd5e1', caliperColor: '#dc2626', rimColor: '#09090b', finish: 'gloss' },
    ],
  },
  {
    id: 'nissan-gtr-r34',
    name: 'Skyline GT-R V-Spec II',
    brand: 'Nissan',
    year: 2000,
    category: 'Tuner / JDM',
    description: 'BNR34 legend powered by the 2.6L twin-turbo RB26DETT inline-6 (officially rated at 276 hp / 280 PS, 392 Nm), ATTESA E-TS Pro AWD, and Super-HICAS steering.',
    tagline: '2000 · 2.6L Twin-Turbo I6 · RB26DETT',
    mass: 1560,
    engineType: '2.6L Twin-Turbo Inline-6',
    maxHorsepower: 276,
    maxTorqueNm: 392,
    idleRpm: 900,
    redlineRpm: 8000,
    drivetrain: 'AWD',
    gearRatios: [3.827, 2.360, 1.685, 1.312, 1.000, 0.793],
    finalDrive: 3.545,
    reverseRatio: 3.28,
    tireRadiusM: 0.325,
    dragCoefficient: 0.34,
    frontalAreaM2: 2.02,
    downforceCoefficient: 0.45,
    wheelbaseM: 2.665,
    trackWidthM: 1.485,
    brakeForceMaxN: 17500,
    tireGripBase: 1.34,
    steeringLockRad: 0.56,
    topSpeedKmh: 250,
    zeroToHundredSec: 4.7,
    bodyStyle: 'jdm',
    spoilerType: 'gt-wing',
    exhaustCount: 1,
    colorPresets: [
      { name: 'Bayside Blue', bodyColor: '#1d4ed8', accentColor: '#0f172a', caliperColor: '#eab308', rimColor: '#cbd5e1', finish: 'metallic' },
      { name: 'Midnight Purple III', bodyColor: '#581c87', accentColor: '#1e1b4b', caliperColor: '#a855f7', rimColor: '#94a3b8', finish: 'metallic' },
      { name: 'White Pearl', bodyColor: '#f1f5f9', accentColor: '#18181b', caliperColor: '#eab308', rimColor: '#334155', finish: 'gloss' },
    ],
  },
  {
    id: 'subaru-wrx-sti',
    name: 'Impreza WRX STI (GDB)',
    brand: 'Subaru',
    year: 2004,
    category: 'Rally',
    description: 'USDM 2.5L turbocharged EJ257 boxer-4 producing 300 hp and 407 Nm with Driver Controlled Center Differential (DCCD) AWD and close-ratio 6-speed gearbox.',
    tagline: '2004 · 2.5L Turbo Boxer-4 · DCCD AWD',
    mass: 1480,
    engineType: '2.5L Turbocharged Boxer-4',
    maxHorsepower: 300,
    maxTorqueNm: 407,
    idleRpm: 800,
    redlineRpm: 7000,
    drivetrain: 'AWD',
    gearRatios: [3.636, 2.375, 1.761, 1.346, 0.971, 0.756],
    finalDrive: 3.90,
    reverseRatio: 3.545,
    tireRadiusM: 0.315,
    dragCoefficient: 0.33,
    frontalAreaM2: 2.08,
    downforceCoefficient: 0.42,
    wheelbaseM: 2.525,
    trackWidthM: 1.495,
    brakeForceMaxN: 17000,
    tireGripBase: 1.35,
    steeringLockRad: 0.58,
    topSpeedKmh: 248,
    zeroToHundredSec: 4.9,
    bodyStyle: 'rally',
    spoilerType: 'rally-wing',
    exhaustCount: 1,
    colorPresets: [
      { name: 'World Rally Blue', bodyColor: '#0284c7', accentColor: '#eab308', caliperColor: '#eab308', rimColor: '#eab308', finish: 'gloss' },
      { name: 'Aspen White', bodyColor: '#f1f5f9', accentColor: '#1e293b', caliperColor: '#eab308', rimColor: '#facc15', finish: 'gloss' },
      { name: 'Java Black Pearl', bodyColor: '#18181b', accentColor: '#eab308', caliperColor: '#eab308', rimColor: '#d97706', finish: 'metallic' },
    ],
  },
];

export const CAR_ROSTER: CarSpec[] = build100000CarsRoster(HERO_CARS);

export const CAR_BY_ID: Record<string, CarSpec> = Object.fromEntries(CAR_ROSTER.map((c) => [c.id, c]));

export function getCarById(id: string): CarSpec {
  return CAR_BY_ID[id] || CAR_ROSTER[0];
}

export function getCarPhotoQuery(car: CarSpec): string {
  const cleaned = car.name
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b(?:MY\d{2}|Mk\s*[IVX0-9]+|Series\s*[IVX0-9]+|Phase\s*\d+|Facelift|Factory|Paddock|Endurance|Homologation|Nurburgring|Suzuka|Monza|Corsa|Silverstone|Spa|24H|Daytona|Le\s*Mans|Reserve|Atelier|Bespoke|Time\s*Attack|Clubsport|Veloce|Stradale|Carbon|Aero|Apex|Telemetry|Track\s*Day|Anniversary|Launch|Final|Edition|Package|Spec|Special|Cup|Pro|Touring|Championship|Challenge|Evolution|Heritage|Sonderwunsch|Tailor\s*Made|Ad\s*Personam|Works|One-Off|Tribute|Collector)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = cleaned.split(' ').slice(0, 2).join(' ');
  return `${car.brand} ${words || car.name}`.trim();
}


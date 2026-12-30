import * as THREE from 'three';
import type { BuiltTrack, TrackSpec, TrackCheckpoint } from './trackGenerator';
import {
  addCitySkylineBatch,
  addHorizonMountainRing,
  addOuterGrandstand,
  addPalmTreeInstancedBatch,
  addRealisticForestBatch,
  addStreetLightsSpline,
  computeLoopSignedArea,
  findSafeOuterBuildingPosition,
  findSafeOuterPosition,
  getLoopBounds,
  getNeonBillboardTexture,
  getOutwardNormal,
  getTexturedBiomeGround,
  getWetRoughnessMap,
  isOutsideTrackSafe,
} from './gtaSceneryBuilder';

export type TrackBiome = 'salt' | 'highway' | 'gp' | 'night-city' | 'alpine' | 'canyon' | 'coastal' | 'snow' | 'jungle';

interface ProceduralTrackBlueprint {
  id: string;
  name: string;
  location: string;
  difficulty: TrackSpec['difficulty'];
  biome: TrackBiome;
  isInfinite?: boolean;
  tagline: string;
  skyColor: number;
  fogColor: number;
  fogDensity: number;
  hemiSkyColor: number;
  hemiGroundColor: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  scaleRadiusM: number;
  trackWidth: number;
  turns: number;
  harmonics: [number, number, number, number, number];
  elevationAmp: number;
}

const BLUEPRINTS_95: ProceduralTrackBlueprint[] = [
  {
    id: 'autobahn-a9',
    name: 'Autobahn A9 Unrestricted',
    location: 'Bavaria, Germany',
    difficulty: 'High-Speed',
    biome: 'highway',
    isInfinite: true,
    tagline: 'No Speed Limit German Federal Motorway · Dense Overhead Gantries',
    skyColor: 0x94b8d8,
    fogColor: 0xc2d8ea,
    fogDensity: 0.0024,
    hemiSkyColor: 0xdbeafe,
    hemiGroundColor: 0x1e3a1e,
    sunColor: 0xfff7ed,
    sunIntensity: 2.2,
    sunPos: [80, 110, 40],
    scaleRadiusM: 0,
    trackWidth: 26,
    turns: 0,
    harmonics: [0, 0, 0, 0, 0],
    elevationAmp: 0,
  },
  {
    id: 'kennedy-runway',
    name: 'Kennedy Shuttle Runway',
    location: 'Cape Canaveral, USA',
    difficulty: 'High-Speed',
    biome: 'coastal',
    isInfinite: true,
    tagline: '300-Foot Aerospace Concrete Strip Built for Mach-Speed Runs',
    skyColor: 0x7dd3fc,
    fogColor: 0xbae6fd,
    fogDensity: 0.0019,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x2f4f4f,
    sunColor: 0xfef08a,
    sunIntensity: 2.4,
    sunPos: [100, 130, 50],
    scaleRadiusM: 0,
    trackWidth: 30,
    turns: 0,
    harmonics: [0, 0, 0, 0, 0],
    elevationAmp: 0,
  },
  {
    id: 'ehra-lessien',
    name: 'Ehra-Lessien Test Straight',
    location: 'Lower Saxony, Germany',
    difficulty: 'High-Speed',
    biome: 'alpine',
    isInfinite: true,
    tagline: 'Forest-Lined Hypercar Top-Speed Homologation Proving Straight',
    skyColor: 0xa5c0d4,
    fogColor: 0xcbd5e1,
    fogDensity: 0.0025,
    hemiSkyColor: 0xe2e8f0,
    hemiGroundColor: 0x14532d,
    sunColor: 0xfffbeb,
    sunIntensity: 2.0,
    sunPos: [60, 95, 30],
    scaleRadiusM: 0,
    trackWidth: 24,
    turns: 0,
    harmonics: [0, 0, 0, 0, 0],
    elevationAmp: 0,
  },
  {
    id: 'sheikh-zayed-night',
    name: 'Sheikh Zayed Hyper-Straight',
    location: 'Dubai, UAE',
    difficulty: 'High-Speed',
    biome: 'night-city',
    isInfinite: true,
    tagline: 'Midnight Skyscraper Corridor with Floodlit Twelve-Lane Straight',
    skyColor: 0x060918,
    fogColor: 0x0a1026,
    fogDensity: 0.0026,
    hemiSkyColor: 0x38bdf8,
    hemiGroundColor: 0x1e1b4b,
    sunColor: 0xf59e0b,
    sunIntensity: 1.1,
    sunPos: [40, 80, 30],
    scaleRadiusM: 0,
    trackWidth: 28,
    turns: 0,
    harmonics: [0, 0, 0, 0, 0],
    elevationAmp: 0,
  },
  {
    id: 'lake-gairdner',
    name: 'Lake Gairdner Salt Flats',
    location: 'South Australia',
    difficulty: 'High-Speed',
    biome: 'salt',
    isInfinite: true,
    tagline: 'Crimson Outback Horizon & Crystal Salt Crust Top-Speed Mirror',
    skyColor: 0xdbeafe,
    fogColor: 0xf3e8d2,
    fogDensity: 0.002,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0xe7d3b8,
    sunColor: 0xffedd5,
    sunIntensity: 2.5,
    sunPos: [95, 110, 45],
    scaleRadiusM: 0,
    trackWidth: 28,
    turns: 0,
    harmonics: [0, 0, 0, 0, 0],
    elevationAmp: 0,
  },
  {
    id: 'mojave-spaceport',
    name: 'Mojave Air & Space Strip',
    location: 'California Desert, USA',
    difficulty: 'High-Speed',
    biome: 'canyon',
    isInfinite: true,
    tagline: 'Sun-Baked Aerospace Tarmac Surrounded by Red Mesas',
    skyColor: 0xea580c,
    fogColor: 0xfb923c,
    fogDensity: 0.0022,
    hemiSkyColor: 0xfed7aa,
    hemiGroundColor: 0x7c2d12,
    sunColor: 0xffedd5,
    sunIntensity: 2.6,
    sunPos: [90, 65, 50],
    scaleRadiusM: 0,
    trackWidth: 26,
    turns: 0,
    harmonics: [0, 0, 0, 0, 0],
    elevationAmp: 0,
  },
  {
    id: 'aqua-line-bridge',
    name: 'Tokyo Bay Aqua-Line',
    location: 'Kanagawa-Chiba, Japan',
    difficulty: 'High-Speed',
    biome: 'night-city',
    isInfinite: true,
    tagline: 'Endless Illuminated Over-Water Expressway Across Tokyo Bay',
    skyColor: 0x050a18,
    fogColor: 0x09142b,
    fogDensity: 0.0027,
    hemiSkyColor: 0x06b6d4,
    hemiGroundColor: 0x0f172a,
    sunColor: 0x38bdf8,
    sunIntensity: 1.1,
    sunPos: [30, 75, 25],
    scaleRadiusM: 0,
    trackWidth: 24,
    turns: 0,
    harmonics: [0, 0, 0, 0, 0],
    elevationAmp: 0,
  },
  {
    id: 'nardo-straight',
    name: 'Nardo Proving Straight',
    location: 'Apulia, Italy',
    difficulty: 'High-Speed',
    biome: 'gp',
    isInfinite: true,
    tagline: 'Italian Mediterranean Test Track for Supercar Vmax Verification',
    skyColor: 0x60a5fa,
    fogColor: 0xbfdbfe,
    fogDensity: 0.002,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x365314,
    sunColor: 0xfef9c3,
    sunIntensity: 2.4,
    sunPos: [80, 120, 40],
    scaleRadiusM: 0,
    trackWidth: 26,
    turns: 0,
    harmonics: [0, 0, 0, 0, 0],
    elevationAmp: 0,
  },
  {
    id: 'el-mirage-strip',
    name: 'El Mirage Dry Lakebed',
    location: 'Mojave Basin, USA',
    difficulty: 'High-Speed',
    biome: 'canyon',
    isInfinite: true,
    tagline: 'Historic Southern California Dry Lake Land-Speed Timing Course',
    skyColor: 0x7c2d12,
    fogColor: 0xd97706,
    fogDensity: 0.0021,
    hemiSkyColor: 0xfde68a,
    hemiGroundColor: 0x78350f,
    sunColor: 0xfef3c7,
    sunIntensity: 2.4,
    sunPos: [70, 80, 60],
    scaleRadiusM: 0,
    trackWidth: 28,
    turns: 0,
    harmonics: [0, 0, 0, 0, 0],
    elevationAmp: 0,
  },
  {
    id: 'arctic-ice-strip',
    name: 'Arjeplog Frozen Lake Strip',
    location: 'Lapland, Sweden',
    difficulty: 'High-Speed',
    biome: 'snow',
    isInfinite: true,
    tagline: 'Sub-Zero Nordic Ice Straight Under Crisp Polar Horizon',
    skyColor: 0xcbd5e1,
    fogColor: 0xe2e8f0,
    fogDensity: 0.0025,
    hemiSkyColor: 0xf8fafc,
    hemiGroundColor: 0xcbd5e1,
    sunColor: 0xe0f2fe,
    sunIntensity: 1.9,
    sunPos: [50, 45, -30],
    scaleRadiusM: 0,
    trackWidth: 26,
    turns: 0,
    harmonics: [0, 0, 0, 0, 0],
    elevationAmp: 0,
  },
  {
    id: 'wangan-straight-neon',
    name: 'Shuto Bayshore Endless',
    location: 'Yokohama, Japan',
    difficulty: 'High-Speed',
    biome: 'night-city',
    isInfinite: true,
    tagline: 'Endless Wangan Straightaway Built for 350+ km/h Midnight Pulls',
    skyColor: 0x050814,
    fogColor: 0x090d20,
    fogDensity: 0.0026,
    hemiSkyColor: 0xa855f7,
    hemiGroundColor: 0x0f172a,
    sunColor: 0x38bdf8,
    sunIntensity: 1.0,
    sunPos: [30, 70, 30],
    scaleRadiusM: 0,
    trackWidth: 24,
    turns: 0,
    harmonics: [0, 0, 0, 0, 0],
    elevationAmp: 0,
  },
  {
    id: 'eyre-highway',
    name: 'Nullarbor Ninety Mile Straight',
    location: 'Western Australia',
    difficulty: 'High-Speed',
    biome: 'canyon',
    isInfinite: true,
    tagline: 'Australia’s Longest Straight Outback Highway Stretching Forever',
    skyColor: 0x38bdf8,
    fogColor: 0xfde68a,
    fogDensity: 0.002,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x9a3412,
    sunColor: 0xfff7ed,
    sunIntensity: 2.5,
    sunPos: [90, 110, 40],
    scaleRadiusM: 0,
    trackWidth: 24,
    turns: 0,
    harmonics: [0, 0, 0, 0, 0],
    elevationAmp: 0,
  },
  {
    id: 'salto-uyuni',
    name: 'Salar de Uyuni Mirror',
    location: 'Potosí, Bolivia',
    difficulty: 'High-Speed',
    biome: 'salt',
    isInfinite: true,
    tagline: 'High-Altitude Andean Salt Horizon Speed Corridor',
    skyColor: 0x93c5fd,
    fogColor: 0xe0f2fe,
    fogDensity: 0.0018,
    hemiSkyColor: 0xf8fafc,
    hemiGroundColor: 0xe2e8f0,
    sunColor: 0xffffff,
    sunIntensity: 2.4,
    sunPos: [80, 130, 40],
    scaleRadiusM: 0,
    trackWidth: 30,
    turns: 0,
    harmonics: [0, 0, 0, 0, 0],
    elevationAmp: 0,
  },
  {
    id: 'papenburg-straight',
    name: 'Papenburg ATP Proving Ground',
    location: 'Emsland, Germany',
    difficulty: 'High-Speed',
    biome: 'highway',
    isInfinite: true,
    tagline: 'FIA Precision Telemetry Straight with Laser Speed Traps',
    skyColor: 0x64748b,
    fogColor: 0x94a3b8,
    fogDensity: 0.0025,
    hemiSkyColor: 0xcbd5e1,
    hemiGroundColor: 0x1e293b,
    sunColor: 0xfef9c3,
    sunIntensity: 1.9,
    sunPos: [60, 90, 40],
    scaleRadiusM: 0,
    trackWidth: 25,
    turns: 0,
    harmonics: [0, 0, 0, 0, 0],
    elevationAmp: 0,
  },

  {
    id: 'monza-temple',
    name: 'Monza Temple of Speed',
    location: 'Lombardy, Italy',
    difficulty: 'High-Speed',
    biome: 'gp',
    tagline: 'Iconic Italian Parkland Chicanes & Curva Parabolica',
    skyColor: 0x3b82f6,
    fogColor: 0x93c5fd,
    fogDensity: 0.0022,
    hemiSkyColor: 0xbae6fd,
    hemiGroundColor: 0x166534,
    sunColor: 0xfef3c7,
    sunIntensity: 2.3,
    sunPos: [70, 110, 40],
    scaleRadiusM: 290,
    trackWidth: 15,
    turns: 11,
    harmonics: [0.35, 0.14, 0.18, 0.05, 0.08],
    elevationAmp: 1.5,
  },
  {
    id: 'spa-ardennes',
    name: 'Spa-Francorchamps Ardennes',
    location: 'Stavelot, Belgium',
    difficulty: 'Technical',
    biome: 'alpine',
    tagline: 'Sweeping Eau Rouge Forest Elevation & Kemmel Straight',
    skyColor: 0x475569,
    fogColor: 0x64748b,
    fogDensity: 0.0032,
    hemiSkyColor: 0xcbd5e1,
    hemiGroundColor: 0x14532d,
    sunColor: 0xfef9c3,
    sunIntensity: 1.9,
    sunPos: [50, 95, -40],
    scaleRadiusM: 330,
    trackWidth: 14,
    turns: 19,
    harmonics: [0.22, 0.25, 0.12, 0.14, 0.06],
    elevationAmp: 5.5,
  },
  {
    id: 'nordschleife-green-hell',
    name: 'Nürburgring Green Hell',
    location: 'Eifel Mountains, Germany',
    difficulty: 'Technical',
    biome: 'alpine',
    tagline: 'Dense Eifel Forest Corners & High-Commitment Apexes',
    skyColor: 0x334155,
    fogColor: 0x475569,
    fogDensity: 0.0036,
    hemiSkyColor: 0x94a3b8,
    hemiGroundColor: 0x064e3b,
    sunColor: 0xfef08a,
    sunIntensity: 1.8,
    sunPos: [-50, 85, 30],
    scaleRadiusM: 380,
    trackWidth: 12.5,
    turns: 34,
    harmonics: [0.18, 0.21, 0.19, 0.16, 0.15],
    elevationAmp: 7.0,
  },
  {
    id: 'le-mans-sarthe',
    name: 'Circuit de la Sarthe 24H',
    location: 'Le Mans, France',
    difficulty: 'High-Speed',
    biome: 'gp',
    tagline: '24-Hour Mulsanne Straight Endurance Proving Circuit',
    skyColor: 0x1e293b,
    fogColor: 0x334155,
    fogDensity: 0.0025,
    hemiSkyColor: 0xf59e0b,
    hemiGroundColor: 0x14532d,
    sunColor: 0xfdba74,
    sunIntensity: 2.0,
    sunPos: [90, 40, -60],
    scaleRadiusM: 360,
    trackWidth: 15,
    turns: 16,
    harmonics: [0.42, 0.08, 0.16, 0.07, 0.05],
    elevationAmp: 2.2,
  },
  {
    id: 'suzuka-gp',
    name: 'Suzuka Technical GP',
    location: 'Mie Prefecture, Japan',
    difficulty: 'Technical',
    biome: 'gp',
    tagline: 'Famous S-Curves, Spoon Bend & 130R Full-Throttle Sweeper',
    skyColor: 0x38bdf8,
    fogColor: 0xbae6fd,
    fogDensity: 0.0023,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x15803d,
    sunColor: 0xfffbeb,
    sunIntensity: 2.3,
    sunPos: [70, 105, 45],
    scaleRadiusM: 295,
    trackWidth: 14,
    turns: 18,
    harmonics: [0.16, 0.28, 0.15, 0.11, 0.09],
    elevationAmp: 3.4,
  },
  {
    id: 'laguna-seca',
    name: 'Laguna Seca Monterey',
    location: 'California, USA',
    difficulty: 'Technical',
    biome: 'canyon',
    tagline: 'Steep Coastal Sand Hills & Famous Blind Crest Corkscrew',
    skyColor: 0x60a5fa,
    fogColor: 0xfde68a,
    fogDensity: 0.0023,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x78350f,
    sunColor: 0xffedd5,
    sunIntensity: 2.4,
    sunPos: [85, 80, 40],
    scaleRadiusM: 240,
    trackWidth: 13.5,
    turns: 11,
    harmonics: [0.22, 0.18, 0.12, 0.09, 0.06],
    elevationAmp: 6.2,
  },
  {
    id: 'interlagos',
    name: 'Interlagos São Paulo',
    location: 'São Paulo, Brazil',
    difficulty: 'Intermediate',
    biome: 'gp',
    tagline: 'Flowing Senna S Elevation Changes & High-Grip Stadium Bowl',
    skyColor: 0x2563eb,
    fogColor: 0x93c5fd,
    fogDensity: 0.0023,
    hemiSkyColor: 0xdbeafe,
    hemiGroundColor: 0x166534,
    sunColor: 0xfef9c3,
    sunIntensity: 2.4,
    sunPos: [75, 115, 35],
    scaleRadiusM: 265,
    trackWidth: 14.5,
    turns: 15,
    harmonics: [0.25, 0.15, 0.2, 0.08, 0.07],
    elevationAmp: 4.5,
  },
  {
    id: 'bathurst-panorama',
    name: 'Mount Panorama Bathurst',
    location: 'New South Wales, Australia',
    difficulty: 'Technical',
    biome: 'canyon',
    tagline: 'Mountain Ridge Concrete Walls & 300 km/h Conrod Straight',
    skyColor: 0x3b82f6,
    fogColor: 0xbfdbfe,
    fogDensity: 0.0022,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x365314,
    sunColor: 0xfff7ed,
    sunIntensity: 2.4,
    sunPos: [95, 95, 30],
    scaleRadiusM: 310,
    trackWidth: 13,
    turns: 23,
    harmonics: [0.32, 0.22, 0.18, 0.1, 0.08],
    elevationAmp: 7.5,
  },
  {
    id: 'imola-san-marino',
    name: 'Imola Autodromo Enzo',
    location: 'Emilia-Romagna, Italy',
    difficulty: 'Technical',
    biome: 'gp',
    tagline: 'Old-School Kerb-Attacking Italian Parkland Raceway',
    skyColor: 0x0284c7,
    fogColor: 0xbae6fd,
    fogDensity: 0.0022,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x166534,
    sunColor: 0xfef3c7,
    sunIntensity: 2.3,
    sunPos: [60, 100, 40],
    scaleRadiusM: 270,
    trackWidth: 13.5,
    turns: 19,
    harmonics: [0.28, 0.19, 0.14, 0.11, 0.06],
    elevationAmp: 3.2,
  },
  {
    id: 'mugello-tuscany',
    name: 'Mugello Tuscan Hills',
    location: 'Tuscany, Italy',
    difficulty: 'High-Speed',
    biome: 'gp',
    tagline: 'High-G Sweeping Arrabbiata Double Right in Rolling Hills',
    skyColor: 0x38bdf8,
    fogColor: 0xfef3c7,
    fogDensity: 0.0021,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x365314,
    sunColor: 0xfde68a,
    sunIntensity: 2.4,
    sunPos: [80, 90, 50],
    scaleRadiusM: 285,
    trackWidth: 14.5,
    turns: 15,
    harmonics: [0.26, 0.17, 0.16, 0.08, 0.05],
    elevationAmp: 4.8,
  },
  {
    id: 'red-bull-ring',
    name: 'Red Bull Ring Styria',
    location: 'Spielberg, Austria',
    difficulty: 'Intermediate',
    biome: 'alpine',
    tagline: 'Alpine Bowl High-Elevation Straightaways & Heavy Braking',
    skyColor: 0x2563eb,
    fogColor: 0xbfdbfe,
    fogDensity: 0.0025,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x14532d,
    sunColor: 0xfef9c3,
    sunIntensity: 2.2,
    sunPos: [65, 95, 20],
    scaleRadiusM: 255,
    trackWidth: 15,
    turns: 10,
    harmonics: [0.31, 0.16, 0.11, 0.06, 0.04],
    elevationAmp: 5.0,
  },
  {
    id: 'hockenheimring',
    name: 'Hockenheim Stadium GP',
    location: 'Baden-Württemberg, Germany',
    difficulty: 'Intermediate',
    biome: 'gp',
    tagline: 'Parabolika Flat-Out Curve Into Tight Motodrom Stadium',
    skyColor: 0x64748b,
    fogColor: 0x94a3b8,
    fogDensity: 0.0026,
    hemiSkyColor: 0xdbeafe,
    hemiGroundColor: 0x166534,
    sunColor: 0xfffbeb,
    sunIntensity: 2.0,
    sunPos: [55, 95, 35],
    scaleRadiusM: 270,
    trackWidth: 14.5,
    turns: 17,
    harmonics: [0.29, 0.14, 0.17, 0.09, 0.06],
    elevationAmp: 1.8,
  },
  {
    id: 'zandvoort-dunes',
    name: 'Zandvoort Coastal Dunes',
    location: 'North Holland, Netherlands',
    difficulty: 'Technical',
    biome: 'coastal',
    tagline: 'Steep Banked Seaside Turns Carved Into Shifting Sand Dunes',
    skyColor: 0x60a5fa,
    fogColor: 0xcbd5e1,
    fogDensity: 0.0026,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x713f12,
    sunColor: 0xfef9c3,
    sunIntensity: 2.1,
    sunPos: [-60, 85, 45],
    scaleRadiusM: 245,
    trackWidth: 13.5,
    turns: 14,
    harmonics: [0.24, 0.21, 0.13, 0.1, 0.07],
    elevationAmp: 4.0,
  },
  {
    id: 'barcelona-catalunya',
    name: 'Catalunya Montmeló GP',
    location: 'Barcelona, Spain',
    difficulty: 'Intermediate',
    biome: 'gp',
    tagline: 'Complete Aero Test Loop Mixing Fast Sweepers & Technical Sectors',
    skyColor: 0x38bdf8,
    fogColor: 0xbae6fd,
    fogDensity: 0.0021,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x365314,
    sunColor: 0xffedd5,
    sunIntensity: 2.4,
    sunPos: [80, 105, 40],
    scaleRadiusM: 268,
    trackWidth: 14.5,
    turns: 14,
    harmonics: [0.27, 0.18, 0.14, 0.07, 0.06],
    elevationAmp: 2.8,
  },
  {
    id: 'portimao-algarve',
    name: 'Portimão Algarve Rollercoaster',
    location: 'Algarve, Portugal',
    difficulty: 'Technical',
    biome: 'canyon',
    tagline: 'Blind Crest Jumps & Swooping Downhill Corners',
    skyColor: 0x2563eb,
    fogColor: 0xfde68a,
    fogDensity: 0.0021,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x78350f,
    sunColor: 0xfdba74,
    sunIntensity: 2.4,
    sunPos: [90, 90, 50],
    scaleRadiusM: 275,
    trackWidth: 14,
    turns: 15,
    harmonics: [0.23, 0.22, 0.15, 0.09, 0.07],
    elevationAmp: 6.5,
  },
  {
    id: 'road-america',
    name: 'Road America Kettle Moraine',
    location: 'Wisconsin, USA',
    difficulty: 'High-Speed',
    biome: 'alpine',
    tagline: 'High-Speed American Parkland Circuit Through Dense Woodlands',
    skyColor: 0x0284c7,
    fogColor: 0xbae6fd,
    fogDensity: 0.0023,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x14532d,
    sunColor: 0xfef9c3,
    sunIntensity: 2.2,
    sunPos: [70, 100, 35],
    scaleRadiusM: 325,
    trackWidth: 14,
    turns: 14,
    harmonics: [0.34, 0.16, 0.13, 0.06, 0.05],
    elevationAmp: 4.0,
  },
  {
    id: 'watkins-glen',
    name: 'Watkins Glen International',
    location: 'New York, USA',
    difficulty: 'Intermediate',
    biome: 'gp',
    tagline: 'Iconic Blue Guardrail Esses & High-Speed Boot Section',
    skyColor: 0x3b82f6,
    fogColor: 0xbfdbfe,
    fogDensity: 0.0024,
    hemiSkyColor: 0xdbeafe,
    hemiGroundColor: 0x14532d,
    sunColor: 0xfffbeb,
    sunIntensity: 2.1,
    sunPos: [60, 100, 40],
    scaleRadiusM: 280,
    trackWidth: 14.5,
    turns: 11,
    harmonics: [0.28, 0.2, 0.1, 0.07, 0.04],
    elevationAmp: 3.6,
  },
  {
    id: 'sebring-airfield',
    name: 'Sebring 12H Airfield',
    location: 'Florida, USA',
    difficulty: 'Intermediate',
    biome: 'coastal',
    tagline: 'Bumpy WW2 Concrete Runway Curves & Palms Under Hot Sun',
    skyColor: 0x0ea5e9,
    fogColor: 0xbae6fd,
    fogDensity: 0.002,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x365314,
    sunColor: 0xfef08a,
    sunIntensity: 2.5,
    sunPos: [85, 115, 50],
    scaleRadiusM: 295,
    trackWidth: 15.5,
    turns: 17,
    harmonics: [0.3, 0.19, 0.14, 0.08, 0.06],
    elevationAmp: 0.6,
  },
  {
    id: 'daytona-roval',
    name: 'Daytona International Roval',
    location: 'Florida, USA',
    difficulty: 'High-Speed',
    biome: 'gp',
    tagline: '31-Degree High-Banked Tri-Oval Meets Technical Infield',
    skyColor: 0x1e293b,
    fogColor: 0x334155,
    fogDensity: 0.0023,
    hemiSkyColor: 0xfbbf24,
    hemiGroundColor: 0x14532d,
    sunColor: 0xf59e0b,
    sunIntensity: 2.0,
    sunPos: [90, 45, 30],
    scaleRadiusM: 315,
    trackWidth: 16,
    turns: 12,
    harmonics: [0.39, 0.07, 0.12, 0.08, 0.05],
    elevationAmp: 2.2,
  },
  {
    id: 'fuji-speedway',
    name: 'Fuji Speedway Shizuoka',
    location: 'Shizuoka, Japan',
    difficulty: 'High-Speed',
    biome: 'alpine',
    tagline: '1.47 km Main Straight & Technical Mountain Foothill Section',
    skyColor: 0x60a5fa,
    fogColor: 0xdbeafe,
    fogDensity: 0.0026,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x1e3a1e,
    sunColor: 0xfff7ed,
    sunIntensity: 2.1,
    sunPos: [55, 85, -45],
    scaleRadiusM: 280,
    trackWidth: 15,
    turns: 16,
    harmonics: [0.37, 0.15, 0.14, 0.08, 0.05],
    elevationAmp: 3.8,
  },
  {
    id: 'motegi-twin-ring',
    name: 'Mobility Resort Motegi',
    location: 'Tochigi, Japan',
    difficulty: 'Intermediate',
    biome: 'gp',
    tagline: 'Stop-and-Go Heavy Braking Bridges & Forest Road Course',
    skyColor: 0x3b82f6,
    fogColor: 0xbfdbfe,
    fogDensity: 0.0024,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x14532d,
    sunColor: 0xfef9c3,
    sunIntensity: 2.2,
    sunPos: [70, 100, 35],
    scaleRadiusM: 265,
    trackWidth: 14,
    turns: 14,
    harmonics: [0.24, 0.22, 0.12, 0.07, 0.05],
    elevationAmp: 2.4,
  },
  {
    id: 'sepang-malaysia',
    name: 'Sepang International Circuit',
    location: 'Selangor, Malaysia',
    difficulty: 'Intermediate',
    biome: 'jungle',
    tagline: 'Wide Twin-Straight Tropical Grand Prix Circuit',
    skyColor: 0x0ea5e9,
    fogColor: 0xdbeafe,
    fogDensity: 0.0024,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x064e3b,
    sunColor: 0xfef08a,
    sunIntensity: 2.5,
    sunPos: [90, 125, 45],
    scaleRadiusM: 290,
    trackWidth: 16,
    turns: 15,
    harmonics: [0.32, 0.2, 0.14, 0.06, 0.07],
    elevationAmp: 2.5,
  },
  {
    id: 'yas-marina',
    name: 'Yas Marina Twilight',
    location: 'Abu Dhabi, UAE',
    difficulty: 'Intermediate',
    biome: 'night-city',
    tagline: 'Floodlit Yacht Harbor & Color-Changing Trackside Hotel',
    skyColor: 0x090d22,
    fogColor: 0x1e1b4b,
    fogDensity: 0.0025,
    hemiSkyColor: 0x38bdf8,
    hemiGroundColor: 0x0f172a,
    sunColor: 0xf97316,
    sunIntensity: 1.2,
    sunPos: [70, 35, 40],
    scaleRadiusM: 280,
    trackWidth: 15,
    turns: 16,
    harmonics: [0.26, 0.19, 0.18, 0.09, 0.05],
    elevationAmp: 1.4,
  },
  {
    id: 'bahrain-sakhir',
    name: 'Bahrain Sakhir Night Desert',
    location: 'Sakhir, Bahrain',
    difficulty: 'Intermediate',
    biome: 'night-city',
    tagline: '6,000 Stadium Floodlights Illuminating Desert GP Tarmac',
    skyColor: 0x070a14,
    fogColor: 0x18181b,
    fogDensity: 0.0024,
    hemiSkyColor: 0xfbbf24,
    hemiGroundColor: 0x451a03,
    sunColor: 0xfef3c7,
    sunIntensity: 1.3,
    sunPos: [30, 90, 30],
    scaleRadiusM: 285,
    trackWidth: 15.5,
    turns: 15,
    harmonics: [0.3, 0.16, 0.17, 0.08, 0.05],
    elevationAmp: 2.0,
  },
  {
    id: 'jeddah-corniche',
    name: 'Jeddah Corniche High-Speed',
    location: 'Jeddah, Saudi Arabia',
    difficulty: 'High-Speed',
    biome: 'night-city',
    tagline: 'World’s Fastest Street-Style GP Wall-to-Wall Sweepers',
    skyColor: 0x040711,
    fogColor: 0x0f172a,
    fogDensity: 0.0024,
    hemiSkyColor: 0x22d3ee,
    hemiGroundColor: 0x0f172a,
    sunColor: 0x38bdf8,
    sunIntensity: 1.2,
    sunPos: [40, 80, 40],
    scaleRadiusM: 320,
    trackWidth: 13.5,
    turns: 27,
    harmonics: [0.38, 0.14, 0.15, 0.12, 0.08],
    elevationAmp: 1.2,
  },
  {
    id: 'gilles-villeneuve',
    name: 'Circuit Gilles-Villeneuve',
    location: 'Montreal, Canada',
    difficulty: 'Intermediate',
    biome: 'coastal',
    tagline: 'Island Park Chicanes & Infamous Wall of Champions Exit',
    skyColor: 0x3b82f6,
    fogColor: 0xbfdbfe,
    fogDensity: 0.0023,
    hemiSkyColor: 0xdbeafe,
    hemiGroundColor: 0x166534,
    sunColor: 0xfffbeb,
    sunIntensity: 2.2,
    sunPos: [65, 95, 45],
    scaleRadiusM: 260,
    trackWidth: 14,
    turns: 14,
    harmonics: [0.36, 0.11, 0.18, 0.06, 0.05],
    elevationAmp: 0.9,
  },
  {
    id: 'cota-austin',
    name: 'Circuit of the Americas',
    location: 'Austin, Texas, USA',
    difficulty: 'Technical',
    biome: 'canyon',
    tagline: '133-Foot Uphill Turn 1 & Rapid Maggotts-Style Esses',
    skyColor: 0x0284c7,
    fogColor: 0xfef3c7,
    fogDensity: 0.0021,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x78350f,
    sunColor: 0xffedd5,
    sunIntensity: 2.5,
    sunPos: [85, 110, 40],
    scaleRadiusM: 295,
    trackWidth: 15,
    turns: 20,
    harmonics: [0.29, 0.21, 0.16, 0.11, 0.07],
    elevationAmp: 5.8,
  },
  {
    id: 'brands-hatch',
    name: 'Brands Hatch Grand Prix',
    location: 'Kent, UK',
    difficulty: 'Technical',
    biome: 'gp',
    tagline: 'Paddock Hill Plunge & Classic British Woodland Elevation',
    skyColor: 0x475569,
    fogColor: 0x94a3b8,
    fogDensity: 0.0029,
    hemiSkyColor: 0xe2e8f0,
    hemiGroundColor: 0x14532d,
    sunColor: 0xfef9c3,
    sunIntensity: 1.9,
    sunPos: [50, 90, 30],
    scaleRadiusM: 225,
    trackWidth: 13,
    turns: 9,
    harmonics: [0.24, 0.15, 0.1, 0.08, 0.04],
    elevationAmp: 4.6,
  },
  {
    id: 'donington-park',
    name: 'Donington Park National',
    location: 'Leicestershire, UK',
    difficulty: 'Intermediate',
    biome: 'gp',
    tagline: 'Downhill Craner Curves & Iconic Dunlop Tire Bridge',
    skyColor: 0x64748b,
    fogColor: 0xcbd5e1,
    fogDensity: 0.0028,
    hemiSkyColor: 0xe2e8f0,
    hemiGroundColor: 0x166534,
    sunColor: 0xfef9c3,
    sunIntensity: 1.9,
    sunPos: [60, 85, 35],
    scaleRadiusM: 235,
    trackWidth: 13.5,
    turns: 12,
    harmonics: [0.21, 0.19, 0.13, 0.07, 0.04],
    elevationAmp: 4.2,
  },
  {
    id: 'kyalami-sa',
    name: 'Kyalami Grand Prix Circuit',
    location: 'Midrand, South Africa',
    difficulty: 'Intermediate',
    biome: 'canyon',
    tagline: 'High-Altitude Savanna Rhythm Track & Sunset Kink',
    skyColor: 0xf97316,
    fogColor: 0xfdba74,
    fogDensity: 0.0022,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x7c2d12,
    sunColor: 0xfb923c,
    sunIntensity: 2.3,
    sunPos: [95, 50, 60],
    scaleRadiusM: 260,
    trackWidth: 14,
    turns: 16,
    harmonics: [0.25, 0.17, 0.15, 0.09, 0.05],
    elevationAmp: 4.4,
  },

  {
    id: 'shuto-c1-loop',
    name: 'Shuto Expressway C1 Loop',
    location: 'Chiyoda, Tokyo, Japan',
    difficulty: 'Technical',
    biome: 'night-city',
    tagline: 'Narrow Elevated Steel Concrete Viaducts & Neon Office Towers',
    skyColor: 0x050712,
    fogColor: 0x090d22,
    fogDensity: 0.0029,
    hemiSkyColor: 0x38bdf8,
    hemiGroundColor: 0x1e1b4b,
    sunColor: 0xf472b6,
    sunIntensity: 1.0,
    sunPos: [25, 70, 25],
    scaleRadiusM: 270,
    trackWidth: 12.5,
    turns: 22,
    harmonics: [0.22, 0.24, 0.19, 0.14, 0.08],
    elevationAmp: 2.5,
  },
  {
    id: 'daikoku-pier',
    name: 'Yokohama Daikoku Wharf',
    location: 'Yokohama, Japan',
    difficulty: 'Intermediate',
    biome: 'night-city',
    tagline: 'JDM Midnight Meet Island Spiral & Harbor Container Docks',
    skyColor: 0x060916,
    fogColor: 0x0f172a,
    fogDensity: 0.0027,
    hemiSkyColor: 0x22d3ee,
    hemiGroundColor: 0x0f172a,
    sunColor: 0xf59e0b,
    sunIntensity: 1.1,
    sunPos: [35, 80, 20],
    scaleRadiusM: 245,
    trackWidth: 14,
    turns: 14,
    harmonics: [0.2, 0.26, 0.13, 0.08, 0.06],
    elevationAmp: 1.6,
  },
  {
    id: 'osaka-kanjo',
    name: 'Osaka Kanjo Loop No. 1',
    location: 'Osaka, Japan',
    difficulty: 'High-Speed',
    biome: 'night-city',
    tagline: 'Relentless Overhead Expressway Sweepers Through Dotonbori',
    skyColor: 0x070816,
    fogColor: 0x1e1b4b,
    fogDensity: 0.0028,
    hemiSkyColor: 0xe879f9,
    hemiGroundColor: 0x09090b,
    sunColor: 0x38bdf8,
    sunIntensity: 1.1,
    sunPos: [20, 75, 25],
    scaleRadiusM: 280,
    trackWidth: 13.5,
    turns: 16,
    harmonics: [0.33, 0.12, 0.17, 0.09, 0.05],
    elevationAmp: 1.2,
  },
  {
    id: 'monaco-harbor',
    name: 'Monaco Monte Carlo Harbor',
    location: 'Monte Carlo, Monaco',
    difficulty: 'Technical',
    biome: 'coastal',
    tagline: 'Tight Mediterranean Yacht Quayside Chicanes & Casino Hairpin',
    skyColor: 0x0ea5e9,
    fogColor: 0xbae6fd,
    fogDensity: 0.0022,
    hemiSkyColor: 0xfef9c3,
    hemiGroundColor: 0x334155,
    sunColor: 0xffffff,
    sunIntensity: 2.4,
    sunPos: [70, 110, 40],
    scaleRadiusM: 195,
    trackWidth: 11.5,
    turns: 19,
    harmonics: [0.18, 0.27, 0.21, 0.15, 0.09],
    elevationAmp: 4.5,
  },
  {
    id: 'singapore-marina-bay',
    name: 'Marina Bay Floodlit Street',
    location: 'Singapore',
    difficulty: 'Technical',
    biome: 'night-city',
    tagline: 'Tropical Midnight City Lights & Tight 90-Degree Skyline Corners',
    skyColor: 0x050814,
    fogColor: 0x0f172a,
    fogDensity: 0.0025,
    hemiSkyColor: 0x38bdf8,
    hemiGroundColor: 0x1e293b,
    sunColor: 0xfef08a,
    sunIntensity: 1.3,
    sunPos: [30, 85, 30],
    scaleRadiusM: 265,
    trackWidth: 13,
    turns: 19,
    harmonics: [0.24, 0.2, 0.22, 0.13, 0.08],
    elevationAmp: 1.0,
  },
  {
    id: 'baku-castle-street',
    name: 'Baku Old City Fortress',
    location: 'Baku, Azerbaijan',
    difficulty: 'High-Speed',
    biome: 'gp',
    tagline: 'Ultra-Narrow Medieval Tower Squeeze Into 2.2 km Main Straight',
    skyColor: 0x3b82f6,
    fogColor: 0xbfdbfe,
    fogDensity: 0.0022,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x475569,
    sunColor: 0xffedd5,
    sunIntensity: 2.3,
    sunPos: [80, 95, 40],
    scaleRadiusM: 310,
    trackWidth: 12.5,
    turns: 20,
    harmonics: [0.4, 0.13, 0.19, 0.11, 0.06],
    elevationAmp: 2.4,
  },
  {
    id: 'macau-guia',
    name: 'Macau Guia Hill Street',
    location: 'Macau, China',
    difficulty: 'Technical',
    biome: 'night-city',
    tagline: 'Infamous Melco Hairpin & High-Speed Fisherman’s Wharf Armco',
    skyColor: 0x090d1e,
    fogColor: 0x1e1b4b,
    fogDensity: 0.0026,
    hemiSkyColor: 0xfbbf24,
    hemiGroundColor: 0x18181b,
    sunColor: 0xf43f5e,
    sunIntensity: 1.1,
    sunPos: [25, 80, 30],
    scaleRadiusM: 280,
    trackWidth: 11.5,
    turns: 24,
    harmonics: [0.35, 0.19, 0.21, 0.15, 0.1],
    elevationAmp: 5.0,
  },
  {
    id: 'las-vegas-strip',
    name: 'Las Vegas Neon Boulevard',
    location: 'Nevada, USA',
    difficulty: 'High-Speed',
    biome: 'night-city',
    tagline: '340 km/h Midnight Pull Past Glowing Resort Towers',
    skyColor: 0x050510,
    fogColor: 0x1e1b4b,
    fogDensity: 0.0024,
    hemiSkyColor: 0xf43f5e,
    hemiGroundColor: 0x0f172a,
    sunColor: 0xfacc15,
    sunIntensity: 1.2,
    sunPos: [30, 75, 40],
    scaleRadiusM: 315,
    trackWidth: 15,
    turns: 17,
    harmonics: [0.38, 0.14, 0.16, 0.09, 0.05],
    elevationAmp: 0.5,
  },
  {
    id: 'miami-ocean-drive',
    name: 'Miami Biscayne Palm Loop',
    location: 'Miami, Florida, USA',
    difficulty: 'Intermediate',
    biome: 'coastal',
    tagline: 'Neon Art-Deco Sunset Boulevards & Yacht Bay Bridge',
    skyColor: 0xf43f5e,
    fogColor: 0xfb923c,
    fogDensity: 0.0022,
    hemiSkyColor: 0xfbcfe8,
    hemiGroundColor: 0x1e293b,
    sunColor: 0xfde047,
    sunIntensity: 2.1,
    sunPos: [90, 40, 50],
    scaleRadiusM: 270,
    trackWidth: 14.5,
    turns: 19,
    harmonics: [0.27, 0.2, 0.15, 0.1, 0.06],
    elevationAmp: 1.2,
  },
  {
    id: 'chicago-lakefront',
    name: 'Chicago Grant Park Street',
    location: 'Illinois, USA',
    difficulty: 'Intermediate',
    biome: 'night-city',
    tagline: 'Dusk Skyline Concrete Walls & Lake Michigan Shorelines',
    skyColor: 0x0f172a,
    fogColor: 0x1e293b,
    fogDensity: 0.0026,
    hemiSkyColor: 0x38bdf8,
    hemiGroundColor: 0x18181b,
    sunColor: 0xfdba74,
    sunIntensity: 1.3,
    sunPos: [40, 60, 40],
    scaleRadiusM: 220,
    trackWidth: 13.5,
    turns: 12,
    harmonics: [0.29, 0.15, 0.22, 0.09, 0.04],
    elevationAmp: 0.8,
  },
  {
    id: 'london-docklands',
    name: 'London Canary Wharf',
    location: 'London, UK',
    difficulty: 'Technical',
    biome: 'night-city',
    tagline: 'Rain-Slicked Financial Towers & Tight Thames Quay Hairpins',
    skyColor: 0x0b1120,
    fogColor: 0x1e293b,
    fogDensity: 0.0031,
    hemiSkyColor: 0x94a3b8,
    hemiGroundColor: 0x0f172a,
    sunColor: 0x38bdf8,
    sunIntensity: 1.0,
    sunPos: [25, 70, 20],
    scaleRadiusM: 215,
    trackWidth: 12.5,
    turns: 18,
    harmonics: [0.24, 0.23, 0.19, 0.12, 0.07],
    elevationAmp: 1.0,
  },
  {
    id: 'paris-champs',
    name: 'Paris Seine Grand Street',
    location: 'Paris, France',
    difficulty: 'Intermediate',
    biome: 'night-city',
    tagline: 'Floodlit Grand Boulevards & Riverbank Cobble Chicanes',
    skyColor: 0x111827,
    fogColor: 0x1f2937,
    fogDensity: 0.0027,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x18181b,
    sunColor: 0xfbbf24,
    sunIntensity: 1.2,
    sunPos: [30, 65, 30],
    scaleRadiusM: 250,
    trackWidth: 13.5,
    turns: 16,
    harmonics: [0.31, 0.16, 0.17, 0.08, 0.06],
    elevationAmp: 1.2,
  },
  {
    id: 'seoul-gangnam-night',
    name: 'Seoul Gangnam Neon Run',
    location: 'Seoul, South Korea',
    difficulty: 'High-Speed',
    biome: 'night-city',
    tagline: 'Wide Six-Lane Han River Viaducts & Holographic City Skyline',
    skyColor: 0x050814,
    fogColor: 0x0f172a,
    fogDensity: 0.0025,
    hemiSkyColor: 0x38bdf8,
    hemiGroundColor: 0x1e1b4b,
    sunColor: 0xc084fc,
    sunIntensity: 1.1,
    sunPos: [35, 80, 25],
    scaleRadiusM: 275,
    trackWidth: 15,
    turns: 14,
    harmonics: [0.34, 0.15, 0.13, 0.08, 0.05],
    elevationAmp: 1.5,
  },
  {
    id: 'hong-kong-harbor',
    name: 'Hong Kong Victoria Harbor',
    location: 'Kowloon, Hong Kong',
    difficulty: 'Technical',
    biome: 'night-city',
    tagline: 'Dense Neon Towers Flanking Waterfront Tunnel Exit',
    skyColor: 0x040711,
    fogColor: 0x0e172a,
    fogDensity: 0.0028,
    hemiSkyColor: 0x06b6d4,
    hemiGroundColor: 0x09090b,
    sunColor: 0xf43f5e,
    sunIntensity: 1.1,
    sunPos: [20, 70, 30],
    scaleRadiusM: 240,
    trackWidth: 12.5,
    turns: 20,
    harmonics: [0.22, 0.25, 0.18, 0.13, 0.09],
    elevationAmp: 2.2,
  },
  {
    id: 'dubai-marina-circuit',
    name: 'Dubai Marina Tower Circuit',
    location: 'Dubai, UAE',
    difficulty: 'High-Speed',
    biome: 'night-city',
    tagline: 'Luxury Waterfront Skyscrapers & Sweeping Pier Hairpins',
    skyColor: 0x090d22,
    fogColor: 0x1e1b4b,
    fogDensity: 0.0024,
    hemiSkyColor: 0xfbbf24,
    hemiGroundColor: 0x0f172a,
    sunColor: 0x38bdf8,
    sunIntensity: 1.2,
    sunPos: [40, 85, 40],
    scaleRadiusM: 295,
    trackWidth: 15.5,
    turns: 16,
    harmonics: [0.33, 0.17, 0.14, 0.07, 0.05],
    elevationAmp: 1.0,
  },
  {
    id: 'long-beach-gp',
    name: 'Long Beach Shoreline GP',
    location: 'California, USA',
    difficulty: 'Intermediate',
    biome: 'coastal',
    tagline: 'Palm-Lined Shoreline Drive & Signature Dolphin Fountain Loop',
    skyColor: 0x38bdf8,
    fogColor: 0xbae6fd,
    fogDensity: 0.0021,
    hemiSkyColor: 0xfef9c3,
    hemiGroundColor: 0x334155,
    sunColor: 0xfffbeb,
    sunIntensity: 2.4,
    sunPos: [80, 105, 40],
    scaleRadiusM: 235,
    trackWidth: 13.5,
    turns: 11,
    harmonics: [0.31, 0.13, 0.16, 0.07, 0.04],
    elevationAmp: 1.1,
  },
  {
    id: 'albert-park',
    name: 'Melbourne Albert Park',
    location: 'Melbourne, Australia',
    difficulty: 'Intermediate',
    biome: 'coastal',
    tagline: 'Fast Lakeside Parkland Boulevard Curves',
    skyColor: 0x2563eb,
    fogColor: 0xbfdbfe,
    fogDensity: 0.0021,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x166534,
    sunColor: 0xfef3c7,
    sunIntensity: 2.3,
    sunPos: [75, 110, 40],
    scaleRadiusM: 280,
    trackWidth: 14.5,
    turns: 14,
    harmonics: [0.27, 0.17, 0.15, 0.09, 0.05],
    elevationAmp: 0.7,
  },
  {
    id: 'tor-toronto',
    name: 'Toronto Lakeshore Street',
    location: 'Ontario, Canada',
    difficulty: 'Technical',
    biome: 'gp',
    tagline: 'Exhibition Place Concrete Chicanes & Princes’ Gates Straight',
    skyColor: 0x60a5fa,
    fogColor: 0xdbeafe,
    fogDensity: 0.0023,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x334155,
    sunColor: 0xfff7ed,
    sunIntensity: 2.2,
    sunPos: [70, 100, 35],
    scaleRadiusM: 225,
    trackWidth: 13,
    turns: 11,
    harmonics: [0.32, 0.12, 0.18, 0.07, 0.05],
    elevationAmp: 0.9,
  },
  {
    id: 'surfers-paradise',
    name: 'Gold Coast Surfers Beach',
    location: 'Queensland, Australia',
    difficulty: 'High-Speed',
    biome: 'coastal',
    tagline: 'High-Rise Beachfront Chicane & Full-Throttle Palm Straight',
    skyColor: 0x0ea5e9,
    fogColor: 0xbae6fd,
    fogDensity: 0.002,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x334155,
    sunColor: 0xfef08a,
    sunIntensity: 2.5,
    sunPos: [85, 115, 45],
    scaleRadiusM: 245,
    trackWidth: 13.5,
    turns: 15,
    harmonics: [0.34, 0.16, 0.19, 0.08, 0.05],
    elevationAmp: 0.6,
  },
  {
    id: 'st-petersburg-bay',
    name: 'St. Petersburg Waterfront',
    location: 'Florida, USA',
    difficulty: 'Intermediate',
    biome: 'coastal',
    tagline: 'Airport Runway Start Straight Into Yacht Marina Corners',
    skyColor: 0x38bdf8,
    fogColor: 0xbae6fd,
    fogDensity: 0.0021,
    hemiSkyColor: 0xfef9c3,
    hemiGroundColor: 0x166534,
    sunColor: 0xffedd5,
    sunIntensity: 2.4,
    sunPos: [80, 110, 40],
    scaleRadiusM: 220,
    trackWidth: 14,
    turns: 14,
    harmonics: [0.28, 0.15, 0.17, 0.08, 0.05],
    elevationAmp: 0.5,
  },
  {
    id: 'rome-eur-night',
    name: 'Rome EUR Neon Street',
    location: 'Rome, Italy',
    difficulty: 'Technical',
    biome: 'night-city',
    tagline: 'Classic Colonnade Piazzas Lit Under Italian Night Skies',
    skyColor: 0x090b18,
    fogColor: 0x1e293b,
    fogDensity: 0.0027,
    hemiSkyColor: 0xfbbf24,
    hemiGroundColor: 0x18181b,
    sunColor: 0xf59e0b,
    sunIntensity: 1.1,
    sunPos: [25, 70, 25],
    scaleRadiusM: 230,
    trackWidth: 12.5,
    turns: 19,
    harmonics: [0.21, 0.23, 0.2, 0.12, 0.07],
    elevationAmp: 2.1,
  },
  {
    id: 'berlin-tempelhof',
    name: 'Berlin Tempelhof Apron',
    location: 'Berlin, Germany',
    difficulty: 'Technical',
    biome: 'gp',
    tagline: 'Wide Concrete Historic Airport Apron Technical Hairpins',
    skyColor: 0x64748b,
    fogColor: 0x94a3b8,
    fogDensity: 0.0027,
    hemiSkyColor: 0xe2e8f0,
    hemiGroundColor: 0x334155,
    sunColor: 0xfef9c3,
    sunIntensity: 1.9,
    sunPos: [55, 85, 35],
    scaleRadiusM: 210,
    trackWidth: 15,
    turns: 10,
    harmonics: [0.24, 0.18, 0.14, 0.06, 0.04],
    elevationAmp: 0.3,
  },
  {
    id: 'new-york-brooklyn',
    name: 'Brooklyn Harbor Cruiseway',
    location: 'New York, USA',
    difficulty: 'Intermediate',
    biome: 'night-city',
    tagline: 'Waterfront Terminal Steel Barriers Facing Manhattan Lights',
    skyColor: 0x0a0f1e,
    fogColor: 0x1e293b,
    fogDensity: 0.0027,
    hemiSkyColor: 0x38bdf8,
    hemiGroundColor: 0x0f172a,
    sunColor: 0xfef08a,
    sunIntensity: 1.1,
    sunPos: [30, 75, 30],
    scaleRadiusM: 215,
    trackWidth: 13.5,
    turns: 14,
    harmonics: [0.27, 0.19, 0.15, 0.09, 0.05],
    elevationAmp: 0.5,
  },
  {
    id: 'pau-street',
    name: 'Circuit de Pau Ville',
    location: 'Pyrénées-Atlantiques, France',
    difficulty: 'Technical',
    biome: 'alpine',
    tagline: 'Tight Historic French Street Circuit Beneath Pyrenean Trees',
    skyColor: 0x60a5fa,
    fogColor: 0xdbeafe,
    fogDensity: 0.0024,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x14532d,
    sunColor: 0xfef9c3,
    sunIntensity: 2.1,
    sunPos: [60, 95, 35],
    scaleRadiusM: 205,
    trackWidth: 11.5,
    turns: 15,
    harmonics: [0.2, 0.24, 0.17, 0.11, 0.07],
    elevationAmp: 3.9,
  },
  {
    id: 'adelaide-parklands',
    name: 'Adelaide East Parklands',
    location: 'Adelaide, Australia',
    difficulty: 'High-Speed',
    biome: 'gp',
    tagline: 'Fast Sweeping Senna Chicane & Brabham Straight',
    skyColor: 0x38bdf8,
    fogColor: 0xbae6fd,
    fogDensity: 0.0021,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x166534,
    sunColor: 0xfff7ed,
    sunIntensity: 2.4,
    sunPos: [80, 110, 45],
    scaleRadiusM: 255,
    trackWidth: 14,
    turns: 14,
    harmonics: [0.33, 0.14, 0.16, 0.07, 0.05],
    elevationAmp: 0.8,
  },

  {
    id: 'hakone-turnpike',
    name: 'Hakone Turnpike Touge',
    location: 'Kanagawa, Japan',
    difficulty: 'Technical',
    biome: 'alpine',
    tagline: 'Sweeping Mountain Pine Touge Made Famous by Midnight Clubs',
    skyColor: 0x334155,
    fogColor: 0x64748b,
    fogDensity: 0.0036,
    hemiSkyColor: 0xcbd5e1,
    hemiGroundColor: 0x14532d,
    sunColor: 0xfde68a,
    sunIntensity: 1.8,
    sunPos: [-45, 75, -25],
    scaleRadiusM: 245,
    trackWidth: 11.5,
    turns: 19,
    harmonics: [0.22, 0.28, 0.19, 0.13, 0.09],
    elevationAmp: 6.2,
  },
  {
    id: 'mount-haruna',
    name: 'Mount Haruna Downhill',
    location: 'Gunma, Japan',
    difficulty: 'Technical',
    biome: 'night-city',
    tagline: 'Midnight Guardrail Switchbacks & Five Consecutive Hairpins',
    skyColor: 0x090b16,
    fogColor: 0x1e293b,
    fogDensity: 0.0034,
    hemiSkyColor: 0x94a3b8,
    hemiGroundColor: 0x064e3b,
    sunColor: 0xfef08a,
    sunIntensity: 1.0,
    sunPos: [20, 70, -30],
    scaleRadiusM: 235,
    trackWidth: 11,
    turns: 22,
    harmonics: [0.18, 0.31, 0.22, 0.15, 0.1],
    elevationAmp: 7.4,
  },
  {
    id: 'irohazaka-slopes',
    name: 'Irohazaka 48 Hairpins',
    location: 'Nikko, Tochigi, Japan',
    difficulty: 'Technical',
    biome: 'alpine',
    tagline: 'Tight Steep Cliffside Hairpins Drop Through Autumn Pines',
    skyColor: 0x7c2d12,
    fogColor: 0xb45309,
    fogDensity: 0.0031,
    hemiSkyColor: 0xfed7aa,
    hemiGroundColor: 0x365314,
    sunColor: 0xfdba74,
    sunIntensity: 2.0,
    sunPos: [70, 55, 40],
    scaleRadiusM: 225,
    trackWidth: 11,
    turns: 26,
    harmonics: [0.15, 0.29, 0.24, 0.18, 0.12],
    elevationAmp: 8.0,
  },
  {
    id: 'tsukuba-fruit-line',
    name: 'Tsukuba Fruit Line',
    location: 'Ibaraki, Japan',
    difficulty: 'Technical',
    biome: 'alpine',
    tagline: 'Technical Ridge Touge Linking Tight Hairpins & Fast Bridges',
    skyColor: 0x38bdf8,
    fogColor: 0xbae6fd,
    fogDensity: 0.0025,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x166534,
    sunColor: 0xfef9c3,
    sunIntensity: 2.1,
    sunPos: [60, 90, 35],
    scaleRadiusM: 215,
    trackWidth: 11.5,
    turns: 17,
    harmonics: [0.21, 0.24, 0.18, 0.12, 0.08],
    elevationAmp: 4.5,
  },
  {
    id: 'stelvio-pass',
    name: 'Passo dello Stelvio',
    location: 'South Tyrol, Italy',
    difficulty: 'Technical',
    biome: 'snow',
    tagline: '2,757m High Alpine Switchbacks Flanked by Snow Walls',
    skyColor: 0x60a5fa,
    fogColor: 0xe2e8f0,
    fogDensity: 0.003,
    hemiSkyColor: 0xf8fafc,
    hemiGroundColor: 0x475569,
    sunColor: 0xffffff,
    sunIntensity: 2.3,
    sunPos: [55, 95, -20],
    scaleRadiusM: 260,
    trackWidth: 11,
    turns: 28,
    harmonics: [0.17, 0.3, 0.25, 0.17, 0.12],
    elevationAmp: 8.5,
  },
  {
    id: 'pikes-peak-clouds',
    name: 'Pikes Peak To the Clouds',
    location: 'Colorado Rockies, USA',
    difficulty: 'Technical',
    biome: 'snow',
    tagline: 'Thin-Air 14,115-Foot Summit Time Attack Guardrail Edges',
    skyColor: 0x2563eb,
    fogColor: 0xdbeafe,
    fogDensity: 0.0028,
    hemiSkyColor: 0xf8fafc,
    hemiGroundColor: 0x475569,
    sunColor: 0xfffbeb,
    sunIntensity: 2.4,
    sunPos: [70, 100, 30],
    scaleRadiusM: 290,
    trackWidth: 12,
    turns: 25,
    harmonics: [0.23, 0.26, 0.21, 0.16, 0.11],
    elevationAmp: 8.2,
  },
  {
    id: 'transfagarasan',
    name: 'Transfăgărășan Highway',
    location: 'Carpathians, Romania',
    difficulty: 'Intermediate',
    biome: 'alpine',
    tagline: 'Sweeping Mountain Viaducts & Cloud-Covered Alpine Valley',
    skyColor: 0x475569,
    fogColor: 0x94a3b8,
    fogDensity: 0.0034,
    hemiSkyColor: 0xe2e8f0,
    hemiGroundColor: 0x1e3a1e,
    sunColor: 0xfef3c7,
    sunIntensity: 1.9,
    sunPos: [-50, 80, 40],
    scaleRadiusM: 270,
    trackWidth: 12.5,
    turns: 21,
    harmonics: [0.26, 0.23, 0.17, 0.13, 0.08],
    elevationAmp: 6.4,
  },
  {
    id: 'col-de-turini',
    name: 'Col de Turini Night Stage',
    location: 'Alpes-Maritimes, France',
    difficulty: 'Technical',
    biome: 'night-city',
    tagline: 'Legendary Monte Carlo Midnight Fog Mountain Tarmac',
    skyColor: 0x070b14,
    fogColor: 0x1e293b,
    fogDensity: 0.004,
    hemiSkyColor: 0x94a3b8,
    hemiGroundColor: 0x0f172a,
    sunColor: 0xe0f2fe,
    sunIntensity: 0.9,
    sunPos: [20, 60, -20],
    scaleRadiusM: 250,
    trackWidth: 11,
    turns: 23,
    harmonics: [0.19, 0.27, 0.2, 0.16, 0.1],
    elevationAmp: 6.8,
  },
  {
    id: 'grossglockner-alps',
    name: 'Großglockner High Alpine',
    location: 'Carinthia, Austria',
    difficulty: 'Intermediate',
    biome: 'snow',
    tagline: 'Glacier Peaks Overlooking Sweeping High-Altitude Hairpins',
    skyColor: 0x3b82f6,
    fogColor: 0xe2e8f0,
    fogDensity: 0.0028,
    hemiSkyColor: 0xf8fafc,
    hemiGroundColor: 0x334155,
    sunColor: 0xffffff,
    sunIntensity: 2.3,
    sunPos: [60, 100, 30],
    scaleRadiusM: 265,
    trackWidth: 12,
    turns: 20,
    harmonics: [0.24, 0.24, 0.16, 0.12, 0.08],
    elevationAmp: 7.0,
  },
  {
    id: 'tianmen-skyroad',
    name: 'Tianmen 99 Bends',
    location: 'Hunan, China',
    difficulty: 'Technical',
    biome: 'alpine',
    tagline: 'Dramatic Mist-Cloaked Cliffside Corkscrews & Stone Pillars',
    skyColor: 0x334155,
    fogColor: 0x94a3b8,
    fogDensity: 0.0038,
    hemiSkyColor: 0xe2e8f0,
    hemiGroundColor: 0x064e3b,
    sunColor: 0xfef08a,
    sunIntensity: 1.7,
    sunPos: [-40, 80, -30],
    scaleRadiusM: 235,
    trackWidth: 11,
    turns: 27,
    harmonics: [0.16, 0.29, 0.24, 0.17, 0.13],
    elevationAmp: 7.8,
  },
  {
    id: 'jebel-hafeet',
    name: 'Jebel Hafeet Mountain',
    location: 'Al Ain, UAE',
    difficulty: 'High-Speed',
    biome: 'canyon',
    tagline: 'Glass-Smooth Three-Lane Limestone Desert Mountain Pass',
    skyColor: 0xea580c,
    fogColor: 0xfdba74,
    fogDensity: 0.0022,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x7c2d12,
    sunColor: 0xffedd5,
    sunIntensity: 2.5,
    sunPos: [90, 60, 50],
    scaleRadiusM: 260,
    trackWidth: 14,
    turns: 21,
    harmonics: [0.28, 0.21, 0.16, 0.1, 0.07],
    elevationAmp: 6.2,
  },
  {
    id: 'tai-mo-shan',
    name: 'Tai Mo Shan Midnight',
    location: 'New Territories, Hong Kong',
    difficulty: 'Technical',
    biome: 'night-city',
    tagline: 'Subtropical Foggy Ridge Switchbacks Above City Lights',
    skyColor: 0x070a14,
    fogColor: 0x1e293b,
    fogDensity: 0.0036,
    hemiSkyColor: 0x38bdf8,
    hemiGroundColor: 0x064e3b,
    sunColor: 0x38bdf8,
    sunIntensity: 1.0,
    sunPos: [25, 65, 25],
    scaleRadiusM: 225,
    trackWidth: 11.5,
    turns: 20,
    harmonics: [0.2, 0.26, 0.21, 0.14, 0.09],
    elevationAmp: 5.5,
  },
  {
    id: 'mount-washington',
    name: 'Mount Washington Auto Road',
    location: 'New Hampshire, USA',
    difficulty: 'Technical',
    biome: 'alpine',
    tagline: 'Relentless Steep Pine-Line Climb into Alpine Granite Tundra',
    skyColor: 0x64748b,
    fogColor: 0xcbd5e1,
    fogDensity: 0.0034,
    hemiSkyColor: 0xe2e8f0,
    hemiGroundColor: 0x1e3a1e,
    sunColor: 0xfef9c3,
    sunIntensity: 1.9,
    sunPos: [50, 80, 30],
    scaleRadiusM: 250,
    trackWidth: 11.5,
    turns: 22,
    harmonics: [0.22, 0.25, 0.19, 0.13, 0.09],
    elevationAmp: 6.9,
  },
  {
    id: 'targa-florio',
    name: 'Madonie Targa Florio',
    location: 'Sicily, Italy',
    difficulty: 'Intermediate',
    biome: 'canyon',
    tagline: 'Sun-Drenched Sicilian Stone Village & Olive Mountain Loop',
    skyColor: 0x38bdf8,
    fogColor: 0xfef3c7,
    fogDensity: 0.0021,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x78350f,
    sunColor: 0xfde68a,
    sunIntensity: 2.5,
    sunPos: [85, 100, 45],
    scaleRadiusM: 335,
    trackWidth: 12.5,
    turns: 29,
    harmonics: [0.27, 0.22, 0.19, 0.15, 0.1],
    elevationAmp: 5.8,
  },
  {
    id: 'furka-pass',
    name: 'Swiss Furka Glacier Pass',
    location: 'Uri / Valais, Switzerland',
    difficulty: 'Technical',
    biome: 'snow',
    tagline: 'High Alpine Cliff Edge Curves Passing Belvédère Overlook',
    skyColor: 0x60a5fa,
    fogColor: 0xe2e8f0,
    fogDensity: 0.0029,
    hemiSkyColor: 0xf8fafc,
    hemiGroundColor: 0x475569,
    sunColor: 0xffffff,
    sunIntensity: 2.3,
    sunPos: [60, 95, -25],
    scaleRadiusM: 255,
    trackWidth: 11.5,
    turns: 21,
    harmonics: [0.21, 0.27, 0.18, 0.14, 0.08],
    elevationAmp: 7.2,
  },

  {
    id: 'monument-valley',
    name: 'Monument Valley Run',
    location: 'Arizona / Utah, USA',
    difficulty: 'High-Speed',
    biome: 'canyon',
    tagline: 'Towering Red Sandstone Buttes Flanking Desert Sweepers',
    skyColor: 0xd97706,
    fogColor: 0xfdba74,
    fogDensity: 0.0022,
    hemiSkyColor: 0xfed7aa,
    hemiGroundColor: 0x7c2d12,
    sunColor: 0xfb923c,
    sunIntensity: 2.5,
    sunPos: [95, 55, 55],
    scaleRadiusM: 310,
    trackWidth: 16,
    turns: 12,
    harmonics: [0.34, 0.15, 0.13, 0.06, 0.04],
    elevationAmp: 2.8,
  },
  {
    id: 'pacific-coast-hwy',
    name: 'Big Sur Pacific Coast Hwy',
    location: 'California, USA',
    difficulty: 'Intermediate',
    biome: 'coastal',
    tagline: 'Bixby Arch Bridges Perched Above Crashing Pacific Ocean',
    skyColor: 0x0ea5e9,
    fogColor: 0xbae6fd,
    fogDensity: 0.0023,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x365314,
    sunColor: 0xfef3c7,
    sunIntensity: 2.3,
    sunPos: [75, 85, 45],
    scaleRadiusM: 285,
    trackWidth: 13.5,
    turns: 17,
    harmonics: [0.29, 0.19, 0.15, 0.08, 0.05],
    elevationAmp: 4.5,
  },
  {
    id: 'amalfi-coast',
    name: 'Amalfi Cliffside Corniche',
    location: 'Campania, Italy',
    difficulty: 'Technical',
    biome: 'coastal',
    tagline: 'Sunlit Tyrrhenian Turquoise Cove & Cliff Wall Apexes',
    skyColor: 0x0284c7,
    fogColor: 0xbae6fd,
    fogDensity: 0.0022,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x475569,
    sunColor: 0xfffbeb,
    sunIntensity: 2.4,
    sunPos: [80, 100, 40],
    scaleRadiusM: 235,
    trackWidth: 12,
    turns: 21,
    harmonics: [0.21, 0.25, 0.19, 0.12, 0.07],
    elevationAmp: 5.0,
  },
  {
    id: 'route-66-redrock',
    name: 'Route 66 Painted Desert',
    location: 'New Mexico, USA',
    difficulty: 'Beginner',
    biome: 'canyon',
    tagline: 'Classic Americana Open-Road Sweepers Through Red Canyons',
    skyColor: 0xea580c,
    fogColor: 0xfdba74,
    fogDensity: 0.0021,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x9a3412,
    sunColor: 0xffedd5,
    sunIntensity: 2.5,
    sunPos: [85, 65, 50],
    scaleRadiusM: 295,
    trackWidth: 16.5,
    turns: 10,
    harmonics: [0.3, 0.14, 0.1, 0.05, 0.03],
    elevationAmp: 2.0,
  },
  {
    id: 'finland-ouninpohja',
    name: 'Finland Ouninpohja Stage',
    location: 'Jyväskylä, Finland',
    difficulty: 'High-Speed',
    biome: 'alpine',
    tagline: 'Flat-Out Birch & Pine Forest Crests Built for Flying Finns',
    skyColor: 0x60a5fa,
    fogColor: 0xdbeafe,
    fogDensity: 0.0025,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x14532d,
    sunColor: 0xfef9c3,
    sunIntensity: 2.0,
    sunPos: [60, 75, 40],
    scaleRadiusM: 300,
    trackWidth: 12,
    turns: 22,
    harmonics: [0.27, 0.22, 0.18, 0.12, 0.09],
    elevationAmp: 5.5,
  },
  {
    id: 'sweden-varmland-snow',
    name: 'Värmland Arctic Rally',
    location: 'Karlstad, Sweden',
    difficulty: 'Technical',
    biome: 'snow',
    tagline: 'Snowbanks & Frozen Pines with High-Speed Scandinavian Flicks',
    skyColor: 0xcbd5e1,
    fogColor: 0xe2e8f0,
    fogDensity: 0.0031,
    hemiSkyColor: 0xf8fafc,
    hemiGroundColor: 0xcbd5e1,
    sunColor: 0xe0f2fe,
    sunIntensity: 1.9,
    sunPos: [45, 50, -30],
    scaleRadiusM: 265,
    trackWidth: 12.5,
    turns: 20,
    harmonics: [0.23, 0.25, 0.19, 0.13, 0.08],
    elevationAmp: 3.4,
  },
  {
    id: 'corsica-10000-turns',
    name: 'Tour de Corse Cliff Stage',
    location: 'Corsica, France',
    difficulty: 'Technical',
    biome: 'coastal',
    tagline: 'Relentless Tight Granite Cliffside Corners Above Blue Bays',
    skyColor: 0x0ea5e9,
    fogColor: 0xbae6fd,
    fogDensity: 0.0022,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x365314,
    sunColor: 0xfde68a,
    sunIntensity: 2.4,
    sunPos: [75, 95, 40],
    scaleRadiusM: 245,
    trackWidth: 11.5,
    turns: 29,
    harmonics: [0.16, 0.3, 0.24, 0.16, 0.11],
    elevationAmp: 5.6,
  },
  {
    id: 'kenya-safari',
    name: 'Naivasha Safari Savannah',
    location: 'Rift Valley, Kenya',
    difficulty: 'Intermediate',
    biome: 'canyon',
    tagline: 'Golden Acacia Plains & Fast Dust-Kicking Rally Sweepers',
    skyColor: 0x38bdf8,
    fogColor: 0xfef3c7,
    fogDensity: 0.0021,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x854d0e,
    sunColor: 0xfde047,
    sunIntensity: 2.6,
    sunPos: [95, 115, 45],
    scaleRadiusM: 315,
    trackWidth: 15,
    turns: 14,
    harmonics: [0.32, 0.18, 0.14, 0.07, 0.05],
    elevationAmp: 2.2,
  },
  {
    id: 'wales-dyfnant',
    name: 'Wales Dyfnant Misty Pine',
    location: 'Powys, Wales, UK',
    difficulty: 'Technical',
    biome: 'alpine',
    tagline: 'Fast Wet Forestry Stage Beneath Moody Welsh Mist',
    skyColor: 0x475569,
    fogColor: 0x64748b,
    fogDensity: 0.0038,
    hemiSkyColor: 0xcbd5e1,
    hemiGroundColor: 0x14532d,
    sunColor: 0xe2e8f0,
    sunIntensity: 1.6,
    sunPos: [-40, 65, 30],
    scaleRadiusM: 255,
    trackWidth: 12,
    turns: 21,
    harmonics: [0.22, 0.24, 0.19, 0.14, 0.09],
    elevationAmp: 4.5,
  },
  {
    id: 'patagonia-gravel',
    name: 'Patagonia Andean Loop',
    location: 'Bariloche, Argentina',
    difficulty: 'Intermediate',
    biome: 'snow',
    tagline: 'Glacial Lake Horizons & Sweeping Southern Foothill Curves',
    skyColor: 0x60a5fa,
    fogColor: 0xdbeafe,
    fogDensity: 0.0024,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x334155,
    sunColor: 0xfff7ed,
    sunIntensity: 2.2,
    sunPos: [70, 90, 30],
    scaleRadiusM: 290,
    trackWidth: 14,
    turns: 16,
    harmonics: [0.28, 0.2, 0.14, 0.08, 0.06],
    elevationAmp: 5.0,
  },
  {
    id: 'atacama-dunes',
    name: 'Atacama Desert Ridge',
    location: 'Antofagasta, Chile',
    difficulty: 'High-Speed',
    biome: 'canyon',
    tagline: 'Driest High-Desert Mars Landscape & Long Copper Canyon Flats',
    skyColor: 0xd97706,
    fogColor: 0xfdba74,
    fogDensity: 0.002,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x7c2d12,
    sunColor: 0xffedd5,
    sunIntensity: 2.6,
    sunPos: [95, 70, 50],
    scaleRadiusM: 325,
    trackWidth: 16,
    turns: 12,
    harmonics: [0.35, 0.16, 0.11, 0.06, 0.04],
    elevationAmp: 3.1,
  },
  {
    id: 'iceland-ring-lava',
    name: 'Reykjanes Volcanic Tarmac',
    location: 'Grindavík, Iceland',
    difficulty: 'Intermediate',
    biome: 'snow',
    tagline: 'Black Basalt Fields & Crisp Sub-Arctic Horizon Curves',
    skyColor: 0x475569,
    fogColor: 0x94a3b8,
    fogDensity: 0.0029,
    hemiSkyColor: 0xdbeafe,
    hemiGroundColor: 0x1e293b,
    sunColor: 0xe0f2fe,
    sunIntensity: 1.8,
    sunPos: [50, 60, -25],
    scaleRadiusM: 270,
    trackWidth: 13.5,
    turns: 15,
    harmonics: [0.29, 0.17, 0.15, 0.08, 0.05],
    elevationAmp: 3.6,
  },
  {
    id: 'scottish-highlands',
    name: 'Glencoe Highland Loop',
    location: 'Scottish Highlands, UK',
    difficulty: 'Intermediate',
    biome: 'alpine',
    tagline: 'Sweeping Peat Valley Roads Below Dramatic Loch Peaks',
    skyColor: 0x475569,
    fogColor: 0x94a3b8,
    fogDensity: 0.0033,
    hemiSkyColor: 0xcbd5e1,
    hemiGroundColor: 0x14532d,
    sunColor: 0xfef9c3,
    sunIntensity: 1.8,
    sunPos: [-45, 75, 25],
    scaleRadiusM: 280,
    trackWidth: 13,
    turns: 17,
    harmonics: [0.27, 0.21, 0.16, 0.09, 0.06],
    elevationAmp: 4.8,
  },
  {
    id: 'kyoto-arashiyama',
    name: 'Kyoto Bamboo Sanctuary',
    location: 'Kyoto, Japan',
    difficulty: 'Technical',
    biome: 'jungle',
    tagline: 'Emerald Forested Ridge Pass with Crisp Sweeping Bridges',
    skyColor: 0x38bdf8,
    fogColor: 0xd1fae5,
    fogDensity: 0.0026,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x064e3b,
    sunColor: 0xfef9c3,
    sunIntensity: 2.1,
    sunPos: [60, 95, 35],
    scaleRadiusM: 235,
    trackWidth: 12,
    turns: 18,
    harmonics: [0.21, 0.25, 0.18, 0.11, 0.08],
    elevationAmp: 4.2,
  },
  {
    id: 'grand-canyon-rim',
    name: 'Grand Canyon South Rim',
    location: 'Arizona, USA',
    difficulty: 'Beginner',
    biome: 'canyon',
    tagline: 'Sweeping Crimson Rim Curves Above Towering Layered Buttes',
    skyColor: 0xc2410c,
    fogColor: 0xfb923c,
    fogDensity: 0.0022,
    hemiSkyColor: 0xfed7aa,
    hemiGroundColor: 0x7c2d12,
    sunColor: 0xfdba74,
    sunIntensity: 2.5,
    sunPos: [90, 50, 55],
    scaleRadiusM: 300,
    trackWidth: 16,
    turns: 13,
    harmonics: [0.31, 0.16, 0.12, 0.07, 0.04],
    elevationAmp: 3.3,
  },

  {
    id: 'vallelunga-gp',
    name: 'Autodromo di Vallelunga',
    location: 'Campagnano, Italy',
    difficulty: 'Intermediate',
    biome: 'gp',
    tagline: 'Fast Curva Grande Sweeper Into Tight Roman Hairpins',
    skyColor: 0x3b82f6,
    fogColor: 0xbae6fd,
    fogDensity: 0.0022,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x365314,
    sunColor: 0xfff7ed,
    sunIntensity: 2.3,
    sunPos: [75, 105, 40],
    scaleRadiusM: 245,
    trackWidth: 14,
    turns: 15,
    harmonics: [0.28, 0.18, 0.15, 0.08, 0.05],
    elevationAmp: 2.4,
  },
  {
    id: 'misano-adriatic',
    name: 'Misano World Circuit Night',
    location: 'Rimini, Italy',
    difficulty: 'Intermediate',
    biome: 'night-city',
    tagline: 'Floodlit Italian Riviera Raceway & Fast Curvone Right-Hander',
    skyColor: 0x090d1f,
    fogColor: 0x1e1b4b,
    fogDensity: 0.0025,
    hemiSkyColor: 0x38bdf8,
    hemiGroundColor: 0x0f172a,
    sunColor: 0xfef08a,
    sunIntensity: 1.2,
    sunPos: [35, 85, 30],
    scaleRadiusM: 250,
    trackWidth: 14.5,
    turns: 16,
    harmonics: [0.26, 0.21, 0.14, 0.09, 0.06],
    elevationAmp: 0.9,
  },
  {
    id: 'paul-ricard-httt',
    name: 'Circuit Paul Ricard HTTT',
    location: 'Le Castellet, France',
    difficulty: 'High-Speed',
    biome: 'gp',
    tagline: 'Mistral Straight & Signature Blue-Red High-Grip Runoff Zones',
    skyColor: 0x0ea5e9,
    fogColor: 0xbae6fd,
    fogDensity: 0.002,
    hemiSkyColor: 0xfef9c3,
    hemiGroundColor: 0x334155,
    sunColor: 0xffffff,
    sunIntensity: 2.4,
    sunPos: [80, 115, 45],
    scaleRadiusM: 310,
    trackWidth: 16,
    turns: 15,
    harmonics: [0.39, 0.14, 0.16, 0.07, 0.05],
    elevationAmp: 1.6,
  },
  {
    id: 'magny-cours',
    name: 'Magny-Cours Nevers GP',
    location: 'Burgundy, France',
    difficulty: 'Technical',
    biome: 'gp',
    tagline: 'Estoril Sweeper & Razor-Sharp Adelaide Hairpin Overtake Zone',
    skyColor: 0x3b82f6,
    fogColor: 0xbfdbfe,
    fogDensity: 0.0023,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x166534,
    sunColor: 0xfffbeb,
    sunIntensity: 2.2,
    sunPos: [65, 100, 40],
    scaleRadiusM: 255,
    trackWidth: 14,
    turns: 17,
    harmonics: [0.27, 0.22, 0.16, 0.09, 0.06],
    elevationAmp: 2.0,
  },
  {
    id: 'assen-tt',
    name: 'TT Circuit Assen Cathedral',
    location: 'Drenthe, Netherlands',
    difficulty: 'High-Speed',
    biome: 'gp',
    tagline: 'Ultra-Flowing High-Speed S-Bends & Ramshoek Sweeper',
    skyColor: 0x64748b,
    fogColor: 0xcbd5e1,
    fogDensity: 0.0026,
    hemiSkyColor: 0xe2e8f0,
    hemiGroundColor: 0x14532d,
    sunColor: 0xfef9c3,
    sunIntensity: 2.0,
    sunPos: [60, 90, 35],
    scaleRadiusM: 265,
    trackWidth: 14.5,
    turns: 18,
    harmonics: [0.25, 0.23, 0.17, 0.1, 0.06],
    elevationAmp: 0.8,
  },
  {
    id: 'hungaroring',
    name: 'Hungaroring Mogyoród Valley',
    location: 'Budapest, Hungary',
    difficulty: 'Technical',
    biome: 'gp',
    tagline: 'Twisty Dust-Bowl Stadium Amphitheater Circuit',
    skyColor: 0x2563eb,
    fogColor: 0xfef3c7,
    fogDensity: 0.0022,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x365314,
    sunColor: 0xffedd5,
    sunIntensity: 2.4,
    sunPos: [80, 105, 40],
    scaleRadiusM: 240,
    trackWidth: 13.5,
    turns: 14,
    harmonics: [0.21, 0.24, 0.18, 0.11, 0.07],
    elevationAmp: 3.5,
  },
  {
    id: 'jerez-angel-nieto',
    name: 'Circuito de Jerez Andalusia',
    location: 'Andalusia, Spain',
    difficulty: 'Intermediate',
    biome: 'canyon',
    tagline: 'Warm Spanish Stadium Sweeps & Tire-Testing Corners',
    skyColor: 0x0ea5e9,
    fogColor: 0xfde68a,
    fogDensity: 0.002,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x78350f,
    sunColor: 0xffedd5,
    sunIntensity: 2.5,
    sunPos: [90, 105, 45],
    scaleRadiusM: 245,
    trackWidth: 14.5,
    turns: 13,
    harmonics: [0.26, 0.19, 0.14, 0.08, 0.05],
    elevationAmp: 2.1,
  },
  {
    id: 'phillip-island',
    name: 'Phillip Island Ocean Cliff',
    location: 'Victoria, Australia',
    difficulty: 'High-Speed',
    biome: 'coastal',
    tagline: 'Southern Ocean Gale Winds & Flat-Out Doohan Corner',
    skyColor: 0x0284c7,
    fogColor: 0xbae6fd,
    fogDensity: 0.0022,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x166534,
    sunColor: 0xfef9c3,
    sunIntensity: 2.3,
    sunPos: [75, 95, 40],
    scaleRadiusM: 265,
    trackWidth: 14.5,
    turns: 12,
    harmonics: [0.32, 0.16, 0.12, 0.06, 0.04],
    elevationAmp: 3.2,
  },
  {
    id: 'sonoma-sierra',
    name: 'Sonoma Wine Country Raceway',
    location: 'California, USA',
    difficulty: 'Technical',
    biome: 'canyon',
    tagline: 'Golden Hillside Blind Crest Drops & High-Commitment Esses',
    skyColor: 0x38bdf8,
    fogColor: 0xfde68a,
    fogDensity: 0.0021,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x78350f,
    sunColor: 0xffedd5,
    sunIntensity: 2.4,
    sunPos: [85, 85, 45],
    scaleRadiusM: 235,
    trackWidth: 14,
    turns: 12,
    harmonics: [0.24, 0.2, 0.16, 0.09, 0.06],
    elevationAmp: 5.4,
  },
  {
    id: 'virginia-vir',
    name: 'VIR Oak Tree Grand Course',
    location: 'Virginia, USA',
    difficulty: 'High-Speed',
    biome: 'alpine',
    tagline: 'Flowing Climbing Esses Through Lush Southern Woodlands',
    skyColor: 0x2563eb,
    fogColor: 0xbfdbfe,
    fogDensity: 0.0023,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x14532d,
    sunColor: 0xfff7ed,
    sunIntensity: 2.3,
    sunPos: [70, 100, 35],
    scaleRadiusM: 315,
    trackWidth: 14,
    turns: 20,
    harmonics: [0.31, 0.21, 0.16, 0.1, 0.07],
    elevationAmp: 4.5,
  },
  {
    id: 'seoul-incheon-coast',
    name: 'Incheon Yeongjong Circuit',
    location: 'Incheon, South Korea',
    difficulty: 'Intermediate',
    biome: 'coastal',
    tagline: 'Seaside Aero Runway Sweepers Next to Airport Viaducts',
    skyColor: 0x3b82f6,
    fogColor: 0xcbd5e1,
    fogDensity: 0.0024,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x334155,
    sunColor: 0xfffbeb,
    sunIntensity: 2.1,
    sunPos: [65, 90, 40],
    scaleRadiusM: 255,
    trackWidth: 15,
    turns: 14,
    harmonics: [0.3, 0.16, 0.14, 0.07, 0.05],
    elevationAmp: 1.0,
  },
  {
    id: 'shanghai-gp',
    name: 'Shanghai International Snail',
    location: 'Jiading, Shanghai, China',
    difficulty: 'High-Speed',
    biome: 'gp',
    tagline: 'Decreasing-Radius Turn 1 Spiral & 1.17 km Back Straight',
    skyColor: 0x64748b,
    fogColor: 0x94a3b8,
    fogDensity: 0.0026,
    hemiSkyColor: 0xdbeafe,
    hemiGroundColor: 0x1e293b,
    sunColor: 0xfef9c3,
    sunIntensity: 2.0,
    sunPos: [65, 95, 35],
    scaleRadiusM: 300,
    trackWidth: 15.5,
    turns: 16,
    harmonics: [0.35, 0.18, 0.17, 0.08, 0.06],
    elevationAmp: 2.4,
  },
  {
    id: 'lusail-qatar-night',
    name: 'Lusail Floodlit Desert GP',
    location: 'Lusail, Qatar',
    difficulty: 'High-Speed',
    biome: 'night-city',
    tagline: 'Triple-Apex High-G Right-Handers Under Stadium Lights',
    skyColor: 0x050814,
    fogColor: 0x0f172a,
    fogDensity: 0.0024,
    hemiSkyColor: 0xfbbf24,
    hemiGroundColor: 0x1e1b4b,
    sunColor: 0x38bdf8,
    sunIntensity: 1.2,
    sunPos: [30, 85, 35],
    scaleRadiusM: 295,
    trackWidth: 15,
    turns: 16,
    harmonics: [0.31, 0.19, 0.14, 0.07, 0.05],
    elevationAmp: 0.6,
  },
  {
    id: 'okayama-ti',
    name: 'Okayama International GT',
    location: 'Mimasaka, Japan',
    difficulty: 'Technical',
    biome: 'alpine',
    tagline: 'Tight Super GT Mountain Amphitheater & Attwood Hairpin',
    skyColor: 0x38bdf8,
    fogColor: 0xdbeafe,
    fogDensity: 0.0024,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x14532d,
    sunColor: 0xfef9c3,
    sunIntensity: 2.2,
    sunPos: [65, 95, 35],
    scaleRadiusM: 225,
    trackWidth: 13,
    turns: 13,
    harmonics: [0.24, 0.2, 0.15, 0.08, 0.05],
    elevationAmp: 3.1,
  },
  {
    id: 'zolder-belgium',
    name: 'Circuit Zolder Pinewood',
    location: 'Limburg, Belgium',
    difficulty: 'Intermediate',
    biome: 'alpine',
    tagline: 'Heavy Braking Forest Chicanes & Classic Euro DTM History',
    skyColor: 0x475569,
    fogColor: 0x94a3b8,
    fogDensity: 0.0028,
    hemiSkyColor: 0xe2e8f0,
    hemiGroundColor: 0x14532d,
    sunColor: 0xfef9c3,
    sunIntensity: 1.9,
    sunPos: [55, 85, 30],
    scaleRadiusM: 240,
    trackWidth: 13.5,
    turns: 10,
    harmonics: [0.29, 0.16, 0.14, 0.06, 0.04],
    elevationAmp: 1.8,
  },
  {
    id: 'valencia-ricardo',
    name: 'Valencia Ricardo Tormo Bowl',
    location: 'Cheste, Spain',
    difficulty: 'Intermediate',
    biome: 'gp',
    tagline: 'Full-Visibility Spanish Amphitheater Stadium Raceway',
    skyColor: 0x0ea5e9,
    fogColor: 0xfde68a,
    fogDensity: 0.002,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x78350f,
    sunColor: 0xffedd5,
    sunIntensity: 2.5,
    sunPos: [85, 110, 45],
    scaleRadiusM: 235,
    trackWidth: 14.5,
    turns: 14,
    harmonics: [0.26, 0.18, 0.15, 0.08, 0.05],
    elevationAmp: 1.4,
  },
];

function seedFromId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 100000;
}

function getBiomeGroundColor(biome: TrackBiome): number {
  switch (biome) {
    case 'salt':
      return 0xe6e4da;
    case 'highway':
      return 0x1e3a1e;
    case 'gp':
      return 0x1e3a1e;
    case 'night-city':
      return 0x050814;
    case 'alpine':
      return 0x142c1a;
    case 'canyon':
      return 0x7c2d12;
    case 'coastal':
      return 0x0e4f6e;
    case 'snow':
      return 0xdce6f0;
    case 'jungle':
      return 0x0c3820;
  }
}

function buildProceduralStrip(bp: ProceduralTrackBlueprint, isSoftwareGl: boolean): BuiltTrack {
  const root = new THREE.Group();
  root.name = `circuit_${bp.id}`;

  const TRACK_WIDTH = bp.trackWidth;
  const CURB_WIDTH = 1.5;
  const CHUNK_LEN = 120;
  const NUM_CHUNKS = 8;

  const groundGeo = new THREE.PlaneGeometry(2400, 2400);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = getTexturedBiomeGround(bp.biome);
  const groundPlane = new THREE.Mesh(groundGeo, groundMat);
  groundPlane.position.y = -0.02;
  root.add(groundPlane);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const isNight = bp.biome === 'night-city';
  ctx.fillStyle = isNight ? '#0f172a' : '#1f2937';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const g = Math.floor((isNight ? 14 : 24) + Math.random() * 24);
    ctx.fillStyle = `rgb(${g},${g + 2},${g + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.fillStyle = isNight ? '#38bdf8' : '#f8fafc';
  ctx.fillRect(14, 0, 12, 512);
  ctx.fillRect(486, 0, 12, 512);
  ctx.fillStyle = '#fbbf24';
  for (let y = 0; y < 512; y += 128) {
    ctx.fillRect(252, y, 8, 72);
  }
  ctx.fillStyle = 'rgba(248, 250, 252, 0.68)';
  for (let y = 0; y < 512; y += 128) {
    ctx.fillRect(136, y, 6, 56);
    ctx.fillRect(370, y, 6, 56);
  }
  const roadTex = new THREE.CanvasTexture(canvas);
  roadTex.wrapS = THREE.RepeatWrapping;
  roadTex.wrapT = THREE.RepeatWrapping;
  roadTex.repeat.set(1, 5);
  roadTex.colorSpace = THREE.SRGBColorSpace;

  const roadGeo = new THREE.PlaneGeometry(TRACK_WIDTH, CHUNK_LEN);
  roadGeo.rotateX(-Math.PI / 2);
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughnessMap: getWetRoughnessMap(),
    roughness: 0.62,
    metalness: 0.14,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const cCanvas = document.createElement('canvas');
  cCanvas.width = 64;
  cCanvas.height = 64;
  const cCtx = cCanvas.getContext('2d')!;
  cCtx.fillStyle = bp.biome === 'night-city' ? '#0ea5e9' : '#dc2626';
  cCtx.fillRect(0, 0, 64, 32);
  cCtx.fillStyle = '#f8fafc';
  cCtx.fillRect(0, 32, 64, 32);
  const curbTex = new THREE.CanvasTexture(cCanvas);
  curbTex.wrapS = THREE.RepeatWrapping;
  curbTex.wrapT = THREE.RepeatWrapping;
  curbTex.repeat.set(1, 20);
  curbTex.colorSpace = THREE.SRGBColorSpace;

  const curbGeo = new THREE.PlaneGeometry(CURB_WIDTH, CHUNK_LEN);
  curbGeo.rotateX(-Math.PI / 2);
  const curbMat = new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.65 });

  const railGeo = new THREE.BoxGeometry(0.48, 0.88, CHUNK_LEN);
  const railMat = new THREE.MeshStandardMaterial({
    color: isNight ? 0x334155 : 0x94a3b8,
    roughness: 0.45,
    metalness: 0.45,
  });

  const postGeo = new THREE.BoxGeometry(0.24, 1.05, 0.24);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 });
  const markerGeo = new THREE.BoxGeometry(0.42, 3.2, 0.42);
  const markerCapGeo = new THREE.BoxGeometry(0.75, 0.65, 0.75);
  const markerCapMat = new THREE.MeshBasicMaterial({
    color: isNight ? 0x38bdf8 : 0xf97316,
  });

  const treeTrunkGeo = new THREE.CylinderGeometry(0.3, 0.4, 3, 6);
  const treeCrownGeo = new THREE.ConeGeometry(2.6, 8.5, 6);
  const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
  const treeCrownMat = new THREE.MeshStandardMaterial({
    color: bp.biome === 'snow' ? 0xe2e8f0 : 0x064e3b,
    roughness: 0.85,
  });
  const towerGeo = new THREE.BoxGeometry(16, 48, 16);
  const towerMat = new THREE.MeshStandardMaterial({
    color: isNight ? 0x0f172a : bp.biome === 'canyon' ? 0x9a3412 : 0x64748b,
    emissive: isNight ? new THREE.Color(0x0ea5e9) : new THREE.Color(0x000000),
    emissiveIntensity: isNight ? 0.35 : 0,
    roughness: 0.65,
  });

  const gantryPillarGeo = new THREE.BoxGeometry(0.85, 8.6, 0.85);
  const gantryBeamGeo = new THREE.BoxGeometry(TRACK_WIDTH + 6.8, 1.15, 1.15);
  const gantryLedGeo = new THREE.BoxGeometry(TRACK_WIDTH + 4, 0.28, 1.3);
  const gantryMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.5 });
  const gantryLedMat = new THREE.MeshBasicMaterial({ color: isNight ? 0xf43f5e : 0x38bdf8 });

  const chunks: { group: THREE.Group; gantry: THREE.Group; idx: number }[] = [];
  for (let i = 0; i < NUM_CHUNKS; i++) {
    const g = new THREE.Group();
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.position.y = 0.02;
    road.receiveShadow = !isSoftwareGl;
    g.add(road);

    [-1, 1].forEach((side) => {
      const curb = new THREE.Mesh(curbGeo, curbMat);
      curb.position.set(side * (TRACK_WIDTH * 0.5 + CURB_WIDTH * 0.5), 0.03, 0);
      g.add(curb);

      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(side * (TRACK_WIDTH * 0.5 + CURB_WIDTH + 2.8), 0.44, 0);
      g.add(rail);

      for (let zOff = -54; zOff <= 54; zOff += 12) {
        const post = new THREE.Mesh(postGeo, postMat);
        post.position.set(side * (TRACK_WIDTH * 0.5 + CURB_WIDTH + 3.05), 0.5, zOff);
        g.add(post);
      }

      [-45, -15, 15, 45].forEach((zOff) => {
        const mPost = new THREE.Mesh(markerGeo, postMat);
        mPost.position.set(side * (TRACK_WIDTH * 0.5 + CURB_WIDTH + 4.3), 1.6, zOff);
        g.add(mPost);
        const cap = new THREE.Mesh(markerCapGeo, markerCapMat);
        cap.position.set(side * (TRACK_WIDTH * 0.5 + CURB_WIDTH + 4.3), 3.45, zOff);
        g.add(cap);
      });

      if (bp.biome === 'night-city') {
        const b1 = new THREE.Mesh(towerGeo, towerMat);
        b1.position.set(side * (TRACK_WIDTH * 0.5 + 32), 24, -24);
        b1.scale.y = 0.65 + ((i * 7 + (side > 0 ? 3 : 1)) % 5) * 0.25;
        g.add(b1);
      } else if (bp.biome === 'canyon') {
        const mesa = new THREE.Mesh(towerGeo, towerMat);
        mesa.position.set(side * (TRACK_WIDTH * 0.5 + 32), 14, 0);
        mesa.scale.set(1.6, 0.55, 1.8);
        g.add(mesa);
      } else if (bp.biome === 'alpine' || bp.biome === 'highway' || bp.biome === 'snow' || bp.biome === 'gp') {
        [-30, 30].forEach((zOff) => {
          const trunk = new THREE.Mesh(treeTrunkGeo, treeTrunkMat);
          trunk.position.set(side * (TRACK_WIDTH * 0.5 + 14), 1.5, zOff);
          g.add(trunk);
          const crown = new THREE.Mesh(treeCrownGeo, treeCrownMat);
          crown.position.set(side * (TRACK_WIDTH * 0.5 + 14), 6.2, zOff);
          g.add(crown);
        });
      }
    });

    const gantry = new THREE.Group();
    [-1, 1].forEach((side) => {
      const pillar = new THREE.Mesh(gantryPillarGeo, gantryMat);
      pillar.position.set(side * (TRACK_WIDTH * 0.5 + 3.0), 4.3, 0);
      gantry.add(pillar);
    });
    const beam = new THREE.Mesh(gantryBeamGeo, gantryMat);
    beam.position.set(0, 8.2, 0);
    gantry.add(beam);
    const led = new THREE.Mesh(gantryLedGeo, gantryLedMat);
    led.position.set(0, 7.65, 0);
    gantry.add(led);
    g.add(gantry);

    root.add(g);
    chunks.push({ group: g, gantry, idx: Number.NaN });
  }

  const sCanvas = document.createElement('canvas');
  sCanvas.width = 512;
  sCanvas.height = 32;
  const sCtx = sCanvas.getContext('2d')!;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 32; c++) {
      sCtx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#18181b';
      sCtx.fillRect(c * 16, r * 16, 16, 16);
    }
  }
  const startTex = new THREE.CanvasTexture(sCanvas);
  startTex.colorSpace = THREE.SRGBColorSpace;
  const startLineGeo = new THREE.PlaneGeometry(TRACK_WIDTH, 1.3);
  startLineGeo.rotateX(-Math.PI / 2);
  const startLine = new THREE.Mesh(
    startLineGeo,
    new THREE.MeshBasicMaterial({ map: startTex, polygonOffset: true, polygonOffsetFactor: -3 })
  );
  startLine.position.set(0, 0.04, -2.8);
  root.add(startLine);

  const updateInfinite = (_x: number, z: number) => {
    const centerIdx = Math.floor(-z / CHUNK_LEN);
    groundPlane.position.z = Math.floor(z / 200) * 200;
    for (let i = 0; i < NUM_CHUNKS; i++) {
      const targetIdx = centerIdx - 2 + i;
      const chunk = chunks[i];
      if (chunk.idx !== targetIdx) {
        chunk.idx = targetIdx;
        chunk.group.position.z = -targetIdx * CHUNK_LEN - CHUNK_LEN * 0.5;
        chunk.gantry.visible = targetIdx !== 0;
      }
    }
  };
  updateInfinite(0, 0);

  return {
    id: bp.id,
    name: bp.name,
    root,
    checkpoints: [],
    splinePoints: [],
    barrierHalfWidthM: TRACK_WIDTH * 0.5 + CURB_WIDTH + 2.575,
    startPosition: new THREE.Vector3(0, 0, 0),
    startHeading: 0,
    totalLengthM: Infinity,
    isInfinite: true,
    updateInfinite,
    checkSurface: (x: number) => {
      const dist = Math.abs(x);
      if (dist <= TRACK_WIDTH * 0.5) return { friction: 1.08, onTrack: true, onCurbs: false, distFromCenter: dist };
      if (dist <= TRACK_WIDTH * 0.5 + CURB_WIDTH) return { friction: 0.94, onTrack: true, onCurbs: true, distFromCenter: dist };
      return { friction: 0.72, onTrack: false, onCurbs: false, distFromCenter: dist };
    },
  };
}

function buildProceduralCircuit(bp: ProceduralTrackBlueprint, isSoftwareGl: boolean): BuiltTrack {
  const root = new THREE.Group();
  root.name = `circuit_${bp.id}`;

  const seed = seedFromId(bp.id);
  const [h2, h3, h4, h5, h6] = bp.harmonics;
  const wpCount = 24;
  const waypoints: THREE.Vector3[] = [];
  for (let i = 0; i < wpCount; i++) {
    const a = (i / wpCount) * Math.PI * 2;
    const p1 = (seed % 31) * 0.19;
    const p2 = ((seed >> 4) % 29) * 0.23;
    const p3 = ((seed >> 8) % 23) * 0.31;
    const rad =
      bp.scaleRadiusM *
      (1 +
        h2 * Math.cos(2 * a + p1) +
        h3 * Math.sin(3 * a + p2) +
        h4 * Math.cos(4 * a + p3) +
        h5 * Math.sin(5 * a + p1 * 0.7) +
        h6 * Math.cos(6 * a + p2 * 0.5));
    const x = Math.sin(a) * rad * (1 + 0.16 * Math.cos(a * 2 + p1));
    const z = -Math.cos(a) * rad * (1 + 0.18 * Math.sin(a * 2 + p2));
    const y = Math.sin(a * 3 + p3) * bp.elevationAmp * 0.0;
    waypoints.push(new THREE.Vector3(x, y, z));
  }

  const spline = new THREE.CatmullRomCurve3(waypoints, true, 'centripetal');
  const segs = isSoftwareGl ? 220 : 340;
  const splinePoints = spline.getPoints(segs);
  const totalLengthM = spline.getLength();
  const trackWidth = bp.trackWidth;
  const curbWidth = 1.35;

  const tileRepeatsRoad = Math.max(24, Math.round(totalLengthM / 22));
  const tileRepeatsCurb = Math.max(70, Math.round(totalLengthM / 8));

  const trackGeo = new THREE.BufferGeometry();
  const curbGeo = new THREE.BufferGeometry();
  const tv: number[] = [];
  const tn: number[] = [];
  const tu: number[] = [];
  const ti: number[] = [];
  const cv: number[] = [];
  const cn: number[] = [];
  const cu: number[] = [];
  const ci: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = spline.getPointAt(t);
    const tan = spline.getTangentAt(t).normalize();
    const norm = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize();

    const lPt = pt.clone().addScaledVector(norm, -trackWidth * 0.5);
    const rPt = pt.clone().addScaledVector(norm, trackWidth * 0.5);
    const lOut = lPt.clone().addScaledVector(norm, -curbWidth);
    const rOut = rPt.clone().addScaledVector(norm, curbWidth);

    tv.push(lPt.x, 0.02, lPt.z, rPt.x, 0.02, rPt.z);
    tn.push(0, 1, 0, 0, 1, 0);
    tu.push(0, t * tileRepeatsRoad, 1, t * tileRepeatsRoad);

    cv.push(
      lOut.x, 0.04, lOut.z,
      lPt.x, 0.025, lPt.z,
      rPt.x, 0.025, rPt.z,
      rOut.x, 0.04, rOut.z
    );
    cn.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    cu.push(0, t * tileRepeatsCurb, 1, t * tileRepeatsCurb, 0, t * tileRepeatsCurb, 1, t * tileRepeatsCurb);

    if (i < segs) {
      const b = i * 2;
      ti.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      const cb = i * 4;
      ci.push(cb, cb + 1, cb + 4, cb + 1, cb + 5, cb + 4, cb + 2, cb + 3, cb + 6, cb + 3, cb + 7, cb + 6);
    }
  }

  trackGeo.setAttribute('position', new THREE.Float32BufferAttribute(tv, 3));
  trackGeo.setAttribute('normal', new THREE.Float32BufferAttribute(tn, 3));
  trackGeo.setAttribute('uv', new THREE.Float32BufferAttribute(tu, 2));
  trackGeo.setIndex(ti);

  const isNight = bp.biome === 'night-city';
  const rCanvas = document.createElement('canvas');
  rCanvas.width = 256;
  rCanvas.height = 256;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = isNight ? '#0f172a' : '#27272a';
  rCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    const g = Math.floor(20 + Math.random() * 28);
    rCtx.fillStyle = `rgb(${g},${g},${g + (isNight ? 8 : 0)})`;
    rCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  rCtx.fillStyle = isNight ? '#38bdf8' : '#f8fafc';
  rCtx.fillRect(10, 0, 8, 256);
  rCtx.fillRect(238, 0, 8, 256);
  rCtx.fillStyle = isNight ? '#fbbf24' : 'rgba(255,255,255,0.45)';
  for (let y = 0; y < 256; y += 64) {
    rCtx.fillRect(126, y, 4, 34);
  }
  const roadTex = new THREE.CanvasTexture(rCanvas);
  roadTex.wrapS = THREE.RepeatWrapping;
  roadTex.wrapT = THREE.RepeatWrapping;
  roadTex.colorSpace = THREE.SRGBColorSpace;

  const trackMesh = new THREE.Mesh(
    trackGeo,
    new THREE.MeshStandardMaterial({
      map: roadTex,
      roughnessMap: getWetRoughnessMap(),
      roughness: 0.64,
      metalness: 0.15,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  trackMesh.receiveShadow = !isSoftwareGl;
  root.add(trackMesh);

  curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(cv, 3));
  curbGeo.setAttribute('normal', new THREE.Float32BufferAttribute(cn, 3));
  curbGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cu, 2));
  curbGeo.setIndex(ci);
  const cCanvas = document.createElement('canvas');
  cCanvas.width = 64;
  cCanvas.height = 64;
  const cCtx = cCanvas.getContext('2d')!;
  cCtx.fillStyle = isNight ? '#0284c7' : '#dc2626';
  cCtx.fillRect(0, 0, 64, 32);
  cCtx.fillStyle = '#f8fafc';
  cCtx.fillRect(0, 32, 64, 32);
  const cTex = new THREE.CanvasTexture(cCanvas);
  cTex.wrapS = THREE.RepeatWrapping;
  cTex.wrapT = THREE.RepeatWrapping;
  cTex.colorSpace = THREE.SRGBColorSpace;
  root.add(new THREE.Mesh(curbGeo, new THREE.MeshStandardMaterial({ map: cTex, roughness: 0.65 })));

  const terrainGeo = new THREE.PlaneGeometry(1800, 1800);
  terrainGeo.rotateX(-Math.PI / 2);
  const terrain = new THREE.Mesh(terrainGeo, getTexturedBiomeGround(bp.biome));
  terrain.position.y = -0.02;
  root.add(terrain);

  const barrierHalfWidth = trackWidth * 0.5 + curbWidth + 4.2;
  const postCount = 120;
  const postGeo = new THREE.BoxGeometry(0.45, 1.1, 3.2);
  const postMat = new THREE.MeshStandardMaterial({ color: isNight ? 0x334155 : 0x94a3b8, roughness: 0.5, metalness: 0.4 });
  const postInst = new THREE.InstancedMesh(postGeo, postMat, postCount * 2);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < postCount; i++) {
    const t = i / postCount;
    const pt = spline.getPointAt(t);
    const tan = spline.getTangentAt(t).normalize();
    const norm = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize();
    const rotY = Math.atan2(tan.x, tan.z);

    [-1, 1].forEach((side, si) => {
      const pos = pt.clone().addScaledVector(norm, side * barrierHalfWidth);
      dummy.position.set(pos.x, 0.55, pos.z);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      postInst.setMatrixAt(i * 2 + si, dummy.matrix);
    });
  }
  postInst.instanceMatrix.needsUpdate = true;
  postInst.computeBoundingSphere();
  root.add(postInst);

  addStreetLightsSpline(root, spline, trackWidth, isSoftwareGl ? 20 : 40, isNight ? 0x38bdf8 : 0xfef08a);

  const signedArea = computeLoopSignedArea(splinePoints);
  const bounds = getLoopBounds(splinePoints);
  const minClearance = barrierHalfWidth + 12;

  const propCount = isSoftwareGl ? 60 : 128;
  if (bp.biome === 'night-city') {
    const skylineList: { x: number; z: number; w: number; h: number; d: number; yaw: number }[] = [];
    for (let i = 0; i < propCount; i++) {
      const t = ((i + 0.37) / propCount) % 1;
      const pt = spline.getPointAt(t);
      const tan = spline.getTangentAt(t).normalize();
      const outNorm = getOutwardNormal(tan, signedArea);
      const w = 18 + (i % 3) * 6;
      const d = 18 + ((i + 1) % 3) * 6;
      const yaw = Math.atan2(tan.x, tan.z);
      const desiredDist = barrierHalfWidth + 32 + ((seed + i * 19) % 42);
      const safe = findSafeOuterBuildingPosition(
        pt,
        outNorm,
        splinePoints,
        w,
        d,
        yaw,
        desiredDist,
        minClearance + 4,
        240,
        1.12
      );
      if (safe) {
        skylineList.push({
          x: safe.x,
          z: safe.z,
          w,
          h: 38 + ((i * 11) % 7) * 16,
          d,
          yaw,
        });
      }
    }
    addCitySkylineBatch(root, skylineList, 'vice-sunset');
  } else if (bp.biome === 'coastal' || bp.biome === 'jungle') {
    const palms: { x: number; z: number; scale: number; yaw: number }[] = [];
    for (let i = 0; i < propCount; i++) {
      const t = ((i + 0.37) / propCount) % 1;
      const pt = spline.getPointAt(t);
      const tan = spline.getTangentAt(t).normalize();
      const outNorm = getOutwardNormal(tan, signedArea);
      const desiredDist = barrierHalfWidth + 14 + ((seed + i * 19) % 36);
      const safe = findSafeOuterPosition(pt, outNorm, splinePoints, desiredDist, minClearance, 160);
      if (safe) {
        palms.push({ x: safe.x, z: safe.z, scale: 0.92 + (i % 4) * 0.16, yaw: i * 0.7 });
      }
    }
    addPalmTreeInstancedBatch(root, palms);
  } else if (bp.biome === 'canyon') {
    const rockList: { x: number; z: number; hScale: number; rot: number }[] = [];
    for (let i = 0; i < Math.floor(propCount * 0.55); i++) {
      const t = ((i + 0.37) / Math.floor(propCount * 0.55)) % 1;
      const pt = spline.getPointAt(t);
      const tan = spline.getTangentAt(t).normalize();
      const outNorm = getOutwardNormal(tan, signedArea);
      const offsetDist = barrierHalfWidth + 28 + ((seed + i * 19) % 52);
      const safe = findSafeOuterPosition(pt, outNorm, splinePoints, offsetDist, minClearance + 14, 180);
      if (safe) {
        rockList.push({ x: safe.x, z: safe.z, hScale: 0.75 + ((i * 7) % 6) * 0.22, rot: ((seed + i) % 10) * 0.6 });
      }
    }
    if (rockList.length > 0) {
      const propGeo = new THREE.CylinderGeometry(10, 18, 28, 6);
      const propMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.9 });
      const propInst = new THREE.InstancedMesh(propGeo, propMat, rockList.length);
      for (let i = 0; i < rockList.length; i++) {
        const r = rockList[i];
        dummy.position.set(r.x, 14 * r.hScale, r.z);
        dummy.rotation.set(0, r.rot, 0);
        dummy.scale.set(1, r.hScale, 1);
        dummy.updateMatrix();
        propInst.setMatrixAt(i, dummy.matrix);
      }
      propInst.instanceMatrix.needsUpdate = true;
      propInst.computeBoundingSphere();
      root.add(propInst);
    }
  } else {
    const forestList: { x: number; z: number; scale: number; yaw: number; variant?: 'pine' | 'broadleaf' }[] = [];
    for (let i = 0; i < propCount; i++) {
      const t = ((i + 0.37) / propCount) % 1;
      const pt = spline.getPointAt(t);
      const tan = spline.getTangentAt(t).normalize();
      const outNorm = getOutwardNormal(tan, signedArea);
      const offsetDist = barrierHalfWidth + 16 + ((seed + i * 19) % 44);
      const safe = findSafeOuterPosition(pt, outNorm, splinePoints, offsetDist, minClearance, 160);
      if (safe) {
        forestList.push({
          x: safe.x,
          z: safe.z,
          scale: 0.85 + ((i * 7) % 6) * 0.16,
          yaw: ((seed + i) % 14) * 0.48,
          variant: bp.biome === 'gp' && i % 3 !== 0 ? 'broadleaf' : 'pine',
        });
      }
    }
    const safeForest = forestList.filter((f) => isOutsideTrackSafe(f.x, f.z, splinePoints, minClearance));
    addRealisticForestBatch(root, safeForest, bp.biome);
  }
  addHorizonMountainRing(root, bounds.cx, bounds.cz, bounds.maxRadius + 240, bp.biome);

  const startT = 0.025;
  const startPt = spline.getPointAt(startT);
  const startTan = spline.getTangentAt(startT).normalize();
  const startHeading = Math.atan2(-startTan.x, -startTan.z);

  const gantryGroup = new THREE.Group();
  gantryGroup.position.copy(startPt);
  gantryGroup.rotation.y = startHeading;

  const pMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.5 });
  const pillarGeo = new THREE.BoxGeometry(0.9, 7.2, 0.9);
  [-1, 1].forEach((side) => {
    const pil = new THREE.Mesh(pillarGeo, pMat);
    pil.position.set(side * (trackWidth * 0.5 + 2.2), 3.6, 0);
    gantryGroup.add(pil);
  });
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(trackWidth + 5.5, 1.3, 1.2), pMat);
  archBeam.position.set(0, 6.8, 0);
  gantryGroup.add(archBeam);
  const gantryLights = new THREE.Mesh(
    new THREE.BoxGeometry(trackWidth + 2, 0.35, 1.35),
    new THREE.MeshBasicMaterial({ color: isNight ? 0x38bdf8 : 0xef4444 })
  );
  gantryLights.position.set(0, 6.1, 0);
  gantryGroup.add(gantryLights);

  const gantryBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(trackWidth + 2, 2.1),
    new THREE.MeshBasicMaterial({ map: getNeonBillboardTexture(bp.name.toUpperCase(), isNight ? '#22d3ee' : '#ef4444') })
  );
  gantryBanner.position.set(0, 6.8, -0.7);
  gantryGroup.add(gantryBanner);

  const startOut = getOutwardNormal(startTan, signedArea);
  const standYaw = Math.atan2(-startOut.z, startOut.x);
  const standSafe = findSafeOuterBuildingPosition(
    startPt,
    startOut,
    splinePoints,
    18.5,
    84,
    standYaw,
    barrierHalfWidth + 22,
    minClearance + 4,
    240,
    1.05
  );
  if (standSafe) {
    addOuterGrandstand(
      root,
      standSafe,
      standYaw,
      80,
      bp.name.toUpperCase(),
      isNight ? '#22d3ee' : '#ef4444'
    );
  }

  const finishMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(trackWidth, 2.2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -3 })
  );
  finishMesh.position.set(0, 0.05, 0);
  gantryGroup.add(finishMesh);
  root.add(gantryGroup);

  const towerBaseT = (startT + 0.04) % 1;
  const towerBasePt = spline.getPointAt(towerBaseT);
  const towerTan = spline.getTangentAt(towerBaseT).normalize();
  const towerOut = getOutwardNormal(towerTan, signedArea);
  const towerYaw = Math.atan2(-towerOut.z, towerOut.x);
  const towerSafe = findSafeOuterBuildingPosition(
    towerBasePt,
    towerOut,
    splinePoints,
    8.5,
    10.5,
    towerYaw,
    barrierHalfWidth + 20,
    minClearance + 2,
    240,
    1.05
  );
  if (towerSafe) {
    const raceTower = new THREE.Mesh(
      new THREE.BoxGeometry(8, 22, 10),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.4 })
    );
    raceTower.position.set(towerSafe.x, 11, towerSafe.z);
    raceTower.rotation.y = towerYaw;
    root.add(raceTower);
    const towerDeck = new THREE.Mesh(
      new THREE.BoxGeometry(8.4, 3.4, 10.4),
      new THREE.MeshStandardMaterial({ color: isNight ? 0x38bdf8 : 0x60a5fa, emissive: isNight ? 0x0284c7 : 0x1d4ed8, emissiveIntensity: 0.4, roughness: 0.2, metalness: 0.8 })
    );
    towerDeck.position.set(towerSafe.x, 18.2, towerSafe.z);
    towerDeck.rotation.y = towerYaw;
    root.add(towerDeck);
  }

  const checkpoints: TrackCheckpoint[] = [];
  const checkCount = 18;
  for (let i = 0; i < checkCount; i++) {
    const t = i / checkCount;
    const pos = spline.getPointAt(t);
    const tangent = spline.getTangentAt(t).normalize();
    const sector: 1 | 2 | 3 = i < checkCount / 3 ? 1 : i < (checkCount * 2) / 3 ? 2 : 3;
    checkpoints.push({
      index: i,
      position: pos,
      tangent,
      width: trackWidth + 4,
      isFinishLine: i === 0,
      sector,
    });
  }

  return {
    id: bp.id,
    name: bp.name,
    root,
    checkpoints,
    splinePoints,
    startPosition: new THREE.Vector3(startPt.x, 0, startPt.z),
    startHeading,
    totalLengthM,
    barrierHalfWidthM: barrierHalfWidth - 0.35,
    checkSurface: (x: number, z: number) => {
      let minSq = Infinity;
      for (let i = 0; i < splinePoints.length; i++) {
        const p = splinePoints[i];
        const dx = x - p.x;
        const dz = z - p.z;
        const sq = dx * dx + dz * dz;
        if (sq < minSq) minSq = sq;
      }
      const dist = Math.sqrt(minSq);
      if (dist <= trackWidth * 0.5) return { friction: 1.0, onTrack: true, onCurbs: false, distFromCenter: dist };
      if (dist <= trackWidth * 0.5 + curbWidth) return { friction: 0.94, onTrack: true, onCurbs: true, distFromCenter: dist };
      if (dist <= trackWidth * 0.5 + 7.5) return { friction: 0.58, onTrack: false, onCurbs: false, distFromCenter: dist };
      return { friction: 0.42, onTrack: false, onCurbs: false, distFromCenter: dist };
    },
  };
}

export function build95ExtraTracks(): TrackSpec[] {
  return BLUEPRINTS_95.slice(0, 95).map((bp) => {
    const approxLenM = bp.isInfinite ? 0 : Math.round(bp.scaleRadiusM * 6.45);
    return {
      id: bp.id,
      name: bp.name,
      location: bp.location,
      difficulty: bp.difficulty,
      lengthM: approxLenM,
      turns: bp.turns,
      tagline: bp.tagline,
      isInfinite: bp.isInfinite,
      skyColor: bp.skyColor,
      fogColor: bp.fogColor,
      fogDensity: bp.fogDensity,
      hemiSkyColor: bp.hemiSkyColor,
      hemiGroundColor: bp.hemiGroundColor,
      sunColor: bp.sunColor,
      sunIntensity: bp.sunIntensity,
      sunPos: bp.sunPos,
      builder: (isSoftwareGl: boolean) =>
        bp.isInfinite ? buildProceduralStrip(bp, isSoftwareGl) : buildProceduralCircuit(bp, isSoftwareGl),
    };
  });
}

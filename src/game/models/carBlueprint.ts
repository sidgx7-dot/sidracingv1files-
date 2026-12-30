import type { CarSpec } from '../physics/carSpecs';

export type CarArchetype =
  | 'hypercar-longtail'
  | 'hypercar-mid'
  | 'wedge-supercar'
  | 'supercar-curvy'
  | 'porsche-911'
  | 'gt-front-engine'
  | 'muscle-fastback'
  | 'sedan-boxy'
  | 'hatchback'
  | 'wagon'
  | 'suv'
  | 'pickup'
  | 'cybertruck'
  | 'open-roadster'
  | 'open-wheel-track'
  | 'classic-gt';

export type HoodFeature = 'none' | 'blower' | 'bulge' | 'vent' | 'duct' | 'subaru-scoop' | 'naca' | 'twin-nostril';
export type RoofFeature = 'clean' | 'snorkel' | 'scoop' | 'rally-pod' | 'center-spine' | 'buttress' | 'roll-hoop' | 'twin-hump' | 'rails';
export type SideFeature = 'clean' | 'bugatti-c' | 'testarossa-strakes' | 'r8-blade' | 'mclaren-tunnel' | 'gills' | 'widebody' | 'intake-blade' | 'side-exhaust';
export type RearDeckFeature = 'clean' | 'slatted-louver' | 'glass-engine' | 'gt-buttress' | 'turbine-fan' | 'open-bed' | 'hatch-glass';

export type GrilleStyle =
  | 'bugatti-horseshoe'
  | 'bmw-kidney-classic'
  | 'bmw-kidney-tall'
  | 'audi-singleframe'
  | 'lexus-spindle'
  | 'alfa-scudetto'
  | 'mercedes-panamericana'
  | 'aston-wings'
  | 'porsche-smile'
  | 'lamborghini-hex'
  | 'ferrari-mouth'
  | 'jdm-intercooler'
  | 'muscle-wide'
  | 'ev-smooth'
  | 'classic-chrome'
  | 'rally-pod'
  | 'none';

export type HeadlightStyle =
  | 'porsche-oval'
  | 'classic-round'
  | 'classic-quad'
  | 'popup'
  | 'lamborghini-y'
  | 'bugatti-quad'
  | 'mclaren-boomerang'
  | 'ferrari-blade'
  | 'koenigsegg-drop'
  | 'bmw-angel'
  | 'audi-matrix'
  | 'ev-lightbar'
  | 'muscle-slit'
  | 'modern-slit';

export type TaillightStyle =
  | 'quad-round'
  | 'triple-bar'
  | 'full-lightbar'
  | 'lamborghini-y'
  | 'mclaren-ribbon'
  | 'dodge-racetrack'
  | 'supra-bubbles'
  | 'classic-twin'
  | 'corvette-quad'
  | 'dual-strip';

export type ExhaustLayout =
  | 'none'
  | 'pagani-quad-center'
  | 'twin-center'
  | 'triple-center'
  | 'triple-triangle'
  | 'quad-wide'
  | 'quad-stacked'
  | 'twin-wide'
  | 'single-cannon'
  | 'side-pipes';

export type WheelStyle =
  | 'five-spoke'
  | 'twin-five'
  | 'y-spoke'
  | 'wire-classic'
  | 'turbofan'
  | 'mesh-bbs'
  | 'six-rally'
  | 'seven-blade';

export type CreaseStyle = 'smooth' | 'sculpted' | 'sharp' | 'faceted';

export interface BodyStation {
  u: number;
  yBot: number;
  yBelt: number;
  yCrown: number;
  wBot: number;
  wBelt: number;
  wCrown: number;
}

export interface CanopyProfile {
  startU: number;
  endU: number;
  baseYOffset: number;
  height: number;
  widthBot: number;
  widthTop: number;
  windshieldSlope: number;
  rearSlope: number;
  roofCenterU: number;
  flatRoofLen: number;
  isFastback: boolean;
  isWedge: boolean;
}

export interface CarBlueprint {
  archetype: CarArchetype;
  lengthScale: number;
  widthScale: number;
  rideHeightMul: number;
  crease: CreaseStyle;
  bodyStations: BodyStation[];
  canopy: CanopyProfile;
  hoodFeature: HoodFeature;
  roofFeature: RoofFeature;
  sideFeature: SideFeature;
  rearDeck: RearDeckFeature;
  grille: GrilleStyle;
  headlight: HeadlightStyle;
  taillight: TaillightStyle;
  exhaust: ExhaustLayout;
  wheelStyle: WheelStyle;
  centerSeat: boolean;
  isRhd: boolean;
  hasRacingStripes: boolean;
  hasFenderLouvers: boolean;
  hasMudflaps: boolean;
  hasCanards: boolean;
  hasTallWing: boolean;
  hasOpenTop: boolean;
  hasChromeBumpers: boolean;
  hasRearDiffuser: boolean;
  hasFrontSplitter: boolean;
  hasBugattiSpine: boolean;
  hasSuperbirdNose: boolean;
  hasTwinFin: boolean;
  hasCenterLock: boolean;
  hasHighExhaust: boolean;
  hasFrontClamshellVent: boolean;
  roofMaterial: 'body' | 'carbon' | 'glass' | 'stainless';
  paintFinishOverride?: 'stainless';
  seed: number;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function detectArchetype(spec: CarSpec, b: string, n: string): CarArchetype {
  if (n.includes('cybertruck')) return 'cybertruck';
  if (
    b.includes('caterham') ||
    b.includes('ariel') ||
    b.includes('bac') ||
    b.includes('ktm') ||
    b.includes('donkervoort') ||
    b.includes('radical')
  ) {
    return 'open-wheel-track';
  }
  if (
    n.includes('r1t') ||
    n.includes('syclone') ||
    n.includes('maloo') ||
    n.includes('ranger raptor') ||
    n.includes('silverado') ||
    n.includes('hummer ev') ||
    n.includes('1500 trx') ||
    n.includes('brat gl') ||
    n.includes('f-150') ||
    n.includes('ram srt-10')
  ) {
    return 'pickup';
  }
  if (
    /\burus\b/.test(n) ||
    n.includes('purosangue') ||
    n.includes('macan') ||
    n.includes('x5 m') ||
    n.includes('stelvio') ||
    n.includes('dbx707') ||
    n.includes('cullinan') ||
    n.includes('defender') ||
    n.includes('land cruiser') ||
    n.includes('pajero') ||
    n.includes('jimny') ||
    n.includes('vehicross') ||
    n.includes('bronco') ||
    n.includes('blazer') ||
    n.includes('lm002') ||
    n.includes('h1 alpha') ||
    n.includes('eletre') ||
    n.includes('i-pace') ||
    n.includes('model x') ||
    n.includes('model y') ||
    n.includes('r1s') ||
    n.includes('trackhawk') ||
    n.includes('wrangler') ||
    n.includes('escalade') ||
    n.includes('range rover') ||
    n.includes('formentor') ||
    n.includes('gv60') ||
    n.includes('typhoon') ||
    n.includes('cayenne') ||
    n.includes('durango') ||
    n.includes('rs q8') ||
    n.includes('xm label') ||
    n.includes('g63')
  ) {
    return 'suv';
  }
  if (
    n.includes('avant') ||
    n.includes('wagon') ||
    n.includes('v60') ||
    n.includes('850 t-5r') ||
    n.includes('v70') ||
    n.includes('stagea') ||
    (b.includes('bmw') && n.includes('touring'))
  ) {
    return 'wagon';
  }
  if (
    n.includes('golf') ||
    n.includes('gr yaris') ||
    n.includes('gr corolla') ||
    n.includes('civic') ||
    n.includes('megane') ||
    n.includes('clio') ||
    n.includes('205 ') ||
    n.includes('308 gti') ||
    n.includes('veloster') ||
    n.includes('i30 n') ||
    n.includes('695') ||
    n.includes('swift') ||
    n.includes('delta s4') ||
    n.includes('scirocco') ||
    n.includes('corrado') ||
    n.includes('alto works') ||
    n.includes('charade') ||
    n.includes('city turbo') ||
    n.includes('metro 6r4') ||
    n.includes('omni glhs') ||
    b.includes('mini') ||
    n.includes('ioniq 5') ||
    n.includes('ev6') ||
    n.includes('leon cupra') ||
    n.includes('rsx') ||
    n.includes('focus rs') ||
    n.includes('fiesta')
  ) {
    return 'hatchback';
  }
  if (
    n.includes('cobra 427') ||
    n.includes('miata') ||
    n.includes('mx-5') ||
    n.includes('s2000') ||
    n.includes('124 spider') ||
    n.includes('speedster') ||
    n.includes('solstice') ||
    n.includes('roadster (2010)') ||
    n.includes('cappuccino') ||
    n.includes('550 spyder') ||
    n.includes('s800') ||
    n.includes('copen') ||
    n.includes('sport spider') ||
    n.includes('280sl') ||
    n.includes('3000 mk iii') ||
    n.includes('tr6') ||
    n.includes('prowler') ||
    (b.includes('bmw') && n === '507')
  ) {
    return 'open-roadster';
  }
  if ((b.includes('porsche') && (n.includes('911') || n.includes('959') || n.includes('930') || n.includes('993') || n.includes('996') || n.includes('997') || n.includes('991') || n.includes('992'))) || b.includes('ruf')) {
    return 'porsche-911';
  }
  if (
    n.includes('speedtail') ||
    n.includes('absolut') ||
    n.includes('chiron super sport') ||
    n.includes('chiron ss') ||
    n.includes('valkyrie') ||
    n.includes('tuatara') ||
    n.includes('venom f5') ||
    n.includes('longtail') ||
    n.includes('codalunga') ||
    n.includes('divo') ||
    n.includes('bolide')
  ) {
    return 'hypercar-longtail';
  }
  if (
    n.includes('countach lp5000') ||
    n.includes('countach') ||
    n.includes('diablo') ||
    n.includes('murcielago') ||
    n.includes('aventador') ||
    n.includes('revuelto') ||
    n.includes('sian') ||
    n.includes('reventon') ||
    n.includes('veneno') ||
    n.includes('testarossa') ||
    n.includes('f40') ||
    n.includes('dmc-12') ||
    b.includes('delorean') ||
    n.includes('stratos') ||
    n.includes('037') ||
    b.includes('vector') ||
    n.includes('pantera') ||
    n.includes('esprit') ||
    n.includes('eb110')
  ) {
    return 'wedge-supercar';
  }
  if (
    b.includes('bugatti') ||
    b.includes('koenigsegg') ||
    b.includes('pagani') ||
    b.includes('rimac') ||
    b.includes('pininfarina') ||
    b.includes('gordon murray') ||
    b.includes('czinger') ||
    b.includes('zenvo') ||
    b.includes('apollo') ||
    b.includes('gumpert') ||
    b.includes('w motors') ||
    b.includes('brabham') ||
    b.includes('hennessey') ||
    b.includes('ssc') ||
    n.includes('laferrari') ||
    n.includes('enzo') ||
    n.includes('f50') ||
    n.includes('p1') ||
    n.includes('senna') ||
    (b.includes('mclaren') && (n === 'f1' || n.startsWith('f1 ') || n.includes(' f1'))) ||
    n.includes('918') ||
    n.includes('carrera gt') ||
    n.includes('mc12') ||
    n.includes('mc20') ||
    n.includes('xj220') ||
    n.includes('xjr-15') ||
    n.includes('amg one') ||
    (b.includes('mercedes-amg') && n === 'one') ||
    n.includes('clk gtr') ||
    n.includes('valhalla') ||
    n.includes('evija') ||
    n.includes('cerbera speed 12') ||
    n.includes('mt900s') ||
    n.includes('s7 ') ||
    n.includes('esperante gtr-1')
  ) {
    return 'hypercar-mid';
  }
  if (
    (b.includes('ferrari') && !n.includes('812') && !n.includes('f12') && !n.includes('599') && !n.includes('12cilindri') && !n.includes('roma') && !n.includes('250 ') && !n.includes('daytona')) ||
    b.includes('lamborghini') ||
    b.includes('mclaren') ||
    b.includes('audi') && n.includes('r8') ||
    b.includes('honda') && n.includes('nsx') ||
    b.includes('ford') && (n.includes('gt (') || n === 'gt' || n.includes('gt40') || n.includes('gt mk')) ||
    b.includes('chevrolet') && n.includes('c8') ||
    b.includes('lotus') && !n.includes('carlton') ||
    b.includes('noble') ||
    b.includes('alfa romeo') && (n.includes('4c') || n.includes('33 stradale')) ||
    b.includes('spyker') ||
    b.includes('dallara') ||
    b.includes('venturi') ||
    b.includes('ginetta') ||
    b.includes('ultima') ||
    n.includes('gt-r50') ||
    n.includes('fiero')
  ) {
    return 'supercar-curvy';
  }
  if (
    n.includes('mustang') ||
    n.includes('camaro') ||
    n.includes('challenger') ||
    n.includes('cuda') ||
    n.includes('road runner') ||
    n.includes('superbird') ||
    n.includes('firebird') ||
    n.includes('gto') ||
    n.includes('chevelle') ||
    n.includes('442') ||
    n.includes('monaro')
  ) {
    return 'muscle-fastback';
  }
  if (
    n.includes('skyline') ||
    n.includes('impreza') ||
    n.includes('wrx') ||
    n.includes('lancer') ||
    n.includes('delta hf') ||
    n.includes('190e') ||
    n.includes('500e') ||
    n.includes('e30') ||
    n.includes('e36') ||
    n.includes('e46') ||
    n.includes('e92') ||
    n.includes('g80') ||
    n.includes('charger') ||
    n.includes('300c') ||
    n.includes('gnx') ||
    n.includes('grand national') ||
    n.includes('giulia') ||
    n.includes('ct5-v') ||
    n.includes('ct4-v') ||
    n.includes('is 500') ||
    n.includes('is f') ||
    n.includes('q50') ||
    n.includes('q60') ||
    n.includes('stinger') ||
    n.includes('g70') ||
    n.includes('octavia') ||
    n.includes('model s') ||
    n.includes('model 3') ||
    n.includes('lucid') ||
    n.includes('taycan') ||
    n.includes('e-tron gt') ||
    n.includes('gt 63') ||
    n.includes('phaeton') ||
    n.includes('flying spur') ||
    n.includes('carlton') ||
    n.includes('sz (') ||
    n.includes('impulse') ||
    n.includes('9-3') ||
    n.includes('900 turbo') ||
    n.includes('elantra') ||
    n.includes('rx-8') ||
    n.includes('gt-f') ||
    n.includes('hsv gtsr') ||
    n.includes('g8 gxp') ||
    n.includes('silvia') ||
    n.includes('180sx') ||
    n.includes('240sx') ||
    n.includes('rx-7 turbo ii') ||
    n.includes('fc3s') ||
    n.includes('fb') ||
    n.includes('polestar 2') ||
    n.includes('integra') ||
    n.includes('tlx')
  ) {
    return 'sedan-boxy';
  }
  if (spec.year < 1978) return 'classic-gt';
  if (
    n.includes('812') ||
    n.includes('f12') ||
    n.includes('599') ||
    n.includes('12cilindri') ||
    n.includes('roma') ||
    n.includes('amg gt') ||
    n.includes('sls') ||
    n.includes('viper') ||
    n.includes('corvette') ||
    b.includes('aston') ||
    b.includes('lexus') ||
    n.includes('supra') ||
    n.includes('rx-7') ||
    n.includes('350z') ||
    n.includes('370z') ||
    n.includes('z ') ||
    n.includes('fairlady') ||
    n.includes('f-type') ||
    n.includes('xkr') ||
    n.includes('granturismo') ||
    b.includes('bentley') ||
    b.includes('rolls-royce') ||
    b.includes('tvr') ||
    b.includes('alpine') ||
    n.includes('300sl') ||
    n.includes('daytona') ||
    b.includes('bizzarrini') ||
    b.includes('iso') ||
    b.includes('jensen') ||
    b.includes('morgan') ||
    b.includes('wiesmann') ||
    n.includes('m4') ||
    n.includes('m8') ||
    n.includes('s65') ||
    n.includes('8c') ||
    n.includes('gt86') ||
    n.includes('gr86') ||
    n.includes('brz') ||
    n.includes('polestar 1') ||
    n.includes('xlr') ||
    n.includes('crossfire') ||
    n.includes('coupe 20v') ||
    n.includes('944') ||
    n.includes('928') ||
    n.includes('gt-r (r35)') ||
    n.includes('gt-r nismo')
  ) {
    return 'gt-front-engine';
  }
  if (spec.bodyStyle === 'rally') return 'sedan-boxy';
  if (spec.bodyStyle === 'muscle') return 'muscle-fastback';
  if (spec.bodyStyle === 'hypercar' || spec.bodyStyle === 'prototype') return 'hypercar-mid';
  if (spec.bodyStyle === 'classic') return 'classic-gt';
  if (spec.bodyStyle === 'ev') return 'supercar-curvy';
  if (spec.bodyStyle === 'jdm') return 'gt-front-engine';
  return 'supercar-curvy';
}

function buildStationsForArchetype(
  arch: CarArchetype,
  aeroSlip: number,
  downforceLevel: number,
  yearMod: number
): BodyStation[] {
  const s = aeroSlip;
  const d = downforceLevel;
  const y = yearMod;

  switch (arch) {
    case 'cybertruck':
      return [
        { u: -0.50, yBot: 0.12, yBelt: 0.44, yCrown: 0.45, wBot: 0.46, wBelt: 0.48, wCrown: 0.46 },
        { u: -0.36, yBot: 0.08, yBelt: 0.56, yCrown: 0.57, wBot: 0.50, wBelt: 0.52, wCrown: 0.49 },
        { u: -0.18, yBot: 0.06, yBelt: 0.72, yCrown: 0.74, wBot: 0.50, wBelt: 0.52, wCrown: 0.46 },
        { u: -0.02, yBot: 0.06, yBelt: 0.89, yCrown: 0.91, wBot: 0.50, wBelt: 0.52, wCrown: 0.43 },
        { u: 0.22, yBot: 0.06, yBelt: 0.79, yCrown: 0.80, wBot: 0.50, wBelt: 0.52, wCrown: 0.45 },
        { u: 0.48, yBot: 0.12, yBelt: 0.66, yCrown: 0.67, wBot: 0.49, wBelt: 0.51, wCrown: 0.47 },
        { u: 0.50, yBot: 0.14, yBelt: 0.63, yCrown: 0.64, wBot: 0.48, wBelt: 0.50, wCrown: 0.46 },
      ];
    case 'hypercar-longtail':
      return [
        { u: -0.50, yBot: 0.04, yBelt: 0.15, yCrown: 0.16, wBot: 0.36, wBelt: 0.38, wCrown: 0.28 },
        { u: -0.42, yBot: 0.03, yBelt: 0.27, yCrown: 0.24, wBot: 0.45, wBelt: 0.49, wCrown: 0.38 },
        { u: -0.30, yBot: 0.02, yBelt: 0.38, yCrown: 0.30, wBot: 0.48, wBelt: 0.53, wCrown: 0.42 },
        { u: -0.14, yBot: 0.02, yBelt: 0.36, yCrown: 0.34, wBot: 0.45, wBelt: 0.48, wCrown: 0.40 },
        { u: 0.04, yBot: 0.02, yBelt: 0.37, yCrown: 0.39, wBot: 0.44, wBelt: 0.47, wCrown: 0.38 },
        { u: 0.20, yBot: 0.03, yBelt: 0.43 + d * 0.02, yCrown: 0.41, wBot: 0.50, wBelt: 0.54, wCrown: 0.44 },
        { u: 0.36, yBot: 0.05, yBelt: 0.38, yCrown: 0.36, wBot: 0.46, wBelt: 0.49, wCrown: 0.38 },
        { u: 0.46, yBot: 0.08 + s * 0.02, yBelt: 0.29, yCrown: 0.28, wBot: 0.39, wBelt: 0.41, wCrown: 0.31 },
        { u: 0.50, yBot: 0.11, yBelt: 0.24, yCrown: 0.23, wBot: 0.34, wBelt: 0.35, wCrown: 0.26 },
      ];
    case 'hypercar-mid':
      return [
        { u: -0.50, yBot: 0.04, yBelt: 0.16, yCrown: 0.18, wBot: 0.38, wBelt: 0.41, wCrown: 0.31 },
        { u: -0.40, yBot: 0.03, yBelt: 0.30, yCrown: 0.26, wBot: 0.46, wBelt: 0.51, wCrown: 0.40 },
        { u: -0.28, yBot: 0.02, yBelt: 0.39, yCrown: 0.31, wBot: 0.49, wBelt: 0.53, wCrown: 0.43 },
        { u: -0.10, yBot: 0.02, yBelt: 0.37, yCrown: 0.35, wBot: 0.45, wBelt: 0.48, wCrown: 0.41 },
        { u: 0.08, yBot: 0.02, yBelt: 0.40, yCrown: 0.41, wBot: 0.46, wBelt: 0.49, wCrown: 0.40 },
        { u: 0.24, yBot: 0.03, yBelt: 0.45 + d * 0.02, yCrown: 0.42, wBot: 0.51, wBelt: 0.55, wCrown: 0.45 },
        { u: 0.40, yBot: 0.06, yBelt: 0.41, yCrown: 0.38, wBot: 0.49, wBelt: 0.52, wCrown: 0.43 },
        { u: 0.50, yBot: 0.11, yBelt: 0.33, yCrown: 0.31, wBot: 0.44, wBelt: 0.46, wCrown: 0.38 },
      ];
    case 'wedge-supercar':
      return [
        { u: -0.50, yBot: 0.05, yBelt: 0.16, yCrown: 0.17, wBot: 0.44, wBelt: 0.46, wCrown: 0.41 },
        { u: -0.36, yBot: 0.03, yBelt: 0.27, yCrown: 0.26, wBot: 0.48, wBelt: 0.51, wCrown: 0.46 },
        { u: -0.18, yBot: 0.03, yBelt: 0.35, yCrown: 0.34, wBot: 0.49, wBelt: 0.52, wCrown: 0.47 },
        { u: 0.04, yBot: 0.03, yBelt: 0.40, yCrown: 0.39, wBot: 0.48, wBelt: 0.52, wCrown: 0.47 },
        { u: 0.24, yBot: 0.04, yBelt: 0.44, yCrown: 0.43, wBot: 0.52, wBelt: 0.55, wCrown: 0.49 },
        { u: 0.42, yBot: 0.07, yBelt: 0.44, yCrown: 0.43, wBot: 0.51, wBelt: 0.54, wCrown: 0.48 },
        { u: 0.50, yBot: 0.11, yBelt: 0.41, yCrown: 0.40, wBot: 0.49, wBelt: 0.52, wCrown: 0.46 },
      ];
    case 'porsche-911':
      return [
        { u: -0.50, yBot: 0.06, yBelt: 0.22, yCrown: 0.20, wBot: 0.39, wBelt: 0.42, wCrown: 0.34 },
        { u: -0.39, yBot: 0.04, yBelt: 0.36, yCrown: 0.29, wBot: 0.46, wBelt: 0.50, wCrown: 0.40 },
        { u: -0.26, yBot: 0.03, yBelt: 0.42, yCrown: 0.35, wBot: 0.47, wBelt: 0.51, wCrown: 0.42 },
        { u: -0.08, yBot: 0.03, yBelt: 0.41, yCrown: 0.38, wBot: 0.45, wBelt: 0.48, wCrown: 0.41 },
        { u: 0.12, yBot: 0.03, yBelt: 0.45, yCrown: 0.43, wBot: 0.49, wBelt: 0.52, wCrown: 0.44 },
        { u: 0.28, yBot: 0.04, yBelt: 0.47, yCrown: 0.44, wBot: 0.52, wBelt: 0.56, wCrown: 0.47 },
        { u: 0.43, yBot: 0.07, yBelt: 0.42, yCrown: 0.39, wBot: 0.49, wBelt: 0.52, wCrown: 0.43 },
        { u: 0.50, yBot: 0.11, yBelt: 0.36, yCrown: 0.34, wBot: 0.44, wBelt: 0.46, wCrown: 0.38 },
      ];
    case 'supercar-curvy':
      return [
        { u: -0.50, yBot: 0.04, yBelt: 0.19, yCrown: 0.18, wBot: 0.41, wBelt: 0.44, wCrown: 0.34 },
        { u: -0.38, yBot: 0.03, yBelt: 0.34, yCrown: 0.28, wBot: 0.47, wBelt: 0.51, wCrown: 0.41 },
        { u: -0.24, yBot: 0.02, yBelt: 0.40, yCrown: 0.33, wBot: 0.48, wBelt: 0.52, wCrown: 0.42 },
        { u: -0.06, yBot: 0.02, yBelt: 0.38, yCrown: 0.36, wBot: 0.45, wBelt: 0.48, wCrown: 0.40 },
        { u: 0.14, yBot: 0.03, yBelt: 0.42, yCrown: 0.42, wBot: 0.48, wBelt: 0.52, wCrown: 0.43 },
        { u: 0.30, yBot: 0.04, yBelt: 0.45 + d * 0.02, yCrown: 0.43, wBot: 0.51, wBelt: 0.54, wCrown: 0.45 },
        { u: 0.44, yBot: 0.07, yBelt: 0.40, yCrown: 0.37, wBot: 0.48, wBelt: 0.51, wCrown: 0.42 },
        { u: 0.50, yBot: 0.11, yBelt: 0.34, yCrown: 0.32, wBot: 0.44, wBelt: 0.46, wCrown: 0.38 },
      ];
    case 'gt-front-engine':
      return [
        { u: -0.50, yBot: 0.06, yBelt: 0.28, yCrown: 0.29, wBot: 0.42, wBelt: 0.45, wCrown: 0.37 },
        { u: -0.36, yBot: 0.04, yBelt: 0.40, yCrown: 0.39, wBot: 0.48, wBelt: 0.52, wCrown: 0.44 },
        { u: -0.14, yBot: 0.03, yBelt: 0.44, yCrown: 0.45 + y * 0.01, wBot: 0.48, wBelt: 0.51, wCrown: 0.45 },
        { u: 0.06, yBot: 0.03, yBelt: 0.43, yCrown: 0.42, wBot: 0.46, wBelt: 0.49, wCrown: 0.42 },
        { u: 0.26, yBot: 0.04, yBelt: 0.47, yCrown: 0.45, wBot: 0.50, wBelt: 0.54, wCrown: 0.45 },
        { u: 0.42, yBot: 0.07, yBelt: 0.42, yCrown: 0.40, wBot: 0.48, wBelt: 0.51, wCrown: 0.42 },
        { u: 0.50, yBot: 0.10, yBelt: 0.36, yCrown: 0.35, wBot: 0.44, wBelt: 0.46, wCrown: 0.38 },
      ];
    case 'muscle-fastback':
      return [
        { u: -0.50, yBot: 0.08, yBelt: 0.37, yCrown: 0.39, wBot: 0.46, wBelt: 0.49, wCrown: 0.44 },
        { u: -0.34, yBot: 0.05, yBelt: 0.45, yCrown: 0.47, wBot: 0.49, wBelt: 0.52, wCrown: 0.48 },
        { u: -0.12, yBot: 0.04, yBelt: 0.48, yCrown: 0.50, wBot: 0.49, wBelt: 0.52, wCrown: 0.48 },
        { u: 0.10, yBot: 0.04, yBelt: 0.47, yCrown: 0.47, wBot: 0.49, wBelt: 0.52, wCrown: 0.47 },
        { u: 0.30, yBot: 0.05, yBelt: 0.50, yCrown: 0.49, wBot: 0.51, wBelt: 0.54, wCrown: 0.48 },
        { u: 0.45, yBot: 0.08, yBelt: 0.46, yCrown: 0.46, wBot: 0.49, wBelt: 0.51, wCrown: 0.46 },
        { u: 0.50, yBot: 0.10, yBelt: 0.42, yCrown: 0.42, wBot: 0.46, wBelt: 0.48, wCrown: 0.43 },
      ];
    case 'sedan-boxy':
      return [
        { u: -0.50, yBot: 0.07, yBelt: 0.34, yCrown: 0.36, wBot: 0.45, wBelt: 0.48, wCrown: 0.43 },
        { u: -0.36, yBot: 0.05, yBelt: 0.44, yCrown: 0.45, wBot: 0.49, wBelt: 0.52, wCrown: 0.47 },
        { u: -0.14, yBot: 0.04, yBelt: 0.48, yCrown: 0.49, wBot: 0.48, wBelt: 0.51, wCrown: 0.46 },
        { u: 0.12, yBot: 0.04, yBelt: 0.49, yCrown: 0.49, wBot: 0.48, wBelt: 0.51, wCrown: 0.46 },
        { u: 0.34, yBot: 0.05, yBelt: 0.50, yCrown: 0.50, wBot: 0.49, wBelt: 0.52, wCrown: 0.47 },
        { u: 0.46, yBot: 0.08, yBelt: 0.46, yCrown: 0.46, wBot: 0.47, wBelt: 0.50, wCrown: 0.44 },
        { u: 0.50, yBot: 0.10, yBelt: 0.42, yCrown: 0.42, wBot: 0.45, wBelt: 0.47, wCrown: 0.42 },
      ];
    case 'hatchback':
      return [
        { u: -0.50, yBot: 0.08, yBelt: 0.34, yCrown: 0.36, wBot: 0.44, wBelt: 0.48, wCrown: 0.42 },
        { u: -0.36, yBot: 0.05, yBelt: 0.44, yCrown: 0.46, wBot: 0.48, wBelt: 0.52, wCrown: 0.46 },
        { u: -0.14, yBot: 0.04, yBelt: 0.49, yCrown: 0.50, wBot: 0.48, wBelt: 0.51, wCrown: 0.46 },
        { u: 0.16, yBot: 0.04, yBelt: 0.51, yCrown: 0.52, wBot: 0.49, wBelt: 0.52, wCrown: 0.46 },
        { u: 0.40, yBot: 0.06, yBelt: 0.50, yCrown: 0.50, wBot: 0.48, wBelt: 0.51, wCrown: 0.45 },
        { u: 0.50, yBot: 0.10, yBelt: 0.45, yCrown: 0.45, wBot: 0.45, wBelt: 0.48, wCrown: 0.42 },
      ];
    case 'wagon':
      return [
        { u: -0.50, yBot: 0.07, yBelt: 0.35, yCrown: 0.37, wBot: 0.45, wBelt: 0.48, wCrown: 0.43 },
        { u: -0.34, yBot: 0.05, yBelt: 0.45, yCrown: 0.47, wBot: 0.49, wBelt: 0.52, wCrown: 0.47 },
        { u: -0.12, yBot: 0.04, yBelt: 0.49, yCrown: 0.50, wBot: 0.48, wBelt: 0.51, wCrown: 0.46 },
        { u: 0.18, yBot: 0.04, yBelt: 0.50, yCrown: 0.51, wBot: 0.49, wBelt: 0.52, wCrown: 0.47 },
        { u: 0.42, yBot: 0.06, yBelt: 0.49, yCrown: 0.50, wBot: 0.48, wBelt: 0.51, wCrown: 0.46 },
        { u: 0.50, yBot: 0.10, yBelt: 0.46, yCrown: 0.46, wBot: 0.46, wBelt: 0.48, wCrown: 0.44 },
      ];
    case 'suv':
      return [
        { u: -0.50, yBot: 0.14, yBelt: 0.50, yCrown: 0.52, wBot: 0.47, wBelt: 0.51, wCrown: 0.46 },
        { u: -0.34, yBot: 0.11, yBelt: 0.62, yCrown: 0.64, wBot: 0.50, wBelt: 0.54, wCrown: 0.49 },
        { u: -0.12, yBot: 0.10, yBelt: 0.66, yCrown: 0.67, wBot: 0.50, wBelt: 0.53, wCrown: 0.48 },
        { u: 0.18, yBot: 0.10, yBelt: 0.67, yCrown: 0.68, wBot: 0.50, wBelt: 0.53, wCrown: 0.48 },
        { u: 0.42, yBot: 0.12, yBelt: 0.65, yCrown: 0.66, wBot: 0.49, wBelt: 0.52, wCrown: 0.47 },
        { u: 0.50, yBot: 0.16, yBelt: 0.59, yCrown: 0.60, wBot: 0.47, wBelt: 0.49, wCrown: 0.45 },
      ];
    case 'pickup':
      return [
        { u: -0.50, yBot: 0.14, yBelt: 0.50, yCrown: 0.52, wBot: 0.47, wBelt: 0.51, wCrown: 0.46 },
        { u: -0.32, yBot: 0.11, yBelt: 0.61, yCrown: 0.63, wBot: 0.50, wBelt: 0.53, wCrown: 0.48 },
        { u: -0.06, yBot: 0.10, yBelt: 0.64, yCrown: 0.65, wBot: 0.50, wBelt: 0.53, wCrown: 0.48 },
        { u: 0.14, yBot: 0.10, yBelt: 0.60, yCrown: 0.58, wBot: 0.50, wBelt: 0.53, wCrown: 0.48 },
        { u: 0.46, yBot: 0.11, yBelt: 0.59, yCrown: 0.56, wBot: 0.50, wBelt: 0.53, wCrown: 0.48 },
        { u: 0.50, yBot: 0.15, yBelt: 0.56, yCrown: 0.54, wBot: 0.48, wBelt: 0.50, wCrown: 0.46 },
      ];
    case 'open-roadster':
      return [
        { u: -0.50, yBot: 0.08, yBelt: 0.28, yCrown: 0.30, wBot: 0.40, wBelt: 0.44, wCrown: 0.34 },
        { u: -0.36, yBot: 0.05, yBelt: 0.40, yCrown: 0.40, wBot: 0.47, wBelt: 0.51, wCrown: 0.41 },
        { u: -0.14, yBot: 0.04, yBelt: 0.41, yCrown: 0.39, wBot: 0.46, wBelt: 0.49, wCrown: 0.40 },
        { u: 0.08, yBot: 0.04, yBelt: 0.36, yCrown: 0.28, wBot: 0.45, wBelt: 0.48, wCrown: 0.38 },
        { u: 0.28, yBot: 0.05, yBelt: 0.44, yCrown: 0.40, wBot: 0.49, wBelt: 0.53, wCrown: 0.42 },
        { u: 0.44, yBot: 0.08, yBelt: 0.37, yCrown: 0.35, wBot: 0.45, wBelt: 0.48, wCrown: 0.38 },
        { u: 0.50, yBot: 0.12, yBelt: 0.31, yCrown: 0.29, wBot: 0.40, wBelt: 0.42, wCrown: 0.34 },
      ];
    case 'open-wheel-track':
      return [
        { u: -0.50, yBot: 0.06, yBelt: 0.18, yCrown: 0.21, wBot: 0.16, wBelt: 0.18, wCrown: 0.12 },
        { u: -0.32, yBot: 0.05, yBelt: 0.28, yCrown: 0.32, wBot: 0.22, wBelt: 0.25, wCrown: 0.17 },
        { u: -0.08, yBot: 0.04, yBelt: 0.33, yCrown: 0.34, wBot: 0.30, wBelt: 0.34, wCrown: 0.24 },
        { u: 0.18, yBot: 0.05, yBelt: 0.36, yCrown: 0.36, wBot: 0.32, wBelt: 0.36, wCrown: 0.26 },
        { u: 0.42, yBot: 0.07, yBelt: 0.34, yCrown: 0.34, wBot: 0.26, wBelt: 0.29, wCrown: 0.20 },
        { u: 0.50, yBot: 0.09, yBelt: 0.28, yCrown: 0.28, wBot: 0.21, wBelt: 0.23, wCrown: 0.15 },
      ];
    case 'classic-gt':
      return [
        { u: -0.50, yBot: 0.09, yBelt: 0.28, yCrown: 0.26, wBot: 0.39, wBelt: 0.43, wCrown: 0.33 },
        { u: -0.36, yBot: 0.06, yBelt: 0.41, yCrown: 0.37, wBot: 0.46, wBelt: 0.50, wCrown: 0.39 },
        { u: -0.14, yBot: 0.05, yBelt: 0.43, yCrown: 0.42, wBot: 0.45, wBelt: 0.48, wCrown: 0.40 },
        { u: 0.08, yBot: 0.05, yBelt: 0.41, yCrown: 0.40, wBot: 0.44, wBelt: 0.47, wCrown: 0.38 },
        { u: 0.28, yBot: 0.06, yBelt: 0.44, yCrown: 0.41, wBot: 0.48, wBelt: 0.52, wCrown: 0.41 },
        { u: 0.44, yBot: 0.09, yBelt: 0.35, yCrown: 0.33, wBot: 0.43, wBelt: 0.46, wCrown: 0.36 },
        { u: 0.50, yBot: 0.13, yBelt: 0.28, yCrown: 0.27, wBot: 0.38, wBelt: 0.40, wCrown: 0.31 },
      ];
  }
}

function buildCanopyForArchetype(arch: CarArchetype, hasOpenTop: boolean): CanopyProfile {
  if (arch === 'cybertruck') {
    return {
      startU: -0.32,
      endU: 0.22,
      baseYOffset: 0.04,
      height: 0.34,
      widthBot: 0.84,
      widthTop: 0.72,
      windshieldSlope: 0.28,
      rearSlope: 0.26,
      roofCenterU: -0.02,
      flatRoofLen: 0.04,
      isFastback: true,
      isWedge: true,
    };
  }
  if (arch === 'open-wheel-track') {
    return {
      startU: -0.14,
      endU: 0.10,
      baseYOffset: 0.03,
      height: hasOpenTop ? 0.16 : 0.24,
      widthBot: 0.48,
      widthTop: 0.38,
      windshieldSlope: 0.1,
      rearSlope: 0.1,
      roofCenterU: -0.02,
      flatRoofLen: 0.06,
      isFastback: false,
      isWedge: false,
    };
  }
  if (arch === 'open-roadster') {
    return {
      startU: -0.14,
      endU: 0.02,
      baseYOffset: 0.04,
      height: 0.24,
      widthBot: 0.76,
      widthTop: 0.68,
      windshieldSlope: 0.12,
      rearSlope: 0.06,
      roofCenterU: -0.04,
      flatRoofLen: 0.02,
      isFastback: false,
      isWedge: false,
    };
  }
  if (arch === 'hypercar-longtail') {
    return {
      startU: -0.26,
      endU: 0.22,
      baseYOffset: 0.03,
      height: 0.32,
      widthBot: 0.74,
      widthTop: 0.56,
      windshieldSlope: 0.18,
      rearSlope: 0.24,
      roofCenterU: -0.03,
      flatRoofLen: 0.10,
      isFastback: true,
      isWedge: false,
    };
  }
  if (arch === 'hypercar-mid' || arch === 'supercar-curvy') {
    return {
      startU: -0.24,
      endU: 0.20,
      baseYOffset: 0.03,
      height: 0.34,
      widthBot: 0.76,
      widthTop: 0.58,
      windshieldSlope: 0.16,
      rearSlope: 0.20,
      roofCenterU: -0.02,
      flatRoofLen: 0.12,
      isFastback: true,
      isWedge: false,
    };
  }
  if (arch === 'wedge-supercar') {
    return {
      startU: -0.32,
      endU: 0.18,
      baseYOffset: 0.03,
      height: 0.30,
      widthBot: 0.80,
      widthTop: 0.64,
      windshieldSlope: 0.22,
      rearSlope: 0.18,
      roofCenterU: -0.04,
      flatRoofLen: 0.14,
      isFastback: false,
      isWedge: true,
    };
  }
  if (arch === 'porsche-911') {
    return {
      startU: -0.18,
      endU: 0.34,
      baseYOffset: 0.04,
      height: 0.38,
      widthBot: 0.78,
      widthTop: 0.62,
      windshieldSlope: 0.14,
      rearSlope: 0.24,
      roofCenterU: -0.01,
      flatRoofLen: 0.12,
      isFastback: true,
      isWedge: false,
    };
  }
  if (arch === 'gt-front-engine' || arch === 'classic-gt') {
    return {
      startU: -0.10,
      endU: 0.36,
      baseYOffset: 0.04,
      height: 0.36,
      widthBot: 0.78,
      widthTop: 0.62,
      windshieldSlope: 0.13,
      rearSlope: 0.22,
      roofCenterU: 0.06,
      flatRoofLen: 0.12,
      isFastback: true,
      isWedge: false,
    };
  }
  if (arch === 'muscle-fastback') {
    return {
      startU: -0.10,
      endU: 0.35,
      baseYOffset: 0.05,
      height: 0.40,
      widthBot: 0.84,
      widthTop: 0.68,
      windshieldSlope: 0.12,
      rearSlope: 0.21,
      roofCenterU: 0.06,
      flatRoofLen: 0.14,
      isFastback: true,
      isWedge: false,
    };
  }
  if (arch === 'hatchback') {
    return {
      startU: -0.16,
      endU: 0.42,
      baseYOffset: 0.05,
      height: 0.48,
      widthBot: 0.86,
      widthTop: 0.72,
      windshieldSlope: 0.11,
      rearSlope: 0.10,
      roofCenterU: 0.10,
      flatRoofLen: 0.28,
      isFastback: false,
      isWedge: false,
    };
  }
  if (arch === 'wagon') {
    return {
      startU: -0.16,
      endU: 0.44,
      baseYOffset: 0.05,
      height: 0.46,
      widthBot: 0.86,
      widthTop: 0.74,
      windshieldSlope: 0.11,
      rearSlope: 0.08,
      roofCenterU: 0.12,
      flatRoofLen: 0.34,
      isFastback: false,
      isWedge: false,
    };
  }
  if (arch === 'suv') {
    return {
      startU: -0.18,
      endU: 0.44,
      baseYOffset: 0.06,
      height: 0.56,
      widthBot: 0.88,
      widthTop: 0.76,
      windshieldSlope: 0.11,
      rearSlope: 0.09,
      roofCenterU: 0.12,
      flatRoofLen: 0.34,
      isFastback: false,
      isWedge: false,
    };
  }
  if (arch === 'pickup') {
    return {
      startU: -0.16,
      endU: 0.15,
      baseYOffset: 0.06,
      height: 0.54,
      widthBot: 0.88,
      widthTop: 0.76,
      windshieldSlope: 0.11,
      rearSlope: 0.05,
      roofCenterU: 0.01,
      flatRoofLen: 0.16,
      isFastback: false,
      isWedge: false,
    };
  }
  return {
    startU: -0.16,
    endU: 0.30,
    baseYOffset: 0.05,
    height: 0.43,
    widthBot: 0.85,
    widthTop: 0.71,
    windshieldSlope: 0.12,
    rearSlope: 0.12,
    roofCenterU: 0.06,
    flatRoofLen: 0.22,
    isFastback: false,
    isWedge: false,
  };
}

export function resolveCarBlueprint(spec: CarSpec): CarBlueprint {
  const b = spec.brand.toLowerCase();
  const n = spec.name.toLowerCase();
  const seed = hashString(spec.id);
  const archetype = detectArchetype(spec, b, n);

  const hasOpenTop =
    archetype === 'open-roadster' ||
    archetype === 'open-wheel-track' ||
    n.includes('spider') ||
    n.includes('spyder') ||
    n.includes('roadster') ||
    n.includes('aperta') ||
    n.includes('cabriolet') ||
    n.includes('convertible') ||
    n.includes('targa') ||
    n.includes('barchetta') ||
    n.includes('speedster');

  const isTrackSpec =
    spec.category === 'Track Special' ||
    n.includes('gt3 rs') ||
    n.includes('gt2 rs') ||
    n.includes('sto') ||
    n.includes('svj') ||
    n.includes('senna') ||
    n.includes('acr') ||
    n.includes('black series') ||
    n.includes('bt62') ||
    n.includes('evo') ||
    n.includes('csl') ||
    n.includes('gts') ||
    n.includes('gtr') ||
    n.includes('gt3') ||
    n.includes('gte') ||
    n.includes('rsr') ||
    n.includes('cup') ||
    n.includes('xx') ||
    n.includes('trofeo') ||
    n.includes('squadra corse');

  const isRally =
    spec.bodyStyle === 'rally' ||
    n.includes('wrx') ||
    n.includes('lancer evo') ||
    n.includes('delta hf') ||
    n.includes('delta s4') ||
    n.includes('205 t16') ||
    n.includes('stratos') ||
    n.includes('037') ||
    n.includes('quattro') ||
    n.includes('gr yaris');

  const aeroSlip = Math.max(0, Math.min(1, (0.36 - spec.dragCoefficient) / 0.14));
  const downforceLevel = Math.max(0, Math.min(1, spec.downforceCoefficient / 1.8));
  const yearMod = spec.year < 1990 ? -0.4 : spec.year > 2018 ? 0.4 : 0;

  let crease: CreaseStyle = 'sculpted';
  if (archetype === 'cybertruck') crease = 'faceted';
  else if (
    archetype === 'wedge-supercar' ||
    b.includes('lamborghini') ||
    n.includes('cadillac') ||
    n.includes('ct5-v') ||
    n.includes('ct4-v') ||
    n.includes('camaro') ||
    n.includes('ioniq 5') ||
    b.includes('zenvo') ||
    b.includes('w motors') ||
    b.includes('czinger')
  ) {
    crease = 'sharp';
  } else if (
    b.includes('bugatti') ||
    b.includes('porsche') ||
    b.includes('pagani') ||
    b.includes('jaguar') ||
    b.includes('aston') ||
    b.includes('alfa romeo') ||
    b.includes('alpine') ||
    b.includes('shelby') ||
    archetype === 'classic-gt' ||
    archetype === 'open-roadster' ||
    n.includes('laferrari') ||
    n.includes('miura') ||
    n.includes('300sl') ||
    n.includes('rx-7 spirit') ||
    n.includes('supra rz')
  ) {
    crease = 'smooth';
  }

  let lengthScale = 1.66;
  if (archetype === 'hypercar-longtail') lengthScale = 1.82;
  else if (archetype === 'hypercar-mid') lengthScale = 1.72;
  else if (archetype === 'wedge-supercar') lengthScale = 1.70;
  else if (archetype === 'porsche-911') lengthScale = 1.76;
  else if (archetype === 'muscle-fastback') lengthScale = 1.73;
  else if (archetype === 'hatchback') lengthScale = 1.54;
  else if (archetype === 'wagon' || archetype === 'suv') lengthScale = 1.68;
  else if (archetype === 'pickup' || archetype === 'cybertruck') lengthScale = 1.72;
  else if (archetype === 'open-wheel-track') lengthScale = 1.48;
  else if (archetype === 'classic-gt') lengthScale = 1.60;
  else if (archetype === 'open-roadster') lengthScale = 1.58;
  else if (archetype === 'gt-front-engine') lengthScale = 1.69;

  const widthScale =
    archetype === 'open-wheel-track'
      ? 0.94
      : archetype === 'hypercar-longtail' || archetype === 'hypercar-mid' || archetype === 'wedge-supercar' || isTrackSpec
      ? 1.07
      : archetype === 'suv' || archetype === 'pickup' || archetype === 'cybertruck'
      ? 1.05
      : archetype === 'classic-gt' || archetype === 'open-roadster'
      ? 0.96
      : 1.01;

  const rideHeightMul =
    archetype === 'suv' || archetype === 'pickup' || archetype === 'cybertruck'
      ? 1.24
      : isRally
      ? 0.98
      : archetype === 'classic-gt' || archetype === 'open-roadster'
      ? 0.88
      : archetype === 'hypercar-longtail' || archetype === 'hypercar-mid' || archetype === 'wedge-supercar'
      ? 0.68
      : 0.74;

  let grille: GrilleStyle = 'ferrari-mouth';
  if (archetype === 'cybertruck') grille = 'none';
  else if (b.includes('bugatti')) grille = 'bugatti-horseshoe';
  else if (b.includes('bmw')) grille = spec.year >= 2021 && (n.includes('m3') || n.includes('m4')) ? 'bmw-kidney-tall' : 'bmw-kidney-classic';
  else if (b.includes('audi')) grille = 'audi-singleframe';
  else if (b.includes('lexus')) grille = 'lexus-spindle';
  else if (b.includes('alfa romeo')) grille = 'alfa-scudetto';
  else if (b.includes('mercedes')) grille = n.includes('300sl') || n.includes('500e') || n.includes('190e') ? 'classic-chrome' : 'mercedes-panamericana';
  else if (b.includes('aston')) grille = 'aston-wings';
  else if (b.includes('porsche') || b.includes('ruf')) grille = 'porsche-smile';
  else if (b.includes('lamborghini')) grille = 'lamborghini-hex';
  else if (b.includes('nissan') || b.includes('toyota') || b.includes('mazda') || b.includes('honda') || b.includes('acura') || b.includes('mitsubishi') || b.includes('subaru')) {
    grille = isRally ? 'rally-pod' : 'jdm-intercooler';
  } else if (b.includes('tesla') || b.includes('lucid') || b.includes('rivian') || b.includes('rimac') || b.includes('pininfarina') || b.includes('polestar') || spec.bodyStyle === 'ev') {
    grille = 'ev-smooth';
  } else if (archetype === 'muscle-fastback' || b.includes('dodge') || b.includes('plymouth') || b.includes('pontiac') || b.includes('chevrolet') || b.includes('ford')) {
    grille = n.includes('gt (') || n.includes('gt40') || n.includes('corvette') && n.includes('c8') ? 'ferrari-mouth' : 'muscle-wide';
  } else if (spec.year < 1982 || archetype === 'classic-gt' || b.includes('shelby')) {
    grille = 'classic-chrome';
  } else if (isRally) {
    grille = 'rally-pod';
  }

  let headlight: HeadlightStyle = 'modern-slit';
  const isPopupCar =
    n.includes('f40') ||
    n.includes('testarossa') ||
    n.includes('countach lp5000') ||
    n.includes('diablo') && spec.year < 1999 ||
    n.includes('rx-7') && !n.includes('rx-8') ||
    n.includes('nsx (na1)') ||
    n.includes('esprit') ||
    n.includes('stratos') ||
    n.includes('fiero') ||
    n.includes('miata (na)') ||
    n.includes('supra (a70)') ||
    n.includes('3000gt') ||
    n.includes('240sx') ||
    n.includes('180sx') ||
    n.includes('corvette c5') ||
    n.includes('xj220');

  if (archetype === 'cybertruck' || (spec.bodyStyle === 'ev' && (b.includes('rimac') || b.includes('lucid') || b.includes('rivian') || b.includes('hyundai') || b.includes('kia')))) {
    headlight = 'ev-lightbar';
  } else if (b.includes('porsche') || b.includes('ruf')) {
    headlight = 'porsche-oval';
  } else if (b.includes('bugatti')) {
    headlight = n.includes('veyron') || n.includes('eb110') ? 'modern-slit' : 'bugatti-quad';
  } else if (b.includes('lamborghini') && spec.year >= 2010) {
    headlight = 'lamborghini-y';
  } else if (b.includes('mclaren') && spec.year >= 2012) {
    headlight = 'mclaren-boomerang';
  } else if (b.includes('koenigsegg')) {
    headlight = 'koenigsegg-drop';
  } else if (b.includes('bmw')) {
    headlight = 'bmw-angel';
  } else if (b.includes('audi')) {
    headlight = 'audi-matrix';
  } else if (b.includes('ferrari') && spec.year >= 2009) {
    headlight = 'ferrari-blade';
  } else if (isPopupCar) {
    headlight = 'popup';
  } else if (n.includes('skyline') && spec.year < 1998 || n.includes('e30') || n.includes('delta') || n.includes('challenger') || n.includes('cuda') || n.includes('road runner') || n.includes('chevelle') || n.includes('190e') || n.includes('2002')) {
    headlight = 'classic-quad';
  } else if (spec.year < 1984 || n.includes('cobra') || n.includes('300sl') || n.includes('mini') || n.includes('alpine a110 1600') || n.includes('caterham') || n.includes('morgan') || n.includes('miura') || n.includes('wrangler')) {
    headlight = 'classic-round';
  } else if (archetype === 'muscle-fastback' || n.includes('camaro') || n.includes('charger') || n.includes('mustang')) {
    headlight = 'muscle-slit';
  }

  let taillight: TaillightStyle = 'dual-strip';
  if (
    archetype === 'cybertruck' ||
    b.includes('bugatti') && spec.year >= 2016 ||
    b.includes('porsche') && spec.year >= 2019 ||
    b.includes('audi') && spec.year >= 2019 ||
    b.includes('rivian') ||
    b.includes('lucid') ||
    b.includes('polestar') ||
    n.includes('taycan') ||
    n.includes('ioniq 5') ||
    n.includes('ev6') ||
    n.includes('nsx type s') ||
    n.includes('911 (992)') ||
    n.includes('gt3 (992)') ||
    n.includes('turbo s (992)')
  ) {
    taillight = 'full-lightbar';
  } else if (n.includes('skyline') || n.includes('gt-r') || b.includes('ferrari') && spec.year < 2018 || n.includes('corvette') && !n.includes('c7') && !n.includes('c8') || n.includes('impala')) {
    taillight = 'quad-round';
  } else if (n.includes('corvette') && (n.includes('c7') || n.includes('c8'))) {
    taillight = 'corvette-quad';
  } else if (n.includes('mustang')) {
    taillight = 'triple-bar';
  } else if (b.includes('lamborghini') && spec.year >= 2011) {
    taillight = 'lamborghini-y';
  } else if (b.includes('mclaren') && spec.year >= 2013) {
    taillight = 'mclaren-ribbon';
  } else if (b.includes('dodge') && (n.includes('charger') || n.includes('challenger') || n.includes('viper'))) {
    taillight = 'dodge-racetrack';
  } else if (n.includes('supra rz') || n.includes('rx-7 spirit') || n.includes('rx-7 (fd')) {
    taillight = 'supra-bubbles';
  } else if (spec.year < 1982 || archetype === 'classic-gt' || n.includes('cobra') || n.includes('300sl')) {
    taillight = 'classic-twin';
  }

  let hoodFeature: HoodFeature = 'none';
  if (
    archetype === 'muscle-fastback' &&
    (spec.year < 1985 || n.includes('demon') || n.includes('chevelle') || n.includes('road runner') || n.includes('hemi cuda'))
  ) {
    hoodFeature = 'blower';
  } else if (b.includes('subaru') && (n.includes('wrx') || n.includes('impreza'))) {
    hoodFeature = 'subaru-scoop';
  } else if (n.includes('f40') || n.includes('countach') || n.includes('diablo')) {
    hoodFeature = 'naca';
  } else if (n.includes('cobra') || n.includes('viper') || n.includes('mustang') || n.includes('camaro') || n.includes('hellcat') || n.includes('redeye') || n.includes('amg gt') || n.includes('sls') || n.includes('corvette c7')) {
    hoodFeature = 'bulge';
  } else if (b.includes('ferrari') || b.includes('mclaren') || b.includes('lamborghini') && spec.year >= 2010 || n.includes('gt3 rs') || n.includes('gt2 rs') || n.includes('ford gt')) {
    hoodFeature = 'duct';
  } else if (b.includes('mitsubishi') || n.includes('gt-r') || n.includes('skyline') || n.includes('supra') || n.includes('rx-7') || n.includes('civic type r') || n.includes('gr corolla')) {
    hoodFeature = 'vent';
  }

  let roofFeature: RoofFeature = 'clean';
  if (isRally && archetype !== 'hatchback') roofFeature = 'rally-pod';
  else if (n.includes('f1') && b.includes('mclaren') || n.includes('p1') || n.includes('senna') || n.includes('utopia') || n.includes('zonda') || n.includes('huayra') || n.includes('t.50') || n.includes('f50')) {
    roofFeature = 'snorkel';
  } else if (b.includes('koenigsegg') || n.includes('veneno') || n.includes('valkyrie') || n.includes('amg one')) {
    roofFeature = 'scoop';
  } else if (b.includes('bugatti') && spec.year >= 2016) {
    roofFeature = 'center-spine';
  } else if (archetype === 'open-wheel-track') {
    roofFeature = 'roll-hoop';
  } else if (archetype === 'open-roadster' || hasOpenTop) {
    roofFeature = 'twin-hump';
  } else if (archetype === 'wagon' || archetype === 'suv') {
    roofFeature = 'rails';
  } else if (n.includes('ford gt') && spec.year >= 2015 || n.includes('laferrari') || n.includes('sf90') || n.includes('296') || n.includes('720s') || n.includes('765lt')) {
    roofFeature = 'buttress';
  }

  let sideFeature: SideFeature = 'clean';
  if (b.includes('bugatti')) sideFeature = 'bugatti-c';
  else if (n.includes('testarossa') || n.includes('f512')) sideFeature = 'testarossa-strakes';
  else if (b.includes('audi') && n.includes('r8')) sideFeature = 'r8-blade';
  else if (b.includes('mclaren') || n.includes('ford gt')) sideFeature = 'mclaren-tunnel';
  else if (n.includes('viper') || n.includes('cobra 427')) sideFeature = 'side-exhaust';
  else if (n.includes('300sl') || n.includes('sls') || n.includes('amg gt') || n.includes('aston') || n.includes('slr') || n.includes('f-type') || n.includes('corvette c7') || n.includes('corvette c6') || n.includes('supra')) {
    sideFeature = 'gills';
  } else if (isTrackSpec || n.includes('widebody') || n.includes('22b') || n.includes('e30') || n.includes('190e') || n.includes('delta hf')) {
    sideFeature = 'widebody';
  } else if (archetype === 'hypercar-mid' || archetype === 'hypercar-longtail' || archetype === 'supercar-curvy' || archetype === 'wedge-supercar') {
    sideFeature = 'intake-blade';
  }

  let rearDeck: RearDeckFeature = 'clean';
  if (n.includes('t.50') && b.includes('gordon murray')) rearDeck = 'turbine-fan';
  else if (archetype === 'pickup' || archetype === 'cybertruck') rearDeck = 'open-bed';
  else if (archetype === 'hatchback' || archetype === 'wagon' || archetype === 'suv') rearDeck = 'hatch-glass';
  else if (b.includes('lamborghini') || n.includes('f40') || n.includes('countach') || n.includes('diablo') || n.includes('testarossa') || n.includes('de tomaso') || n.includes('pantera')) {
    rearDeck = 'slatted-louver';
  } else if (n.includes('ford gt') && spec.year >= 2015) {
    rearDeck = 'gt-buttress';
  } else if (archetype === 'hypercar-mid' || archetype === 'hypercar-longtail' || archetype === 'supercar-curvy') {
    rearDeck = 'glass-engine';
  }

  let exhaust: ExhaustLayout = 'twin-wide';
  if (spec.exhaustCount === 0 || spec.bodyStyle === 'ev') {
    exhaust = 'none';
  } else if (b.includes('pagani')) {
    exhaust = 'pagani-quad-center';
  } else if (b.includes('lexus') && n.includes('lfa')) {
    exhaust = 'triple-triangle';
  } else if (n.includes('civic type r') || n.includes('458') || n.includes('f40')) {
    exhaust = 'triple-center';
  } else if (b.includes('porsche') && (n.includes('gt3') || n.includes('gt2') || n.includes('carrera gt')) || b.includes('koenigsegg') || b.includes('mclaren') || n.includes('296') || n.includes('sf90') || n.includes('chiron') && n.includes('super sport')) {
    exhaust = 'twin-center';
  } else if (n.includes('viper') || n.includes('cobra 427')) {
    exhaust = 'side-pipes';
  } else if (b.includes('ferrari') && n.includes('california')) {
    exhaust = 'quad-stacked';
  } else if (spec.exhaustCount >= 4 || b.includes('bugatti') || b.includes('corvette') || b.includes('mercedes-amg') || n.includes('m3') || n.includes('m4') || n.includes('gt-r') || n.includes('wrx sti')) {
    exhaust = 'quad-wide';
  } else if (spec.exhaustCount === 1 || (spec.bodyStyle === 'jdm' && spec.year < 2006)) {
    exhaust = 'single-cannon';
  }

  let wheelStyle: WheelStyle = 'twin-five';
  if (spec.bodyStyle === 'ev' || n.includes('speedtail') || n.includes('taycan') || n.includes('935') || archetype === 'cybertruck') {
    wheelStyle = 'turbofan';
  } else if (spec.year < 1978 || archetype === 'classic-gt' || n.includes('cobra 427') || n.includes('300sl')) {
    wheelStyle = 'wire-classic';
  } else if (isRally || b.includes('subaru') || b.includes('mitsubishi') || b.includes('lancia')) {
    wheelStyle = 'six-rally';
  } else if (b.includes('lamborghini') || b.includes('bugatti')) {
    wheelStyle = 'seven-blade';
  } else if (b.includes('porsche') || b.includes('ferrari') || b.includes('mclaren') || b.includes('aston') || b.includes('audi') || b.includes('bmw')) {
    wheelStyle = seed > 0.45 ? 'y-spoke' : 'twin-five';
  } else if (spec.bodyStyle === 'jdm' && spec.year < 2004 || n.includes('e30') || n.includes('190e')) {
    wheelStyle = 'mesh-bbs';
  } else if (archetype === 'muscle-fastback') {
    wheelStyle = 'five-spoke';
  }

  const hasRacingStripes =
    n.includes('gt500') ||
    n.includes('viper') ||
    n.includes('ford gt') ||
    n.includes('gt40') ||
    n.includes('cobra') ||
    n.includes('daytona') ||
    n.includes('488 pista') ||
    n.includes('458 speciale') ||
    n.includes('f12tdf') ||
    n.includes('camaro') && n.includes('ss') ||
    n.includes('challenger') && n.includes('srt');

  const hasFenderLouvers =
    n.includes('gt3 rs') ||
    n.includes('gt2 rs') ||
    n.includes('viper acr') ||
    n.includes('corvette') && (n.includes('z06') || n.includes('zr1')) ||
    n.includes('senna') ||
    n.includes('sto') ||
    n.includes('amg gt black');

  const hasCanards =
    isTrackSpec ||
    spec.spoilerType === 'gt-wing' ||
    spec.spoilerType === 'prototype-fin' ||
    spec.downforceCoefficient > 1.05;

  const isRhd =
    spec.bodyStyle === 'jdm' && spec.year < 2004 ||
    n.includes('skyline') ||
    n.includes('supra rz') ||
    n.includes('rx-7') ||
    n.includes('tvr') ||
    b.includes('caterham') ||
    b.includes('ariel') ||
    b.includes('noble');

  const centerSeat =
    (b.includes('mclaren') && (n === 'f1' || n.includes('speedtail'))) ||
    (b.includes('gordon murray') && n.includes('t.50')) ||
    b.includes('bac');

  const roofMaterial: CarBlueprint['roofMaterial'] =
    archetype === 'cybertruck'
      ? 'stainless'
      : b.includes('koenigsegg') || b.includes('rimac') || b.includes('pagani') || n.includes('m4 csl') || n.includes('gt3 rs') || n.includes('senna') || n.includes('p1')
      ? 'carbon'
      : n.includes('model s') || n.includes('model 3') || n.includes('model x') || n.includes('model y') || n.includes('lucid') || n.includes('taycan') || n.includes('720s') || n.includes('speedtail')
      ? 'glass'
      : 'body';

  return {
    archetype,
    lengthScale,
    widthScale,
    rideHeightMul,
    crease,
    bodyStations: buildStationsForArchetype(archetype, aeroSlip, downforceLevel, yearMod),
    canopy: buildCanopyForArchetype(archetype, hasOpenTop),
    hoodFeature,
    roofFeature,
    sideFeature,
    rearDeck,
    grille,
    headlight,
    taillight,
    exhaust,
    wheelStyle,
    centerSeat,
    isRhd,
    hasRacingStripes,
    hasFenderLouvers,
    hasMudflaps: isRally,
    hasCanards,
    hasTallWing: n.includes('superbird') || n.includes('f40') || n.includes('countach lp5000') || n.includes('sti') || n.includes('lancer evo'),
    hasOpenTop,
    hasChromeBumpers: spec.year < 1978 || n.includes('cobra 427') || n.includes('300sl') || n.includes('ds21') || n.includes('wrangler'),
    hasRearDiffuser: spec.year >= 1995 && archetype !== 'pickup' && archetype !== 'classic-gt' && archetype !== 'cybertruck',
    hasFrontSplitter: spec.year >= 1986 && archetype !== 'suv' && archetype !== 'pickup' && archetype !== 'classic-gt' && archetype !== 'cybertruck',
    hasBugattiSpine: b.includes('bugatti') && spec.year >= 2016,
    hasSuperbirdNose: n.includes('superbird'),
    hasTwinFin: n.includes('absolut') || n.includes('jesko absolut'),
    hasCenterLock: b.includes('porsche') && (n.includes('gt3') || n.includes('gt2') || n.includes('turbo s') || n.includes('carrera gt')) || b.includes('ferrari') && n.includes('f40') || b.includes('mclaren') && n.includes('f1') || b.includes('pagani') || b.includes('koenigsegg'),
    hasHighExhaust: b.includes('mclaren') && (n.includes('600lt') || n.includes('765lt') || n.includes('senna') || n.includes('elva') || n.includes('p1')) || b.includes('lamborghini') && (n.includes('performante') || n.includes('sto') || n.includes('revuelto')) || b.includes('porsche') && n.includes('918'),
    hasFrontClamshellVent: b.includes('porsche') && n.includes('918') || b.includes('lamborghini') && n.includes('sto') || b.includes('ferrari') && n.includes('488 pista'),
    roofMaterial,
    paintFinishOverride: archetype === 'cybertruck' ? 'stainless' : undefined,
    seed,
  };
}

function hashString(str: string): number {
  return hashSeed(str);
}

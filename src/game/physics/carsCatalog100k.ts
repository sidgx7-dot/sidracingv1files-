import type { CarSpec } from './carSpecs';
import { CarTuple, expandCarTuple } from './carTuple';
import { CARS_PART_1 } from './carsPart1';
import { CARS_PART_2 } from './carsPart2';
import { CARS_PART_3 } from './carsPart3';
import { CARS_PART_4 } from './carsPart4';
import { CARS_PART_5 } from './carsPart5';
import { CARS_PART_6 } from './carsPart6';

function normalizeBrand(brand: string): string {
  const b = brand.toLowerCase().trim();
  if (b.startsWith('mercedes')) return 'mercedes';
  if (b === 'bmw' || b.startsWith('bmw ')) return 'bmw';
  if (b === 'hsv') return 'holden';
  if (b === 'fpv') return 'ford';
  if (b === 'eunos') return 'mazda';
  return b.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function getModelFamilyKey(brand: string, name: string): string {
  let b = normalizeBrand(brand);
  let n = name
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/['’]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (b === 'shelby' && n.startsWith('mustang')) {
    b = 'ford';
  }

  const rules: Array<[string, RegExp, string]> = [
    ['ferrari', /^laferrari\b/, 'laferrari'],
    ['ferrari', /^sf90\b/, 'sf90'],
    ['ferrari', /^812\b/, '812'],
    ['ferrari', /^458\b/, '458'],
    ['ferrari', /^f12/, 'f12'],
    ['lamborghini', /^huracan\b/, 'huracan'],
    ['lamborghini', /^aventador\b/, 'aventador'],
    ['lamborghini', /^countach\b/, 'countach'],
    ['bugatti', /^veyron\b/, 'veyron'],
    ['bugatti', /^chiron\b/, 'chiron'],
    ['koenigsegg', /^jesko\b/, 'jesko'],
    ['mclaren', /^(720s|750s|765lt)\b/, '720s-family'],
    ['pagani', /^zonda\b/, 'zonda'],
    ['pagani', /^huayra\b/, 'huayra'],
    ['porsche', /^911\b/, '911'],
    ['porsche', /^taycan\b/, 'taycan'],
    ['porsche', /^(718\s+spyder|boxster\s+spyder)\b/, 'boxster-spyder'],
    ['bmw', /^m3\b/, 'm3'],
    ['bmw', /^m5\b/, 'm5'],
    ['bmw', /^m2\b/, 'm2'],
    ['mercedes', /^gt\s+(black|r\s+pro|r\b)/, 'amg-gt-coupe'],
    ['mercedes', /^gt\s+63\b/, 'amg-gt-63'],
    ['mercedes', /^c63\b/, 'c63'],
    ['audi', /^r8\b/, 'r8'],
    ['audi', /^rs\s+e-tron\s+gt\b/, 'rs-e-tron-gt'],
    ['audi', /^rs4\b/, 'rs4'],
    ['volkswagen', /^golf\b/, 'golf'],
    ['toyota', /^(gr\s+)?supra\b/, 'supra'],
    ['toyota', /^(gr86|gt86)\b/, '86'],
    ['toyota', /^mr2\b/, 'mr2'],
    ['toyota', /^celica\b/, 'celica'],
    ['lexus', /^lfa\b/, 'lfa'],
    ['nissan', /^gt-r\b/, 'gt-r'],
    ['nissan', /^gt-r50\b/, 'gt-r'],
    ['nissan', /^skyline\b/, 'skyline'],
    ['nissan', /^silvia\b/, 'silvia'],
    ['nissan', /^(240z|fairlady\s+z432)\b/, 's30-z'],
    ['honda', /^nsx\b/, 'nsx'],
    ['honda', /^civic\b/, 'civic'],
    ['honda', /^s2000\b/, 's2000'],
    ['honda', /^integra\b/, 'integra'],
    ['mazda', /^(savanna\s+)?rx-7\b/, 'rx-7'],
    ['mazda', /^(mazdaspeed\s+)?mx-5\b/, 'mx-5'],
    ['mazda', /^(eunos\s+)?cosmo\b/, 'cosmo'],
    ['subaru', /^(impreza|wrx)\b/, 'impreza-wrx'],
    ['mitsubishi', /^lancer\s+evolution\b/, 'lancer-evo'],
    ['ford', /^mustang\s+mach-e\b/, 'mustang-mach-e'],
    ['ford', /^mustang\b/, 'mustang'],
    ['ford', /^gt\b(?!40)/, 'gt'],
    ['ford', /^focus\b/, 'focus'],
    ['ford', /^f-150\b/, 'f-150'],
    ['chevrolet', /^corvette\b/, 'corvette'],
    ['chevrolet', /^camaro\b/, 'camaro'],
    ['dodge', /^viper\b/, 'viper'],
    ['dodge', /^challenger\b/, 'challenger'],
    ['dodge', /^charger\b/, 'charger'],
    ['pontiac', /^gto\b/, 'gto'],
    ['buick', /^(gnx|grand\s+national)\b/, 'grand-national'],
    ['lucid', /^air\b/, 'air'],
    ['aston-martin', /^(v12\s+)?vantage\b/, 'vantage'],
    ['jaguar', /^f-type\b/, 'f-type'],
    ['bentley', /^continental\b/, 'continental'],
    ['caterham', /^seven\b/, 'seven'],
    ['ariel', /^atom\b/, 'atom'],
    ['alpine', /^a110\b/, 'a110'],
    ['peugeot', /^205\b/, '205'],
  ];

  for (const [brandKey, pattern, family] of rules) {
    if (b === brandKey && pattern.test(n)) {
      return `${b}|${family}`;
    }
  }

  const cleaned = n
    .replace(
      /\b(aperta|spider|spyder|roadster|convertible|coupe|cabriolet|targa|touring|ultimae|performante|competizione|speciale|pista|stradale|gt-r|nismo|v-spec|z-tune|csl|cs|gts|competition|black series|pro|evo|evolution|ii|iii|iv|mk|phase|edition|spec|package|pack|widebody|redeye|jailbreak|track|club|type|sv|svj|sto|tecnica|pur sport|super sport|gt3|gt2|rs|turbo|s|r|f|bc|cinque|amr|svr|r75|zr1|z06|e-ray|stingray|grand sport|1le|zl1|ss|rt|r\/t|srt|hellcat|demon|quadrifoglio|polestar|performance|tribute|tributo|berlinetta|scuderia|challenge)\b/g,
      ' '
    )
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return `${b}|${cleaned || n.replace(/[^a-z0-9]+/g, '-')}`;
}

export function buildUniqueCarsRoster(heroCars: CarSpec[]): CarSpec[] {
  const result: CarSpec[] = [];
  const usedIds = new Set<string>();
  const usedNames = new Set<string>();
  const usedFamilies = new Set<string>();

  for (const c of heroCars) {
    const familyKey = getModelFamilyKey(c.brand, c.name);
    const nameKey = `${c.brand} ${c.name}`.toLowerCase();
    if (usedIds.has(c.id) || usedNames.has(nameKey) || usedFamilies.has(familyKey)) {
      continue;
    }
    usedIds.add(c.id);
    usedNames.add(nameKey);
    usedFamilies.add(familyKey);
    result.push(c);
  }

  const rawPool: CarTuple[] = [
    ...CARS_PART_1,
    ...CARS_PART_2,
    ...CARS_PART_3,
    ...CARS_PART_4,
    ...CARS_PART_5,
    ...CARS_PART_6,
  ];

  let seqIdx = 0;
  for (const t of rawPool) {
    const brand = t[0];
    const name = t[1];
    const familyKey = getModelFamilyKey(brand, name);
    if (usedFamilies.has(familyKey)) {
      continue;
    }
    const spec = expandCarTuple(t, seqIdx++);
    const nameKey = `${spec.brand} ${spec.name}`.toLowerCase();
    if (usedIds.has(spec.id) || usedNames.has(nameKey)) {
      continue;
    }
    usedIds.add(spec.id);
    usedNames.add(nameKey);
    usedFamilies.add(familyKey);
    result.push(spec);
  }

  return result;
}

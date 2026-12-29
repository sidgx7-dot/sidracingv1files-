import { CAR_ROSTER, CarSpec } from '../physics/carSpecs';

export interface BotRacer {
  id: string;
  name: string;
  car: CarSpec;
  colorIndex: number;
  laneOffset: number;
  posX: number;
  posY: number;
  posZ: number;
  headingRad: number;
  speedMs: number;
  dirX: number;
  dirZ: number;
  progressM: number;
  splineT: number;
  laps: number;
  isBoosting: boolean;
  skillFactor: number;
  bumpOffsetX: number;
  bumpVelX: number;
  baseTopMs: number;
  accel0100: number;
  lengthM: number;
  widthM: number;
}

const BOT_NAMES = [
  'V. Rossi',
  'M. Takahashi',
  'L. Moreau',
  'K. Lindqvist',
  'D. Alvarez',
  'S. Tanaka',
  'E. Novak',
  'R. Kowalski',
];

const INFINITE_SLOTS = [
  { x: -6.2, z: -2.0 },
  { x: 6.2, z: -2.0 },
  { x: -3.2, z: 8.5 },
  { x: 3.2, z: 8.5 },
  { x: 0.0, z: 18.0 },
];
const CIRCUIT_SLOTS = [
  { x: -3.4, z: 8.5 },
  { x: 3.4, z: 8.5 },
  { x: -3.4, z: 17.5 },
  { x: 3.4, z: 17.5 },
  { x: 0.0, z: 26.5 },
];

export function createBotGrid(
  playerCar: CarSpec,
  count: number,
  isInfinite: boolean,
  splinePoints: { x: number; z: number }[] = [],
  startHeading = 0,
  totalLengthM = 1600,
  startPos?: { x: number; z: number }
): BotRacer[] {
  const candidates: CarSpec[] = [];
  const fallbackPool: CarSpec[] = [];
  const band = Math.max(55, playerCar.topSpeedKmh * 0.22);
  const stride = Math.max(1, Math.floor(CAR_ROSTER.length / 450));

  for (let i = 0; i < CAR_ROSTER.length; i += i < 40 ? 1 : stride) {
    const c = CAR_ROSTER[i];
    if (c.id === playerCar.id) continue;
    fallbackPool.push(c);
    if (Math.abs(c.topSpeedKmh - playerCar.topSpeedKmh) <= band) {
      candidates.push(c);
    }
  }
  const pool = candidates.length >= count ? candidates : fallbackPool;

  const keyed = new Array<{ car: CarSpec; key: number }>(pool.length);
  for (let i = 0; i < pool.length; i++) {
    const a = pool[i];
    const h = Math.sin(a.maxHorsepower * 12.9898 + a.year * 78.233 + playerCar.mass) * 43758.5453;
    keyed[i] = { car: a, key: h - Math.floor(h) };
  }
  keyed.sort((a, b) => a.key - b.key);

  const bots: BotRacer[] = [];
  const slots = isInfinite ? INFINITE_SLOTS : CIRCUIT_SLOTS;
  const n = splinePoints.length;
  const safeLen = Math.max(100, totalLengthM);
  const invLen = 1 / safeLen;

  let startIdx = 0;
  if (!isInfinite && n > 4 && startPos) {
    let bestSq = Infinity;
    for (let k = 0; k < n; k++) {
      const dx = splinePoints[k].x - startPos.x;
      const dz = splinePoints[k].z - startPos.z;
      const sq = dx * dx + dz * dz;
      if (sq < bestSq) {
        bestSq = sq;
        startIdx = k;
      }
    }
  }

  for (let i = 0; i < count; i++) {
    const car = keyed[i % keyed.length].car;
    const slot = slots[i % slots.length];
    const laneOffset = slot.x;
    const rowBack = slot.z;

    let posX = laneOffset;
    let posZ = rowBack;
    let headingRad = startHeading;
    let dirX = -Math.sin(startHeading);
    let dirZ = -Math.cos(startHeading);
    let splineT = 0;

    if (!isInfinite && n > 4) {
      const idxOffset = Math.min(n - 2, Math.max(1, Math.round(rowBack * invLen * n)));
      const backIdx = (startIdx - idxOffset + n) % n;
      const nextIdx = (backIdx + 1) % n;
      const p0 = splinePoints[backIdx];
      const p1 = splinePoints[nextIdx];
      const dx = p1.x - p0.x;
      const dz = p1.z - p0.z;
      const invSeg = 1 / (Math.sqrt(dx * dx + dz * dz) || 1);
      const tx = dx * invSeg;
      const tz = dz * invSeg;
      posX = p0.x - tz * laneOffset;
      posZ = p0.z + tx * laneOffset;
      dirX = tx;
      dirZ = tz;
      headingRad = Math.atan2(-tx, -tz);
      splineT = backIdx / n;
    }

    bots.push({
      id: `bot-${i}`,
      name: BOT_NAMES[i % BOT_NAMES.length],
      car,
      colorIndex: i % car.colorPresets.length,
      laneOffset,
      posX,
      posY: 0,
      posZ,
      headingRad,
      speedMs: 0,
      dirX,
      dirZ,
      progressM: isInfinite ? Math.max(0, -rowBack) : splineT * safeLen,
      splineT,
      laps: 0,
      isBoosting: false,
      skillFactor: 0.9 + (i / Math.max(1, count - 1)) * 0.14,
      bumpOffsetX: 0,
      bumpVelX: 0,
      baseTopMs: car.topSpeedKmh / 3.6,
      accel0100: 27.78 / Math.max(1.6, car.zeroToHundredSec),
      lengthM: car.wheelbaseM * 1.62,
      widthM: car.trackWidthM * 1.06,
    });
  }

  return bots;
}

export function stepBots(
  bots: BotRacer[],
  dt: number,
  isInfinite: boolean,
  playerProgressM: number,
  splinePoints: { x: number; z: number }[] = [],
  totalLengthM = 1600,
  elapsedRaceS = 0
): void {
  const n = splinePoints.length;
  const safeTotalLen = Math.max(100, totalLengthM);
  const invTotalLen = 1 / safeTotalLen;
  const bumpVelDamp = Math.max(0, 1 - 5.5 * dt);
  const bumpOffDamp = Math.max(0, 1 - 1.8 * dt);
  const speedEase = Math.min(1, dt * 1.8);
  const laneEase = Math.min(1, dt * 3.5);
  const decelStep = 16 * dt;
  const canBoost = elapsedRaceS > 2.2;
  const phaseBase = elapsedRaceS * 0.55;
  const driftPhaseBase = elapsedRaceS * 0.4;
  const maxLat = isInfinite ? 7.2 : 4.2;

  for (let i = 0; i < bots.length; i++) {
    const bot = bots[i];
    const gapToPlayer = playerProgressM - bot.progressM;
    let catchupBoost = 1.0;
    if (!isInfinite) {
      catchupBoost = 1.0 + gapToPlayer * 0.0012;
      if (catchupBoost < 0.88) catchupBoost = 0.88;
      else if (catchupBoost > 1.12) catchupBoost = 1.12;
    }

    const isBoosting = canBoost && Math.sin(phaseBase + i * 2.1) > 0.72 && (isInfinite || gapToPlayer > 12);
    bot.isBoosting = isBoosting;

    const targetTopMs = bot.baseTopMs * bot.skillFactor * catchupBoost * (isBoosting ? 1.09 : 1.0);
    const speedRatio = bot.speedMs < targetTopMs ? bot.speedMs / Math.max(1, targetTopMs) : 1.0;
    const currentAccel = bot.accel0100 * (1.0 - speedRatio * speedRatio * 0.86) * (isBoosting ? 1.25 : 1.0);

    if (bot.bumpVelX > 0.01 || bot.bumpVelX < -0.01 || bot.bumpOffsetX > 0.01 || bot.bumpOffsetX < -0.01) {
      bot.bumpOffsetX += bot.bumpVelX * dt;
      bot.bumpVelX *= bumpVelDamp;
      bot.bumpOffsetX *= bumpOffDamp;
      const maxBump = Math.max(0.5, maxLat - Math.abs(bot.laneOffset));
      if (bot.bumpOffsetX > maxBump) bot.bumpOffsetX = maxBump;
      else if (bot.bumpOffsetX < -maxBump) bot.bumpOffsetX = -maxBump;
    }

    if (isInfinite) {
      if (bot.speedMs < targetTopMs) {
        const next = bot.speedMs + currentAccel * dt;
        bot.speedMs = next < targetTopMs ? next : targetTopMs;
      } else {
        bot.speedMs += (targetTopMs - bot.speedMs) * speedEase;
      }
      bot.posZ -= bot.speedMs * dt;
      const rawTargetX = bot.laneOffset + bot.bumpOffsetX + Math.sin(driftPhaseBase + i) * 0.35;
      const targetX = rawTargetX > maxLat ? maxLat : rawTargetX < -maxLat ? -maxLat : rawTargetX;
      bot.posX += (targetX - bot.posX) * laneEase;
      bot.headingRad = 0;
      bot.dirX = 0;
      bot.dirZ = -1;
      bot.progressM = bot.posZ < 0 ? -bot.posZ : 0;
    } else if (n > 4) {
      let cornerFactor = 0.88;
      if (gapToPlayer > -140 && gapToPlayer < 180) {
        const idxNow = ((bot.splineT * n) | 0) % n;
        const p0 = splinePoints[idxNow];
        const p1 = splinePoints[(idxNow + 4) % n];
        const p2 = splinePoints[(idxNow + 9) % n];
        const v1x = p1.x - p0.x;
        const v1z = p1.z - p0.z;
        const v2x = p2.x - p1.x;
        const v2z = p2.z - p1.z;
        const lSq = (v1x * v1x + v1z * v1z) * (v2x * v2x + v2z * v2z);
        const dot = lSq > 1e-6 ? Math.max(-1, Math.min(1, (v1x * v2x + v1z * v2z) / Math.sqrt(lSq))) : 1;
        const u = Math.max(0, (dot + 0.3) * 0.76923);
        const f = Math.sqrt(u) * (0.65 + 0.35 * u);
        cornerFactor = f > 0.42 ? f : 0.42;
      }
      const desiredSpeed = targetTopMs * cornerFactor;

      if (bot.speedMs < desiredSpeed) {
        const next = bot.speedMs + currentAccel * dt;
        bot.speedMs = next < desiredSpeed ? next : desiredSpeed;
      } else {
        const next = bot.speedMs - decelStep;
        bot.speedMs = next > desiredSpeed ? next : desiredSpeed;
      }

      const prevT = bot.splineT;
      let nextT = prevT + bot.speedMs * dt * invTotalLen;
      if (nextT >= 1) {
        nextT -= 1;
        bot.laps++;
      }
      bot.splineT = nextT;

      const segPos = nextT * n;
      const iFloor = segPos | 0;
      const i0 = iFloor % n;
      const i1 = (i0 + 1) % n;
      const i2 = (i0 + 2) % n;
      const frac = segPos - iFloor;
      const s0 = splinePoints[i0];
      const s1 = splinePoints[i1];
      const s2 = splinePoints[i2];
      const segDx = s1.x - s0.x;
      const segDz = s1.z - s0.z;
      const tx = s2.x - s0.x;
      const tz = s2.z - s0.z;
      const invSeg = 1 / (Math.sqrt(tx * tx + tz * tz) || 1);
      const ntx = tx * invSeg;
      const ntz = tz * invSeg;
      const rawLat = bot.laneOffset + bot.bumpOffsetX;
      const lat = rawLat > maxLat ? maxLat : rawLat < -maxLat ? -maxLat : rawLat;

      bot.posX = s0.x + segDx * frac - ntz * lat;
      bot.posZ = s0.z + segDz * frac + ntx * lat;
      bot.dirX = ntx;
      bot.dirZ = ntz;
      bot.headingRad = Math.atan2(-ntx, -ntz);
      bot.progressM = (bot.laps + nextT) * safeTotalLen;
    }
  }
}

export function computeStandingsRank(playerProgressM: number, rivalsProgressM: number[]): { position: number; total: number } {
  let ahead = 0;
  for (let i = 0; i < rivalsProgressM.length; i++) {
    if (rivalsProgressM[i] > playerProgressM) ahead++;
  }
  return { position: ahead + 1, total: rivalsProgressM.length + 1 };
}

import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';

const NATIVE_ROOT = path.resolve(process.cwd(), 'native');
const C_BIN_PATH = path.resolve(NATIVE_ROOT, 'build', 'telemetry_engine');
const CPP_BIN_PATH = path.resolve(NATIVE_ROOT, 'build', 'spatial_index');
const PY_SCRIPT_PATH = path.resolve(NATIVE_ROOT, 'race_analytics.py');

function isInsideNativeRoot(targetPath: string): boolean {
  const resolved = path.resolve(targetPath);
  return resolved.startsWith(NATIVE_ROOT + path.sep);
}

function clampFinite(raw: unknown, min: number, max: number, fallback: number): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export interface CTelemetryInput {
  speedKmh: number;
  massKg: number;
  dragCoeff: number;
  downforceCoeff: number;
  brakeDecelMs2: number;
}

export interface CTelemetryResult {
  engine: string;
  speedMs: number;
  kineticEnergyKJ: number;
  aeroDragN: number;
  dragPowerKW: number;
  downforceN: number;
  brakingDistM: number;
  gripLoadFactor: number;
}

export interface CppSpatialInput {
  trackLengthM: number;
  playerProgressM: number;
  speedKmh: number;
  rivalProgressM: number[];
}

export interface CppSpatialResult {
  engine: string;
  rank: number;
  totalRacers: number;
  progressPct: number;
  remainingM: number;
  nearestAheadM: number;
  nearestBehindM: number;
  inSlipstream: boolean;
}

export interface PythonAnalyticsInput {
  trackLengthM: number;
  lapTimeSec: number;
  speedKmh: number;
  boostRatio: number;
}

export interface PythonAnalyticsResult {
  engine: string;
  avgSpeedKmh: number;
  efficiencyScore: number;
  paceDeltaPct: number;
  boostUtilizationPct: number;
  consistencyScore: number;
  tier: string;
}

export function getNativeRuntimeStatus() {
  return {
    c: isInsideNativeRoot(C_BIN_PATH) && fs.existsSync(C_BIN_PATH),
    cpp: isInsideNativeRoot(CPP_BIN_PATH) && fs.existsSync(CPP_BIN_PATH),
    python: isInsideNativeRoot(PY_SCRIPT_PATH) && fs.existsSync(PY_SCRIPT_PATH),
    javascript: true,
    css: true,
    wasm: true,
    csharp: false,
    java: false,
  };
}

export function runCTelemetryEngine(input: CTelemetryInput): Promise<CTelemetryResult> {
  const speedKmh = clampFinite(input.speedKmh, 0, 750, 0);
  const massKg = clampFinite(input.massKg, 600, 4000, 1450);
  const dragCoeff = clampFinite(input.dragCoeff, 0.15, 2.5, 0.62);
  const downforceCoeff = clampFinite(input.downforceCoeff, 0, 4.0, 0.85);
  const brakeDecelMs2 = clampFinite(input.brakeDecelMs2, 3, 25, 11.5);

  const fallback = (): CTelemetryResult => {
    const speedMs = speedKmh / 3.6;
    const kineticEnergyKJ = (0.5 * massKg * speedMs * speedMs) / 1000;
    const aeroDragN = 0.5 * 1.225 * dragCoeff * speedMs * speedMs;
    const dragPowerKW = (aeroDragN * speedMs) / 1000;
    const downforceN = 0.5 * 1.225 * downforceCoeff * speedMs * speedMs;
    const brakingDistM = (speedMs * speedMs) / (2 * brakeDecelMs2);
    const weight = massKg * 9.81;
    return {
      engine: 'js-fallback',
      speedMs: Number(speedMs.toFixed(2)),
      kineticEnergyKJ: Number(kineticEnergyKJ.toFixed(2)),
      aeroDragN: Number(aeroDragN.toFixed(2)),
      dragPowerKW: Number(dragPowerKW.toFixed(2)),
      downforceN: Number(downforceN.toFixed(2)),
      brakingDistM: Number(brakingDistM.toFixed(2)),
      gripLoadFactor: Number(((weight + downforceN) / weight).toFixed(3)),
    };
  };

  if (!isInsideNativeRoot(C_BIN_PATH) || !fs.existsSync(C_BIN_PATH)) {
    return Promise.resolve(fallback());
  }

  return new Promise((resolve) => {
    execFile(
      C_BIN_PATH,
      [
        speedKmh.toString(),
        massKg.toString(),
        dragCoeff.toString(),
        downforceCoeff.toString(),
        brakeDecelMs2.toString(),
      ],
      { shell: false, timeout: 1500, maxBuffer: 65536 },
      (err, stdout) => {
        if (err) {
          resolve(fallback());
          return;
        }
        try {
          resolve(JSON.parse(stdout.trim()) as CTelemetryResult);
        } catch {
          resolve(fallback());
        }
      }
    );
  });
}

export function runCppSpatialIndex(input: CppSpatialInput): Promise<CppSpatialResult> {
  const trackLengthM = clampFinite(input.trackLengthM, 100, 2000000, 4000);
  const playerProgressM = clampFinite(input.playerProgressM, 0, 2000000, 0);
  const speedKmh = clampFinite(input.speedKmh, 0, 750, 0);
  const rivals = (Array.isArray(input.rivalProgressM) ? input.rivalProgressM : [])
    .slice(0, 32)
    .map((p) => clampFinite(p, 0, 2000000, 0));

  const fallback = (): CppSpatialResult => {
    let rank = 1;
    let nearestAheadM = -1;
    let nearestBehindM = -1;
    let inSlipstream = false;
    for (const r of rivals) {
      const delta = r - playerProgressM;
      if (delta > 0) {
        rank++;
        if (nearestAheadM < 0 || delta < nearestAheadM) nearestAheadM = delta;
        if (delta <= 32 && speedKmh >= 90) inSlipstream = true;
      } else if (delta < 0) {
        const behind = -delta;
        if (nearestBehindM < 0 || behind < nearestBehindM) nearestBehindM = behind;
      }
    }
    return {
      engine: 'js-fallback',
      rank,
      totalRacers: rivals.length + 1,
      progressPct: Number(Math.min(100, (playerProgressM / trackLengthM) * 100).toFixed(2)),
      remainingM: Number(Math.max(0, trackLengthM - playerProgressM).toFixed(2)),
      nearestAheadM: Number(nearestAheadM.toFixed(2)),
      nearestBehindM: Number(nearestBehindM.toFixed(2)),
      inSlipstream,
    };
  };

  if (!isInsideNativeRoot(CPP_BIN_PATH) || !fs.existsSync(CPP_BIN_PATH)) {
    return Promise.resolve(fallback());
  }

  return new Promise((resolve) => {
    execFile(
      CPP_BIN_PATH,
      [
        trackLengthM.toString(),
        playerProgressM.toString(),
        speedKmh.toString(),
        ...rivals.map((r) => r.toString()),
      ],
      { shell: false, timeout: 1500, maxBuffer: 65536 },
      (err, stdout) => {
        if (err) {
          resolve(fallback());
          return;
        }
        try {
          resolve(JSON.parse(stdout.trim()) as CppSpatialResult);
        } catch {
          resolve(fallback());
        }
      }
    );
  });
}

export function runPythonRaceAnalytics(input: PythonAnalyticsInput): Promise<PythonAnalyticsResult> {
  const safePayload = {
    trackLengthM: clampFinite(input.trackLengthM, 100, 2000000, 4000),
    lapTimeSec: clampFinite(input.lapTimeSec, 1, 3600, 60),
    speedKmh: clampFinite(input.speedKmh, 0, 750, 220),
    boostRatio: clampFinite(input.boostRatio, 0, 1, 0.2),
  };

  const fallback = (): PythonAnalyticsResult => {
    const avgSpeedKmh = (safePayload.trackLengthM / safePayload.lapTimeSec) * 3.6;
    const targetSpeed = Math.max(140, safePayload.speedKmh * 0.78);
    const ratio = Math.min(1.25, avgSpeedKmh / targetSpeed);
    const efficiencyScore = Number(Math.min(100, Math.max(0, ratio * 78 + safePayload.boostRatio * 22)).toFixed(1));
    const paceDeltaPct = Number(((ratio - 1) * 100).toFixed(2));
    const consistencyScore = Number(Math.min(100, Math.max(35, 100 - Math.abs(paceDeltaPct) * 1.4)).toFixed(1));
    const tier = efficiencyScore >= 92 ? 'S+' : efficiencyScore >= 82 ? 'S' : efficiencyScore >= 70 ? 'A' : efficiencyScore >= 56 ? 'B' : 'C';
    return {
      engine: 'js-fallback',
      avgSpeedKmh: Number(avgSpeedKmh.toFixed(2)),
      efficiencyScore,
      paceDeltaPct,
      boostUtilizationPct: Number((safePayload.boostRatio * 100).toFixed(1)),
      consistencyScore,
      tier,
    };
  };

  if (!isInsideNativeRoot(PY_SCRIPT_PATH) || !fs.existsSync(PY_SCRIPT_PATH)) {
    return Promise.resolve(fallback());
  }

  return new Promise((resolve) => {
    const child = execFile(
      'python3',
      ['-u', PY_SCRIPT_PATH],
      { shell: false, timeout: 1500, maxBuffer: 65536 },
      (err, stdout) => {
        if (err) {
          resolve(fallback());
          return;
        }
        try {
          resolve(JSON.parse(stdout.trim()) as PythonAnalyticsResult);
        } catch {
          resolve(fallback());
        }
      }
    );
    if (child.stdin) {
      child.stdin.on('error', () => {});
      child.stdin.end(JSON.stringify(safePayload));
    }
  });
}

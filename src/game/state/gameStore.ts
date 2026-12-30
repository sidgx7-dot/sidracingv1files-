import { CAR_ROSTER, CAR_BY_ID, CarSpec, CarColorPreset } from '../physics/carSpecs';
import { AssistSettings } from '../physics/vehiclePhysics';
import { LanguageCode } from '../i18n/translations';
import { wasmSimdKernel, WasmUserConfig } from '../physics/wasmSimdKernel';

export interface LapRecord {
  carId: string;
  trackId?: string;
  lapTimeMs: number;
  sector1Ms: number;
  sector2Ms: number;
  sector3Ms: number;
  topSpeedKmh: number;
  driftScore?: number;
  date: string;
}

export interface GameSettings {
  assists: AssistSettings;
  graphicsQuality: 'high' | 'balanced' | 'chromebook-eco';
  resolutionScale: number;
  cameraView: 'chase' | 'hood' | 'cockpit' | 'top-down' | 'orbital';
  touchControls: boolean;
  masterVolume: number;
  sfxVolume: number;
  engineVolume: number;
  radioEnabled: boolean;
  zenMode: boolean;
  wasmConfig?: WasmUserConfig;
  language: LanguageCode;
}

const STORAGE_KEYS = {
  SELECTED_CAR: 'apex_racing_selected_car',
  SELECTED_TRACK: 'apex_racing_selected_track',
  SELECTED_COLOR: 'apex_racing_selected_color',
  BEST_LAPS: 'apex_racing_best_laps',
  SETTINGS: 'apex_racing_settings',
};

export function loadSavedTrackId(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.SELECTED_TRACK);
    if (saved) return saved;
  } catch {
  }
  return 'speed-strip';
}

export function saveSelectedTrackId(trackId: string) {
  try {
    localStorage.setItem(STORAGE_KEYS.SELECTED_TRACK, trackId);
  } catch {
  }
}

export function loadSavedCarId(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.SELECTED_CAR);
    if (saved && CAR_BY_ID[saved]) {
      return saved;
    }
  } catch {
  }
  return CAR_ROSTER[0].id;
}

export function saveSelectedCarId(carId: string) {
  try {
    localStorage.setItem(STORAGE_KEYS.SELECTED_CAR, carId);
  } catch {
  }
}

export function loadSavedColorPreset(car: CarSpec): CarColorPreset {
  try {
    const saved = localStorage.getItem(`${STORAGE_KEYS.SELECTED_COLOR}_${car.id}`);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.bodyColor) return parsed;
    }
  } catch {
  }
  return car.colorPresets[0];
}

export function saveColorPreset(carId: string, preset: CarColorPreset) {
  try {
    localStorage.setItem(`${STORAGE_KEYS.SELECTED_COLOR}_${carId}`, JSON.stringify(preset));
  } catch {
  }
}

export function getRecordKey(trackId: string, carId: string): string {
  return `${trackId}__${carId}`;
}

export function loadBestLaps(): Record<string, LapRecord> {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.BEST_LAPS);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch {
  }
  return {};
}

export function loadBestLapFor(trackId: string, carId: string): LapRecord | undefined {
  const laps = loadBestLaps();
  const compositeKey = getRecordKey(trackId, carId);
  if (laps[compositeKey]) return laps[compositeKey];
  if (trackId === 'apex-gp' && laps[carId]) return laps[carId];
  return undefined;
}

export function loadBestLapsForTrack(trackId: string): Record<string, LapRecord> {
  const all = loadBestLaps();
  const result: Record<string, LapRecord> = {};
  for (const [key, rec] of Object.entries(all)) {
    if (key.startsWith(`${trackId}__`)) {
      result[rec.carId] = rec;
    } else if (trackId === 'apex-gp' && !key.includes('__')) {
      result[rec.carId] = rec;
    }
  }
  return result;
}

export function saveLapRecord(record: LapRecord): boolean {
  try {
    const laps = loadBestLaps();
    const trackId = record.trackId || 'apex-gp';
    const key = getRecordKey(trackId, record.carId);
    const existing = laps[key] || (trackId === 'apex-gp' ? laps[record.carId] : undefined);
    let isNewBest = false;
    if (!existing || record.lapTimeMs < existing.lapTimeMs) {
      laps[key] = { ...record, trackId };
      isNewBest = true;
      localStorage.setItem(STORAGE_KEYS.BEST_LAPS, JSON.stringify(laps));
    }
    return isNewBest;
  } catch {
    return false;
  }
}

export function mergeCloudBestLaps(records: LapRecord[]): number {
  if (!records.length) return 0;
  try {
    const laps = loadBestLaps();
    let merged = 0;
    for (const record of records) {
      if (!record.carId || !Number.isFinite(record.lapTimeMs) || record.lapTimeMs <= 0) continue;
      const trackId = record.trackId || 'apex-gp';
      const key = getRecordKey(trackId, record.carId);
      const existing = laps[key] || (trackId === 'apex-gp' ? laps[record.carId] : undefined);
      if (!existing || record.lapTimeMs < existing.lapTimeMs) {
        laps[key] = { ...record, trackId };
        merged++;
      }
    }
    if (merged > 0) {
      localStorage.setItem(STORAGE_KEYS.BEST_LAPS, JSON.stringify(laps));
    }
    return merged;
  } catch {
    return 0;
  }
}

export function loadGameSettings(): GameSettings {
  const isTouchDevice =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 850);

  const defaults: GameSettings = {
    assists: {
      absEnabled: true,
      tcsEnabled: true,
      espEnabled: true,
      steeringAssist: true,
      noDriftEasySteer: false,
      useWasmSimd: true,
      transmission: 'auto',
      speedUnit: 'kmh',
    },
    graphicsQuality: isTouchDevice ? 'balanced' : 'high',
    resolutionScale: isTouchDevice ? 1.0 : Math.min(1.25, Math.max(1.0, (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1)),
    cameraView: 'chase',
    touchControls: isTouchDevice,
    masterVolume: 0.8,
    sfxVolume: 0.8,
    engineVolume: 0.85,
    radioEnabled: true,
    zenMode: false,
    wasmConfig: wasmSimdKernel.getConfig(),
    language: 'en',
  };

  try {
    const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (saved) {
      const parsed = JSON.parse(saved);
      const rawScale = typeof parsed.resolutionScale === 'number' && Number.isFinite(parsed.resolutionScale)
        ? Math.max(0.25, Math.min(2.0, parsed.resolutionScale))
        : defaults.resolutionScale;
      return {
        ...defaults,
        ...parsed,
        resolutionScale: rawScale,
        radioEnabled: typeof parsed.radioEnabled === 'boolean' ? parsed.radioEnabled : true,
        zenMode: typeof parsed.zenMode === 'boolean' ? parsed.zenMode : false,
        wasmConfig: parsed.wasmConfig
          ? { ...wasmSimdKernel.getConfig(), ...parsed.wasmConfig }
          : wasmSimdKernel.getConfig(),
        assists: { ...defaults.assists, ...parsed.assists },
      };
    }
  } catch {
  }
  return defaults;
}

export function saveGameSettings(settings: GameSettings) {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
  }
}

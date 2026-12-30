import React from 'react';
import { CarSpec } from '../game/physics/carSpecs';
import { TrackSpec } from '../game/models/trackGenerator';
import { GameSettings } from '../game/state/gameStore';
import { getLanguageDir, getTranslations } from '../game/i18n/translations';
import { Play, RotateCcw, Home, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../game/audio/soundEffects';
import { ResolutionControl } from './ResolutionControl';
import { wasmSimdKernel, WasmHardwareTier } from '../game/physics/wasmSimdKernel';

interface PauseModalProps {
  car: CarSpec;
  track?: TrackSpec;
  settings: GameSettings;
  onUpdateSettings: (settings: GameSettings) => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnToGarage: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  car,
  track,
  settings,
  onUpdateSettings,
  onResume,
  onRestart,
  onReturnToGarage,
}) => {
  const t = getTranslations(settings.language);
  const dir = getLanguageDir(settings.language);
  return (
    <div dir={dir} className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4 select-none">
      <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl flex flex-col gap-6 text-white animate-in fade-in zoom-in-95 duration-150">
        <div className="text-center">
          <span className="text-[10px] font-bold tracking-widest text-red-500 uppercase">SID RACING · {t.pausedTitle}</span>
          <h2 className="text-3xl font-black italic tracking-wide text-white drop-shadow mt-0.5">
            {t.pausedTitle}
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            {car.name} {track ? `· ${track.name}` : `· ${car.category}`}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 bg-zinc-900/60 p-4 rounded-2xl border border-zinc-800/80 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-zinc-300 font-medium">{t.audioVolume}</span>
            <button
              onClick={() => {
                const muted = !soundEngine.isMuted();
                soundEngine.setMuted(muted);
                onUpdateSettings({ ...settings, masterVolume: muted ? 0 : 0.8 });
              }}
              className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition cursor-pointer"
            >
              {soundEngine.isMuted() ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-zinc-300 font-medium">{t.speedUnits}</span>
            <div className="flex gap-1.5">
              <button
                onClick={() => onUpdateSettings({ ...settings, assists: { ...settings.assists, speedUnit: 'kmh' } })}
                className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${settings.assists.speedUnit === 'kmh' ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-400'}`}
              >
                km/h
              </button>
              <button
                onClick={() => onUpdateSettings({ ...settings, assists: { ...settings.assists, speedUnit: 'mph' } })}
                className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${settings.assists.speedUnit === 'mph' ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-400'}`}
              >
                mph
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-emerald-300 font-medium">{t.easySteer}</span>
            <button
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  assists: {
                    ...settings.assists,
                    noDriftEasySteer: settings.assists.noDriftEasySteer === false,
                  },
                })
              }
              className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                settings.assists.noDriftEasySteer !== false
                  ? 'bg-emerald-600 text-white'
                  : 'bg-zinc-800 text-zinc-400'
              }`}
            >
              {settings.assists.noDriftEasySteer !== false ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-zinc-300 font-medium">{t.qualityMode}</span>
            <select
              value={settings.graphicsQuality}
              onChange={(e) => onUpdateSettings({ ...settings, graphicsQuality: e.target.value as GameSettings['graphicsQuality'] })}
              className="bg-zinc-800 border border-zinc-700 text-white text-xs rounded px-2 py-1 font-semibold"
            >
              <option value="high">{t.qualityHigh}</option>
              <option value="balanced">{t.qualityBalanced}</option>
              <option value="chromebook-eco">{t.qualityEco}</option>
            </select>
          </div>

          <ResolutionControl
            compact
            value={settings.resolutionScale}
            onChange={(resolutionScale) => onUpdateSettings({ ...settings, resolutionScale })}
          />

          <div className="flex items-center justify-between">
            <span className="text-zinc-300 font-medium">Camera View</span>
            <select
              data-testid="pause-camera-select"
              value={settings.cameraView === 'orbital' ? 'chase' : settings.cameraView}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  cameraView: e.target.value as GameSettings['cameraView'],
                })
              }
              className="bg-zinc-800 border border-zinc-700 text-white text-xs rounded px-2 py-1 font-semibold"
            >
              <option value="chase">Chase</option>
              <option value="hood">Hood</option>
              <option value="cockpit">Cockpit</option>
              <option value="top-down">Top-Down</option>
            </select>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-emerald-300 font-medium">Zen Mode</span>
            <button
              type="button"
              data-testid="pause-zen-toggle"
              onClick={() => onUpdateSettings({ ...settings, zenMode: !settings.zenMode })}
              className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                settings.zenMode ? 'bg-emerald-600 text-white' : 'bg-zinc-800 text-zinc-400'
              }`}
            >
              {settings.zenMode ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sky-300 font-medium">WASM Tier</span>
            <select
              data-testid="pause-wasm-tier"
              value={settings.wasmConfig?.tierOverride || 'auto'}
              onChange={(e) => {
                const tier = e.target.value as 'auto' | WasmHardwareTier;
                if (tier === 'auto') {
                  wasmSimdKernel.resetToAuto();
                } else {
                  const presetPages: Record<WasmHardwareTier, number> = { low: 8, balanced: 32, high: 96, ultra: 256 };
                  const presetBatch: Record<WasmHardwareTier, number> = { low: 128, balanced: 512, high: 2048, ultra: 8192 };
                  wasmSimdKernel.reconfigure({
                    ...(settings.wasmConfig || wasmSimdKernel.getConfig()),
                    tierOverride: tier,
                    maxPages: presetPages[tier],
                    batchCapacity: presetBatch[tier],
                  });
                }
                onUpdateSettings({ ...settings, wasmConfig: wasmSimdKernel.getConfig() });
              }}
              className="bg-zinc-800 border border-zinc-700 text-white text-xs rounded px-2 py-1 font-semibold"
            >
              <option value="auto">Auto</option>
              <option value="low">Low</option>
              <option value="balanced">Balanced</option>
              <option value="high">High</option>
              <option value="ultra">Ultra</option>
            </select>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-zinc-300 font-medium">Radio</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                data-testid="pause-radio-on"
                onClick={() => onUpdateSettings({ ...settings, radioEnabled: true })}
                className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                  settings.radioEnabled ? 'bg-emerald-600 text-white' : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                Radio
              </button>
              <button
                type="button"
                data-testid="pause-radio-off"
                onClick={() => onUpdateSettings({ ...settings, radioEnabled: false })}
                className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                  !settings.radioEnabled ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                No Radio
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            onClick={onResume}
            className="w-full py-3.5 rounded-xl bg-red-600 hover:bg-red-500 active:bg-red-700 text-white font-black text-base uppercase italic tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-red-600/30 transition cursor-pointer"
          >
            <Play className="w-5 h-5 fill-white" />
            <span>{t.resume}</span>
          </button>

          <button
            onClick={onRestart}
            className="w-full py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-amber-400" />
            <span>{t.restartLap}</span>
          </button>

          <button
            onClick={onReturnToGarage}
            className="w-full py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Home className="w-4 h-4 text-sky-400" />
            <span>{t.changeCarTrack}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

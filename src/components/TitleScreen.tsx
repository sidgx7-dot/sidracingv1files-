import React, { useState, useEffect } from 'react';
import { CAR_ROSTER, CarSpec, CarColorPreset } from '../game/physics/carSpecs';
import { TRACK_ROSTER, TrackSpec } from '../game/models/trackGenerator';
import {
  GameSettings,
  loadBestLapFor,
  loadBestLapsForTrack,
  saveSelectedCarId,
  saveSelectedTrackId,
  saveColorPreset,
} from '../game/state/gameStore';
import { soundEngine } from '../game/audio/soundEffects';
import { ResolutionControl } from './ResolutionControl';
import { User, CloudLeaderboardEntry, fetchCloudLeaderboard } from '../game/network/firebase';
import {
  LANGUAGE_OPTIONS,
  LanguageCode,
  getLanguageDir,
  getTranslations,
} from '../game/i18n/translations';
import { wasmSimdKernel } from '../game/physics/wasmSimdKernel';
import { fetchRealCarPhotoUrl, renderCarStudioPortrait } from '../game/models/carPhotoRenderer';
import {
  Gauge,
  Zap,
  Wind,
  Shield,
  Settings2,
  Trophy,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  Play,
  MapPin,
  Route,
  Globe,
  Bot,
  LayoutGrid,
  Shuffle,
  Cpu,
  Languages,
  CloudCheck,
  LogOut,
} from 'lucide-react';
import { GarageBrowserModal } from './GarageBrowserModal';
import { OnlineLobbyModal } from './OnlineLobbyModal';
import { TrackBrowserModal } from './TrackBrowserModal';

interface TitleScreenProps {
  selectedCar: CarSpec;
  selectedColor: CarColorPreset;
  selectedTrack: TrackSpec;
  botsEnabled: boolean;
  onToggleBots: () => void;
  playerName: string;
  onChangePlayerName: (name: string) => void;
  onSelectCar: (car: CarSpec) => void;
  onSelectColor: (color: CarColorPreset) => void;
  onSelectTrack: (track: TrackSpec) => void;
  onStartGame: () => void;
  onOnlineRaceStarted: (trackId: string, startTimeMs: number) => void;
  settings: GameSettings;
  onUpdateSettings: (settings: GameSettings) => void;
  user?: User | null;
  authError?: string | null;
  onSignIn?: () => void;
  onSignOut?: () => void;
  cloudSyncedLabel?: string | null;
}

const DIFFICULTY_STYLES: Record<TrackSpec['difficulty'], string> = {
  Beginner: 'bg-emerald-950/90 text-emerald-300 border-emerald-700/60',
  Intermediate: 'bg-sky-950/90 text-sky-300 border-sky-700/60',
  Technical: 'bg-amber-950/90 text-amber-300 border-amber-700/60',
  'High-Speed': 'bg-red-950/90 text-red-300 border-red-700/60',
};

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedCar,
  selectedColor,
  selectedTrack,
  botsEnabled,
  onToggleBots,
  playerName,
  onChangePlayerName,
  onSelectCar,
  onSelectColor,
  onSelectTrack,
  onStartGame,
  onOnlineRaceStarted,
  settings,
  onUpdateSettings,
  user,
  authError,
  onSignIn,
  onSignOut,
  cloudSyncedLabel,
}) => {
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showGarageBrowser, setShowGarageBrowser] = useState(false);
  const [showTrackBrowser, setShowTrackBrowser] = useState(false);
  const [showOnlineLobby, setShowOnlineLobby] = useState(false);
  const [leaderboardTrackId, setLeaderboardTrackId] = useState(selectedTrack.id);
  const [leaderboardTab, setLeaderboardTab] = useState<'global' | 'local'>('global');
  const [cloudEntries, setCloudEntries] = useState<CloudLeaderboardEntry[]>([]);
  const [loadingCloudBoard, setLoadingCloudBoard] = useState(false);
  const [previewStudioUrl, setPreviewStudioUrl] = useState<string | null>(() =>
    renderCarStudioPortrait(selectedCar, selectedColor)
  );
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);

  const t = getTranslations(settings.language);
  const dir = getLanguageDir(settings.language);
  const kernelStatus = wasmSimdKernel.getStatus();

  useEffect(() => {
    if (!showLeaderboard || leaderboardTab !== 'global') return;
    let active = true;
    setLoadingCloudBoard(true);
    fetchCloudLeaderboard(leaderboardTrackId)
      .then((rows) => {
        if (active) setCloudEntries(rows);
      })
      .finally(() => {
        if (active) setLoadingCloudBoard(false);
      });
    return () => {
      active = false;
    };
  }, [showLeaderboard, leaderboardTab, leaderboardTrackId]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setPreviewStudioUrl(renderCarStudioPortrait(selectedCar, selectedColor));
    setPreviewPhotoUrl(null);
    fetchRealCarPhotoUrl(selectedCar, controller.signal).then((url) => {
      if (active && url) setPreviewPhotoUrl(url);
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [selectedCar, selectedColor]);

  const currentBest = loadBestLapFor(selectedTrack.id, selectedCar.id);
  const leaderboardLaps = loadBestLapsForTrack(leaderboardTrackId);

  const carIndex = CAR_ROSTER.findIndex((c) => c.id === selectedCar.id);
  const trackIndex = TRACK_ROSTER.findIndex((t) => t.id === selectedTrack.id);

  const handlePrevCar = () => {
    const prevIdx = (carIndex - 1 + CAR_ROSTER.length) % CAR_ROSTER.length;
    const newCar = CAR_ROSTER[prevIdx];
    onSelectCar(newCar);
    saveSelectedCarId(newCar.id);
    onSelectColor(newCar.colorPresets[0]);
    saveColorPreset(newCar.id, newCar.colorPresets[0]);
    soundEngine.playGearShift();
  };

  const handleNextCar = () => {
    const nextIdx = (carIndex + 1) % CAR_ROSTER.length;
    const newCar = CAR_ROSTER[nextIdx];
    onSelectCar(newCar);
    saveSelectedCarId(newCar.id);
    onSelectColor(newCar.colorPresets[0]);
    saveColorPreset(newCar.id, newCar.colorPresets[0]);
    soundEngine.playGearShift();
  };

  const handlePrevTrack = () => {
    const prevIdx = (trackIndex - 1 + TRACK_ROSTER.length) % TRACK_ROSTER.length;
    const newTrack = TRACK_ROSTER[prevIdx];
    onSelectTrack(newTrack);
    saveSelectedTrackId(newTrack.id);
    soundEngine.playGearShift();
  };

  const handleNextTrack = () => {
    const nextIdx = (trackIndex + 1) % TRACK_ROSTER.length;
    const newTrack = TRACK_ROSTER[nextIdx];
    onSelectTrack(newTrack);
    saveSelectedTrackId(newTrack.id);
    soundEngine.playGearShift();
  };

  const handleRandomCombo = () => {
    const randCar = CAR_ROSTER[Math.floor(Math.random() * CAR_ROSTER.length)];
    const randTrack = TRACK_ROSTER[Math.floor(Math.random() * TRACK_ROSTER.length)];
    const randPreset =
      randCar.colorPresets[Math.floor(Math.random() * randCar.colorPresets.length)] || randCar.colorPresets[0];
    onSelectCar(randCar);
    saveSelectedCarId(randCar.id);
    onSelectColor(randPreset);
    saveColorPreset(randCar.id, randPreset);
    onSelectTrack(randTrack);
    saveSelectedTrackId(randTrack.id);
    soundEngine.playGearShift();
  };

  const formatLapTime = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const millis = Math.floor(ms % 1000);
    return `${mins}:${secs.toString().padStart(2, '0')}.${millis.toString().padStart(3, '0')}`;
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showSettingsModal || showLeaderboard || showGarageBrowser || showTrackBrowser || showOnlineLobby) return;

      if (e.key === 'ArrowLeft') {
        handlePrevCar();
      } else if (e.key === 'ArrowRight') {
        handleNextCar();
      } else if (e.key === 'ArrowUp') {
        handlePrevTrack();
      } else if (e.key === 'ArrowDown') {
        handleNextTrack();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStartGame();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    carIndex,
    trackIndex,
    showSettingsModal,
    showLeaderboard,
    showGarageBrowser,
    showTrackBrowser,
    showOnlineLobby,
    onStartGame,
  ]);

  return (
    <div dir={dir} className="absolute inset-0 z-20 flex flex-col justify-between pointer-events-none select-none text-white overflow-y-auto">
      <div className="pointer-events-auto p-4 md:p-6 flex items-center justify-between bg-gradient-to-b from-zinc-950/90 via-zinc-950/65 to-transparent">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-red-600 via-red-600 to-amber-500 flex items-center justify-center shadow-lg shadow-red-600/40 border border-red-400/50">
            <svg viewBox="0 0 24 24" className="w-6 h-6 fill-white">
              <path d="M4 17l4.5-10h7l-1.5 3H10l-1.2 2.5h5.7L12 19H5l.8-2H4zm11.5-10H20l-4.5 10h-3l3-10z" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1
                className="text-2xl md:text-3xl font-black italic tracking-wider text-white uppercase drop-shadow"
                data-testid="brand-title"
              >
                SID <span className="text-red-500">RACING</span>
              </h1>
              <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded bg-red-950/90 border border-red-700/70 text-red-300">
                {CAR_ROSTER.length} {t.carsMapsBadge}
              </span>
              <span
                className="hidden sm:inline-flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-emerald-950/90 border border-emerald-700/60 text-emerald-300"
                data-testid="wasm-status-badge"
              >
                <Cpu className="w-3 h-3" />
                {kernelStatus.wasmActive ? `WASM + SIMD64` : `SIMD64`}
              </span>
            </div>
            <p className="text-xs text-zinc-200/90 font-medium drop-shadow-sm">
              {t.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
          {user ? (
            <div className="flex items-center gap-1.5 bg-zinc-900/95 border border-emerald-500/50 rounded-lg px-2 py-1.5 text-xs text-zinc-100 shadow-lg">
              {user.photoURL ? (
                <img src={user.photoURL} alt="" className="w-4 h-4 rounded-full" referrerPolicy="no-referrer" />
              ) : (
                <CloudCheck className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span className="hidden sm:inline font-bold truncate max-w-[96px]">
                {user.displayName || user.email || 'Player'}
              </span>
              {cloudSyncedLabel && (
                <span className="hidden md:inline text-[9px] font-bold uppercase text-emerald-400 px-1 py-0.5 rounded bg-emerald-950/90 border border-emerald-700/60">
                  {cloudSyncedLabel}
                </span>
              )}
              <button
                onClick={onSignOut}
                title={t.signOut}
                aria-label={t.signOut}
                className="text-red-400 hover:text-red-300 font-bold ml-0.5 cursor-pointer flex items-center"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={onSignIn}
              data-testid="google-signin-btn"
              className="px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center gap-1.5 transition shadow-lg cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{t.signInGoogle}</span>
            </button>
          )}
          {authError && !user && (
            <span className="text-[10px] text-red-300 bg-red-950/80 border border-red-700/60 px-2 py-1 rounded-md max-w-[180px] truncate">
              {authError}
            </span>
          )}

          <div className="flex items-center gap-1.5 bg-zinc-900/90 border border-zinc-700/80 rounded-lg px-2 py-1.5 text-xs">
            <Languages className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <select
              value={settings.language || 'en'}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  language: e.target.value as LanguageCode,
                })
              }
              aria-label={t.languageLabel}
              data-testid="language-select"
              className="bg-transparent text-zinc-100 font-semibold text-xs focus:outline-none cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((lang) => (
                <option key={lang.code} value={lang.code} className="bg-zinc-900 text-white">
                  {lang.nativeName}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleRandomCombo}
            className="p-2.5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 hover:text-white transition cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
            title={t.randomize}
            aria-label={t.randomize}
            data-testid="random-combo-btn"
          >
            <Shuffle className="w-4 h-4 text-red-400" />
            <span className="hidden md:inline">{t.randomize}</span>
          </button>

          <button
            onClick={() => {
              const muted = !soundEngine.isMuted();
              soundEngine.setMuted(muted);
              onUpdateSettings({ ...settings, masterVolume: muted ? 0 : 0.8 });
            }}
            className="p-2.5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-300 hover:text-white transition cursor-pointer"
            title="Toggle Sound [M]"
            aria-label="Toggle Sound"
          >
            {settings.masterVolume === 0 ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>

          <button
            onClick={() => {
              setLeaderboardTrackId(selectedTrack.id);
              setShowLeaderboard(!showLeaderboard);
            }}
            className="p-2.5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-300 hover:text-white transition cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
            aria-label={t.records}
          >
            <Trophy className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">{t.records}</span>
          </button>

          <button
            onClick={() => setShowSettingsModal(true)}
            className="p-2.5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-300 hover:text-white transition cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
            aria-label={t.settings}
          >
            <Settings2 className="w-4 h-4" />
            <span className="hidden sm:inline">{t.settings}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 px-4 md:px-6 py-2">
        <div className="pointer-events-auto w-full lg:w-[390px] flex flex-col gap-2.5">
          <div className="flex items-center justify-between bg-zinc-950/90 p-3.5 rounded-xl border border-zinc-800 shadow-2xl">
            <button
              onClick={handlePrevCar}
              className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 transition cursor-pointer"
              aria-label="Previous Car"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="text-center flex-1 px-2">
              <span className="text-[10px] font-bold tracking-widest text-red-500 uppercase">
                {selectedCar.year} {selectedCar.brand} · {selectedCar.category}
              </span>
              <h2 className="text-xl md:text-2xl font-black italic tracking-wide text-white leading-tight">
                {selectedCar.name}
              </h2>
              <p className="text-[11px] text-zinc-400 line-clamp-1">{selectedCar.tagline}</p>
            </div>

            <button
              onClick={handleNextCar}
              className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 transition cursor-pointer"
              aria-label="Next Car"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="bg-zinc-950/90 p-3.5 rounded-xl border border-zinc-800 shadow-2xl flex flex-col gap-2.5">
            {(previewPhotoUrl || previewStudioUrl) && (
              <div className="relative w-full h-24 rounded-lg overflow-hidden bg-zinc-900 border border-zinc-800">
                {previewStudioUrl && (
                  <img
                    src={previewStudioUrl}
                    alt={`${selectedCar.brand} ${selectedCar.name}`}
                    className="w-full h-full object-cover"
                  />
                )}
                {previewPhotoUrl && (
                  <img
                    src={previewPhotoUrl}
                    alt={`${selectedCar.year} ${selectedCar.brand} ${selectedCar.name}`}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                )}
                <span className="absolute top-1.5 left-2 text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-black/75 border border-zinc-700 text-zinc-200">
                  {previewPhotoUrl ? 'REAL CAR PHOTO' : '3D STUDIO'}
                </span>
              </div>
            )}

            <div className="grid grid-cols-4 gap-1.5 text-center">
              <div className="p-2 rounded-lg bg-zinc-900/80 border border-zinc-800">
                <div className="flex items-center justify-center gap-0.5 text-[9px] text-zinc-400 uppercase font-semibold">
                  <Gauge className="w-3 h-3 text-red-400" /> {t.top}
                </div>
                <div className="text-xs font-black text-white tabular-nums mt-0.5">
                  {settings.assists.speedUnit === 'kmh'
                    ? `${selectedCar.topSpeedKmh}`
                    : `${Math.round(selectedCar.topSpeedKmh * 0.621371)}`}
                </div>
                <div className="text-[9px] text-zinc-500 uppercase">{settings.assists.speedUnit}</div>
              </div>

              <div className="p-2 rounded-lg bg-zinc-900/80 border border-zinc-800">
                <div className="flex items-center justify-center gap-0.5 text-[9px] text-zinc-400 uppercase font-semibold">
                  <Zap className="w-3 h-3 text-amber-400" /> {t.hp}
                </div>
                <div className="text-xs font-black text-white tabular-nums mt-0.5">{selectedCar.maxHorsepower}</div>
                <div className="text-[9px] text-zinc-500">{selectedCar.maxTorqueNm} Nm</div>
              </div>

              <div className="p-2 rounded-lg bg-zinc-900/80 border border-zinc-800">
                <div className="flex items-center justify-center gap-0.5 text-[9px] text-zinc-400 uppercase font-semibold">
                  <Wind className="w-3 h-3 text-sky-400" /> {t.zeroTo100}
                </div>
                <div className="text-xs font-black text-white tabular-nums mt-0.5">
                  {selectedCar.zeroToHundredSec.toFixed(selectedCar.zeroToHundredSec < 2 ? 2 : 1)}s
                </div>
                <div className="text-[9px] text-zinc-500">Cd {selectedCar.dragCoefficient}</div>
              </div>

              <div className="p-2 rounded-lg bg-zinc-900/80 border border-zinc-800">
                <div className="flex items-center justify-center gap-0.5 text-[9px] text-zinc-400 uppercase font-semibold">
                  <Shield className="w-3 h-3 text-emerald-400" /> {t.drive}
                </div>
                <div className="text-xs font-black text-white mt-0.5">{selectedCar.drivetrain}</div>
                <div className="text-[9px] text-zinc-500">{selectedCar.mass} kg</div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <span className="text-[11px] text-zinc-400 font-semibold uppercase tracking-wider">{t.paint}</span>
              <div className="flex items-center gap-2">
                {selectedCar.colorPresets.map((preset) => (
                  <button
                    key={preset.name}
                    onClick={() => {
                      onSelectColor(preset);
                      saveColorPreset(selectedCar.id, preset);
                    }}
                    className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                      selectedColor.name === preset.name
                        ? 'scale-110 border-white ring-2 ring-red-500'
                        : 'border-zinc-700 hover:scale-105'
                    }`}
                    style={{ backgroundColor: preset.bodyColor }}
                    title={`${preset.name} (${preset.finish})`}
                    aria-label={preset.name}
                  />
                ))}
              </div>
            </div>

            <button
              onClick={() => setShowGarageBrowser(true)}
              className="w-full py-2 px-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold uppercase tracking-wider text-zinc-100 flex items-center justify-center gap-1.5 cursor-pointer transition"
              data-testid="browse-cars-btn"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-red-400" />
              {t.browseAllCars} ({CAR_ROSTER.length})
            </button>
          </div>
        </div>

        <div className="pointer-events-auto w-full lg:w-[320px] flex flex-col gap-2.5">
          <div className="bg-zinc-950/90 p-3.5 rounded-xl border border-zinc-800 shadow-2xl flex flex-col gap-2.5">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-1.5">
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                <Route className="w-3.5 h-3.5 text-sky-400" /> {t.selectCircuit}
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${DIFFICULTY_STYLES[selectedTrack.difficulty]}`}>
                {selectedTrack.difficulty}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                onClick={handlePrevTrack}
                className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 transition cursor-pointer"
                aria-label="Previous Track"
                data-testid="prev-track-btn"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="text-center flex-1">
                <h3
                  className="text-base font-black italic tracking-wide text-white leading-tight"
                  data-testid="selected-track-name"
                >
                  {selectedTrack.name}
                </h3>
                <p className="text-[11px] text-zinc-400 flex items-center justify-center gap-1 mt-0.5">
                  <MapPin className="w-3 h-3 text-red-400" /> {selectedTrack.location}
                </p>
              </div>

              <button
                onClick={handleNextTrack}
                className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 transition cursor-pointer"
                aria-label="Next Track"
                data-testid="next-track-btn"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1">
              {TRACK_ROSTER.slice(0, 6).map((track) => (
                <button
                  key={track.id}
                  onClick={() => {
                    onSelectTrack(track);
                    saveSelectedTrackId(track.id);
                    soundEngine.playGearShift();
                  }}
                  className={`py-1 px-1 rounded-md text-[9px] font-bold transition cursor-pointer border truncate ${
                    track.id === selectedTrack.id
                      ? 'bg-red-600 border-red-400 text-white'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                  title={track.name}
                  data-testid={`track-select-${track.id}`}
                >
                  {track.isFreeDrive ? 'VICE CITY' : track.isInfinite ? '∞ STRIP' : track.id.split('-')[0].toUpperCase()}
                </button>
              ))}
            </div>

            <p className="text-[11px] text-zinc-400 text-center line-clamp-2">{selectedTrack.tagline}</p>

            <div className="grid grid-cols-2 gap-2 text-center text-xs bg-zinc-900/70 border border-zinc-800 rounded-lg p-2">
              <div>
                <div className="text-[9px] uppercase text-zinc-500 font-bold">{t.length}</div>
                <div className="font-mono font-bold text-zinc-100">
                  {selectedTrack.isFreeDrive ? 'OPEN CITY' : selectedTrack.isInfinite ? t.infinite : `${(selectedTrack.lengthM / 1000).toFixed(2)} km`}
                </div>
              </div>
              <div>
                <div className="text-[9px] uppercase text-zinc-500 font-bold">{t.turns}</div>
                <div className="font-mono font-bold text-zinc-100">
                  {selectedTrack.isFreeDrive ? 'FREE DRIVE' : selectedTrack.isInfinite ? t.straight : selectedTrack.turns}
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowTrackBrowser(true)}
              className="w-full py-2 px-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold uppercase tracking-wider text-zinc-100 flex items-center justify-center gap-1.5 cursor-pointer transition"
              data-testid="browse-tracks-btn"
            >
              <Route className="w-3.5 h-3.5 text-sky-400" />
              {t.browseAllMaps}
            </button>

            {currentBest && (
              <div className="flex items-center justify-between text-xs bg-emerald-950/50 border border-emerald-800/60 px-3 py-1.5 rounded-lg text-emerald-300">
                <span className="flex items-center gap-1 font-semibold">
                  <Trophy className="w-3.5 h-3.5 text-amber-400" /> {t.bestLap}
                </span>
                <span className="font-mono font-bold tabular-nums">{formatLapTime(currentBest.lapTimeMs)}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="pointer-events-auto p-4 md:p-6 flex flex-col lg:flex-row items-center justify-between gap-3 bg-gradient-to-t from-black/90 via-black/55 to-transparent">
        <div className="text-xs text-zinc-300 font-medium text-center lg:text-left">
          {t.controlsHint}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 w-full lg:w-auto">
          <button
            onClick={onToggleBots}
            className={`px-4 py-3 rounded-xl border font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition ${
              botsEnabled
                ? 'bg-amber-500/20 border-amber-400/70 text-amber-300 hover:bg-amber-500/30'
                : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-white'
            }`}
            data-testid="toggle-bots-btn"
          >
            <Bot className="w-4 h-4" />
            <span>{botsEnabled ? t.vsBots : t.soloRun}</span>
          </button>

          <button
            onClick={() => setShowOnlineLobby(true)}
            className="px-5 py-3 rounded-xl bg-sky-600 hover:bg-sky-500 border border-sky-400/60 text-white font-black text-sm uppercase italic tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-sky-600/30 transition cursor-pointer"
            data-testid="open-online-lobby-btn"
          >
            <Globe className="w-4 h-4" />
            <span>{t.raceOnline}</span>
          </button>

          <button
            data-start="true"
            onClick={onStartGame}
            className="px-8 py-3 rounded-xl bg-red-600 hover:bg-red-500 active:bg-red-700 text-white font-black text-base uppercase italic tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-red-600/40 transition-all transform hover:-translate-y-0.5 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-white" />
            <span>{t.startRacing}</span>
          </button>
        </div>
      </div>

      {showGarageBrowser && (
        <GarageBrowserModal
          selectedCar={selectedCar}
          speedUnit={settings.assists.speedUnit}
          t={t}
          onSelect={(car) => {
            onSelectCar(car);
            saveSelectedCarId(car.id);
            onSelectColor(car.colorPresets[0]);
            saveColorPreset(car.id, car.colorPresets[0]);
            soundEngine.playGearShift();
          }}
          onClose={() => setShowGarageBrowser(false)}
        />
      )}

      {showTrackBrowser && (
        <TrackBrowserModal
          selectedTrack={selectedTrack}
          t={t}
          onSelect={(track) => {
            onSelectTrack(track);
            saveSelectedTrackId(track.id);
            soundEngine.playGearShift();
          }}
          onClose={() => setShowTrackBrowser(false)}
        />
      )}

      {showOnlineLobby && (
        <OnlineLobbyModal
          selectedCar={selectedCar}
          selectedColor={selectedColor}
          selectedTrack={selectedTrack}
          playerName={playerName}
          user={user}
          t={t}
          onChangePlayerName={onChangePlayerName}
          onClose={() => setShowOnlineLobby(false)}
          onRaceStarted={(trackId, startTimeMs) => {
            setShowOnlineLobby(false);
            onOnlineRaceStarted(trackId, startTimeMs);
          }}
        />
      )}

      {showSettingsModal && (
        <div className="fixed inset-0 z-30 pointer-events-auto flex items-center justify-center bg-black/75 p-4">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 max-w-md w-full shadow-2xl flex flex-col gap-4 text-white max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Settings2 className="w-5 h-5 text-red-500" /> {t.settingsTitle}
              </h3>
              <button
                onClick={() => setShowSettingsModal(false)}
                className="text-zinc-400 hover:text-white text-sm font-bold px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between p-2 rounded-lg bg-zinc-900 border border-zinc-800">
                <span>{t.languageLabel}</span>
                <select
                  value={settings.language || 'en'}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      language: e.target.value as LanguageCode,
                    })
                  }
                  className="bg-zinc-800 border border-zinc-700 text-white text-xs rounded px-2 py-1 font-semibold"
                >
                  {LANGUAGE_OPTIONS.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.nativeName} ({lang.label})
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-2.5 rounded-xl bg-zinc-900 border border-sky-700/60 flex flex-col gap-2.5">
                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <span className="font-semibold text-sky-300">{t.wasmPhysicsLabel}</span>
                    <div className="text-[10px] text-zinc-400 font-mono">
                      {kernelStatus.wasmActive
                        ? `WASM ${kernelStatus.wasmBytes}B · ${kernelStatus.maxPages}p · ${kernelStatus.batchCapacity} cars · ${kernelStatus.maxMemoryMB} MB (${kernelStatus.hardwareTier.toUpperCase()})`
                        : `SoA SIMD64 · ${kernelStatus.batchCapacity} cars (${kernelStatus.hardwareTier.toUpperCase()})`}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.assists.useWasmSimd !== false}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        assists: { ...settings.assists, useWasmSimd: e.target.checked },
                      })
                    }
                    className="w-4 h-4 accent-sky-500"
                  />
                </label>

                {settings.assists.useWasmSimd !== false && (() => {
                  const cfg = settings.wasmConfig || wasmSimdKernel.getConfig();
                  const updateWasm = (patch: Partial<typeof cfg>) => {
                    const merged = { ...cfg, ...patch };
                    wasmSimdKernel.reconfigure(merged);
                    onUpdateSettings({ ...settings, wasmConfig: wasmSimdKernel.getConfig() });
                  };
                  return (
                    <div className="flex flex-col gap-2 pt-2 border-t border-zinc-800 text-[11px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-zinc-400">Tier Preset</span>
                        <select
                          data-testid="wasm-tier-select"
                          value={cfg.tierOverride}
                          onChange={(e) => {
                            const tier = e.target.value as typeof cfg.tierOverride;
                            const presetPages: Record<string, number> = { low: 8, balanced: 32, high: 96, ultra: 256 };
                            const presetBatch: Record<string, number> = { low: 128, balanced: 512, high: 2048, ultra: 8192 };
                            if (tier === 'auto') {
                              wasmSimdKernel.resetToAuto();
                              onUpdateSettings({ ...settings, wasmConfig: wasmSimdKernel.getConfig() });
                            } else {
                              updateWasm({
                                tierOverride: tier,
                                maxPages: presetPages[tier],
                                batchCapacity: presetBatch[tier],
                              });
                            }
                          }}
                          className="bg-zinc-800 border border-zinc-700 text-white text-[11px] rounded px-2 py-0.5 font-semibold"
                        >
                          <option value="auto">Auto (Hardware)</option>
                          <option value="low">Low (8p / 128)</option>
                          <option value="balanced">Balanced (32p / 512)</option>
                          <option value="high">High (96p / 2048)</option>
                          <option value="ultra">Ultra (256p / 8192)</option>
                        </select>
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="flex justify-between text-zinc-400">
                          <span>Max WASM Memory</span>
                          <span className="font-mono text-sky-300">
                            {cfg.maxPages} pages ({((cfg.maxPages * 64) / 1024).toFixed(2)} MB)
                          </span>
                        </div>
                        <input
                          type="range"
                          data-testid="wasm-pages-slider"
                          min={2}
                          max={256}
                          step={2}
                          value={cfg.maxPages}
                          onChange={(e) => updateWasm({ maxPages: Number(e.target.value) })}
                          className="w-full accent-sky-500 h-1.5"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-zinc-400">Batch Capacity</span>
                        <select
                          data-testid="wasm-batch-select"
                          value={cfg.batchCapacity}
                          onChange={(e) => updateWasm({ batchCapacity: Number(e.target.value) })}
                          className="bg-zinc-800 border border-zinc-700 text-white text-[11px] rounded px-2 py-0.5 font-semibold"
                        >
                          <option value={128}>128 entities</option>
                          <option value={512}>512 entities</option>
                          <option value={2048}>2048 entities</option>
                          <option value={4096}>4096 entities</option>
                          <option value={8192}>8192 entities</option>
                        </select>
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="flex justify-between text-zinc-400">
                          <span>Aero Drag Scale</span>
                          <span className="font-mono text-sky-300">{cfg.aeroDragScale.toFixed(2)}×</span>
                        </div>
                        <input
                          type="range"
                          data-testid="wasm-aero-slider"
                          min={0.5}
                          max={1.5}
                          step={0.05}
                          value={cfg.aeroDragScale}
                          onChange={(e) => updateWasm({ aeroDragScale: Number(e.target.value) })}
                          className="w-full accent-sky-500 h-1.5"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="flex justify-between text-zinc-400">
                          <span>Limiter Aggression</span>
                          <span className="font-mono text-sky-300">{cfg.limiterAggression.toFixed(2)}×</span>
                        </div>
                        <input
                          type="range"
                          data-testid="wasm-limiter-slider"
                          min={0.5}
                          max={2.0}
                          step={0.05}
                          value={cfg.limiterAggression}
                          onChange={(e) => updateWasm({ limiterAggression: Number(e.target.value) })}
                          className="w-full accent-sky-500 h-1.5"
                        />
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[10px] font-mono text-zinc-500">
                          Last batch: {kernelStatus.lastBatchMicros.toFixed(1)} µs · {kernelStatus.detectedCores} cores
                        </span>
                        <button
                          type="button"
                          data-testid="wasm-reset-btn"
                          onClick={() => {
                            wasmSimdKernel.resetToAuto();
                            onUpdateSettings({ ...settings, wasmConfig: wasmSimdKernel.getConfig() });
                          }}
                          className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[10px] font-bold text-sky-300 cursor-pointer"
                        >
                          Reset Auto
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <label className="flex items-center justify-between p-2 rounded-lg bg-zinc-900 border border-emerald-700/50 cursor-pointer">
                <div>
                  <span className="font-semibold text-emerald-300">Zen Mode (Minimalist HUD)</span>
                  <div className="text-[10px] text-zinc-400">Clean speed, gear & nitro bar only · Toggle [H]</div>
                </div>
                <input
                  type="checkbox"
                  data-testid="settings-zen-toggle"
                  checked={Boolean(settings.zenMode)}
                  onChange={(e) => onUpdateSettings({ ...settings, zenMode: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500"
                />
              </label>

              <div className="flex items-center justify-between p-2 rounded-lg bg-zinc-900 border border-zinc-800">
                <span>Camera View</span>
                <select
                  data-testid="settings-camera-select"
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

              <label className="flex items-center justify-between p-2 rounded-lg bg-zinc-900 border border-zinc-800 cursor-pointer">
                <span>{t.abs}</span>
                <input
                  type="checkbox"
                  checked={settings.assists.absEnabled}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      assists: { ...settings.assists, absEnabled: e.target.checked },
                    })
                  }
                  className="w-4 h-4 accent-red-600"
                />
              </label>

              <label className="flex items-center justify-between p-2 rounded-lg bg-zinc-900 border border-zinc-800 cursor-pointer">
                <span>{t.tcs}</span>
                <input
                  type="checkbox"
                  checked={settings.assists.tcsEnabled}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      assists: { ...settings.assists, tcsEnabled: e.target.checked },
                    })
                  }
                  className="w-4 h-4 accent-red-600"
                />
              </label>

              <label className="flex items-center justify-between p-2 rounded-lg bg-zinc-900 border border-emerald-700/60 cursor-pointer">
                <span className="font-semibold text-emerald-300">{t.easySteer}</span>
                <input
                  type="checkbox"
                  checked={settings.assists.noDriftEasySteer === true}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      assists: { ...settings.assists, noDriftEasySteer: e.target.checked },
                    })
                  }
                  className="w-4 h-4 accent-emerald-500"
                />
              </label>

              <label className="flex items-center justify-between p-2 rounded-lg bg-zinc-900 border border-zinc-800 cursor-pointer">
                <span>{t.esp}</span>
                <input
                  type="checkbox"
                  checked={settings.assists.espEnabled}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      assists: { ...settings.assists, espEnabled: e.target.checked },
                    })
                  }
                  className="w-4 h-4 accent-red-600"
                />
              </label>

              <div className="flex items-center justify-between p-2 rounded-lg bg-zinc-900 border border-zinc-800">
                <span>{t.transmission}</span>
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        assists: { ...settings.assists, transmission: 'auto' },
                      })
                    }
                    className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                      settings.assists.transmission === 'auto' ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {t.automatic}
                  </button>
                  <button
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        assists: { ...settings.assists, transmission: 'manual' },
                      })
                    }
                    className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                      settings.assists.transmission === 'manual' ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {t.manual}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between p-2 rounded-lg bg-zinc-900 border border-zinc-800">
                <span>{t.speedUnits}</span>
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        assists: { ...settings.assists, speedUnit: 'kmh' },
                      })
                    }
                    className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                      settings.assists.speedUnit === 'kmh' ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    km/h
                  </button>
                  <button
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        assists: { ...settings.assists, speedUnit: 'mph' },
                      })
                    }
                    className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                      settings.assists.speedUnit === 'mph' ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    mph
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between p-2 rounded-lg bg-zinc-900 border border-zinc-800">
                <span>{t.qualityMode}</span>
                <select
                  value={settings.graphicsQuality}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      graphicsQuality: e.target.value as GameSettings['graphicsQuality'],
                    })
                  }
                  className="bg-zinc-800 border border-zinc-700 text-white text-xs rounded px-2 py-1 font-semibold"
                >
                  <option value="high">{t.qualityHigh}</option>
                  <option value="balanced">{t.qualityBalanced}</option>
                  <option value="chromebook-eco">{t.qualityEco}</option>
                </select>
              </div>

              <ResolutionControl
                value={settings.resolutionScale}
                onChange={(resolutionScale) =>
                  onUpdateSettings({
                    ...settings,
                    resolutionScale,
                  })
                }
              />

              <div className="flex items-center justify-between p-2 rounded-lg bg-zinc-900 border border-zinc-800">
                <span>Radio (Music)</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    data-testid="settings-radio-on"
                    onClick={() => onUpdateSettings({ ...settings, radioEnabled: true })}
                    className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                      settings.radioEnabled ? 'bg-emerald-600 text-white' : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    Radio
                  </button>
                  <button
                    type="button"
                    data-testid="settings-radio-off"
                    onClick={() => onUpdateSettings({ ...settings, radioEnabled: false })}
                    className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                      !settings.radioEnabled ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    No Radio
                  </button>
                </div>
              </div>

              <label className="flex items-center justify-between p-2 rounded-lg bg-zinc-900 border border-zinc-800 cursor-pointer">
                <span>{t.touchControls}</span>
                <input
                  type="checkbox"
                  checked={settings.touchControls}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      touchControls: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-red-600"
                />
              </label>
            </div>

            <button
              onClick={() => setShowSettingsModal(false)}
              className="mt-2 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold transition cursor-pointer"
            >
              {t.done}
            </button>
          </div>
        </div>
      )}

      {showLeaderboard && (
        <div className="fixed inset-0 z-30 pointer-events-auto flex items-center justify-center bg-black/75 p-4">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 max-w-lg w-full shadow-2xl flex flex-col gap-4 text-white">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" /> {t.circuitLapRecords}
              </h3>
              <button
                onClick={() => setShowLeaderboard(false)}
                className="text-zinc-400 hover:text-white text-sm font-bold px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <select
              value={leaderboardTrackId}
              onChange={(e) => setLeaderboardTrackId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs font-bold text-white cursor-pointer"
              aria-label="Select Circuit Leaderboard"
            >
              {TRACK_ROSTER.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.location})
                </option>
              ))}
            </select>

            <div className="flex gap-2">
              <button
                onClick={() => setLeaderboardTab('global')}
                className={`flex-1 py-2 rounded-lg text-xs font-black uppercase tracking-wider cursor-pointer border transition ${
                  leaderboardTab === 'global'
                    ? 'bg-sky-600 border-sky-400 text-white'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-white'
                }`}
              >
                {t.globalRecords}
              </button>
              <button
                onClick={() => setLeaderboardTab('local')}
                className={`flex-1 py-2 rounded-lg text-xs font-black uppercase tracking-wider cursor-pointer border transition ${
                  leaderboardTab === 'local'
                    ? 'bg-amber-600 border-amber-400 text-white'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-white'
                }`}
              >
                {t.localRecords}
              </button>
            </div>

            <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
              {leaderboardTab === 'global' ? (
                loadingCloudBoard ? (
                  <div className="text-xs text-zinc-400 text-center py-6">Loading online records…</div>
                ) : cloudEntries.length === 0 ? (
                  <div className="text-xs text-zinc-400 text-center py-6 bg-zinc-900/50 rounded-lg border border-zinc-800">
                    No online records on this track yet. Sign in with Google and complete a lap to claim #1!
                  </div>
                ) : (
                  cloudEntries.map((entry, idx) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-900/70 border border-zinc-800"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`font-mono font-black text-xs w-6 text-center ${
                            idx === 0 ? 'text-amber-400' : idx === 1 ? 'text-zinc-300' : idx === 2 ? 'text-amber-600' : 'text-zinc-500'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <div>
                          <div className="font-bold text-sm text-zinc-100">{entry.driverName}</div>
                          <div className="text-[10px] text-zinc-400">
                            {entry.carName}
                            {entry.topSpeedKmh > 0 ? ` · ${Math.round(entry.topSpeedKmh)} km/h` : ''}
                          </div>
                        </div>
                      </div>
                      <div className="font-mono text-sm font-black text-sky-400 tabular-nums">
                        {formatLapTime(entry.lapTimeMs)}
                      </div>
                    </div>
                  ))
                )
              ) : (
                (() => {
                  const recorded = CAR_ROSTER.filter((c) => Boolean(leaderboardLaps[c.id]));
                  const seen = new Set(recorded.map((c) => c.id));
                  const list = [...recorded, ...CAR_ROSTER.slice(0, 32).filter((c) => !seen.has(c.id))];
                  return list.map((car) => {
                    const rec = leaderboardLaps[car.id];
                    return (
                      <div
                        key={car.id}
                        className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800"
                      >
                        <div>
                          <div className="font-bold text-sm text-zinc-100">{car.name}</div>
                          <div className="text-[10px] text-zinc-400">
                            {car.brand}
                            {rec?.driftScore ? ` · Drift ${rec.driftScore.toLocaleString()}` : ''}
                          </div>
                        </div>
                        <div className="font-mono text-sm font-black text-amber-400 tabular-nums">
                          {rec ? formatLapTime(rec.lapTimeMs) : '--:--.---'}
                        </div>
                      </div>
                    );
                  });
                })()
              )}
            </div>

            <button
              onClick={() => setShowLeaderboard(false)}
              className="mt-2 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold transition cursor-pointer"
            >
              {t.close}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

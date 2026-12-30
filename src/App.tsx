import React, { useState, useEffect, useRef, useCallback } from 'react';
import { getCarById, CarSpec, CarColorPreset } from './game/physics/carSpecs';
import { TrackSpec, getTrackById } from './game/models/trackGenerator';
import {
  GameSettings,
  LapRecord,
  loadSavedCarId,
  loadSavedTrackId,
  loadSavedColorPreset,
  saveSelectedCarId,
  saveSelectedTrackId,
  saveColorPreset,
  loadGameSettings,
  saveGameSettings,
  saveLapRecord,
  mergeCloudBestLaps,
  loadBestLapFor,
} from './game/state/gameStore';
import { VehicleInputs } from './game/physics/vehiclePhysics';
import { soundEngine } from './game/audio/soundEffects';
import { musicEngine } from './game/audio/musicEngine';
import { GameCanvas } from './components/GameCanvas';
import { TitleScreen } from './components/TitleScreen';
import { RacingHud, JoystickPosition } from './components/RacingHud';
import { PauseModal } from './components/PauseModal';
import { VictoryModal } from './components/VictoryModal';
import { MusicPlayerWidget } from './components/MusicPlayerWidget';
import { setStudioResolutionScale } from './game/models/carPhotoRenderer';
import { wasmSimdKernel } from './game/physics/wasmSimdKernel';
import {
  auth,
  signInWithGoogle,
  logoutUser,
  onAuthStateChanged,
  saveUserCloudState,
  loadUserCloudState,
  saveCloudBestLap,
  saveUserGarageCar,
  saveUserBestLap,
  loadUserBestLaps,
  logUserLapHistory,
  upsertCloudRoom,
  upsertCloudRoomPlayer,
  removeCloudRoomPlayer,
  deleteCloudRoom,
  CloudRaceSnapshot,
  User,
} from './game/network/firebase';
import { multiplayerClient } from './game/network/multiplayerClient';
import { getTranslations, LanguageCode } from './game/i18n/translations';

const JOY_STORAGE_KEY = 'sid_racing_joystick_pos';
const ZOOM_LEVELS = [1.0, 1.4, 1.9, 2.4];

function loadSavedJoystickPos(): JoystickPosition {
  try {
    const raw = localStorage.getItem(JOY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed.xPct === 'number' && typeof parsed.yPct === 'number') {
        return {
          xPct: Math.max(8, Math.min(48, parsed.xPct)),
          yPct: Math.max(24, Math.min(88, parsed.yPct)),
        };
      }
    }
  } catch {
  }
  return { xPct: 16, yPct: 72 };
}

function saveLocalJoystickPos(pos: JoystickPosition) {
  try {
    localStorage.setItem(JOY_STORAGE_KEY, JSON.stringify(pos));
  } catch {
  }
}

export default function App() {
  const initialCarId = loadSavedCarId();
  const initialCar = getCarById(initialCarId);
  const initialTrack = getTrackById(loadSavedTrackId());
  const initialColor = loadSavedColorPreset(initialCar);
  const initialSettings = loadGameSettings();

  const isAutostart =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1';

  const [gameState, setGameState] = useState<'title' | 'playing' | 'paused' | 'gameover'>(
    isAutostart ? 'playing' : 'title'
  );

  const [selectedCar, setSelectedCar] = useState<CarSpec>(initialCar);
  const [selectedTrack, setSelectedTrack] = useState<TrackSpec>(initialTrack);
  const [selectedColor, setSelectedColor] = useState<CarColorPreset>(initialColor);
  const [settings, setSettings] = useState<GameSettings>(initialSettings);
  const [trackPoints, setTrackPoints] = useState<{ x: number; z: number }[]>([]);
  const [restartTrigger, setRestartTrigger] = useState<number>(0);
  const [headlightsOn, setHeadlightsOn] = useState<boolean>(initialTrack.id === 'tokyo-wangan');
  const [botsEnabled, setBotsEnabled] = useState<boolean>(true);
  const [playerName, setPlayerName] = useState<string>('Driver');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudSyncedLabel, setCloudSyncedLabel] = useState<string | null>(null);
  const [cameraZoomFactor, setCameraZoomFactor] = useState<number>(1.0);
  const [joystickPos, setJoystickPos] = useState<JoystickPosition>(() => loadSavedJoystickPos());
  const [showMapDrawNotice, setShowMapDrawNotice] = useState<boolean>(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowMapDrawNotice(false);
    }, 10000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    setStudioResolutionScale(settings.resolutionScale);
  }, [settings.resolutionScale]);

  const [currentLapTimeMs, setCurrentLapTimeMs] = useState<number>(0);
  const [currentSector, setCurrentSector] = useState<1 | 2 | 3>(1);
  const [lastSectorDeltaMs, setLastSectorDeltaMs] = useState<number | null>(null);
  const [bestLapTimeMs, setBestLapTimeMs] = useState<number | null>(() => {
    return loadBestLapFor(initialTrack.id, initialCar.id)?.lapTimeMs || null;
  });

  const [completedRecord, setCompletedRecord] = useState<LapRecord | null>(null);
  const [isNewRecord, setIsNewRecord] = useState<boolean>(false);

  const touchInputsRef = useRef<VehicleInputs>({
    throttle: 0,
    brake: 0,
    steer: 0,
    handbrake: false,
    nitro: false,
    shiftUp: false,
    shiftDown: false,
  });

  const getSnapshotRef = useRef<(() => CloudRaceSnapshot) | null>(null);
  const resumeSnapshotRef = useRef<CloudRaceSnapshot | null>(null);
  const fpsValueRef = useRef<HTMLSpanElement | null>(null);
  const lastCloudDigestRef = useRef<string>('');
  const cloudWriteBlockedUntilRef = useRef<number>(0);
  const syncToastTimerRef = useRef<number | null>(null);

  const latestRef = useRef({
    user,
    gameState,
    selectedCar,
    selectedTrack,
    selectedColor,
    settings,
    cameraZoomFactor,
    joystickPos,
    playerName,
    botsEnabled,
    headlightsOn,
  });
  latestRef.current = {
    user,
    gameState,
    selectedCar,
    selectedTrack,
    selectedColor,
    settings,
    cameraZoomFactor,
    joystickPos,
    playerName,
    botsEnabled,
    headlightsOn,
  };

  const t = getTranslations(settings.language);

  const flashCloudLabel = useCallback((label: string) => {
    setCloudSyncedLabel(label);
    if (syncToastTimerRef.current) window.clearTimeout(syncToastTimerRef.current);
    syncToastTimerRef.current = window.setTimeout(() => {
      setCloudSyncedLabel(null);
    }, 2200);
  }, []);

  const pushCloudSave = useCallback(
    async (overrideInRace?: boolean, force = false) => {
      const ctx = latestRef.current;
      if (!ctx.user) return;
      if (!force && Date.now() < cloudWriteBlockedUntilRef.current) return;
      const inRace = typeof overrideInRace === 'boolean' ? overrideInRace : ctx.gameState === 'playing';
      const raceSnap = inRace && getSnapshotRef.current ? getSnapshotRef.current() : undefined;
      const digest = JSON.stringify({
        c: ctx.selectedCar.id,
        t: ctx.selectedTrack.id,
        col: ctx.selectedColor.bodyColor,
        l: ctx.settings.language,
        z: ctx.cameraZoomFactor,
        tc: ctx.settings.touchControls,
        jx: Math.round(ctx.joystickPos.xPct),
        jy: Math.round(ctx.joystickPos.yPct),
        abs: ctx.settings.assists.absEnabled,
        tcs: ctx.settings.assists.tcsEnabled,
        esp: ctx.settings.assists.espEnabled,
        es: ctx.settings.assists.noDriftEasySteer,
        ws: ctx.settings.assists.useWasmSimd,
        mv: ctx.settings.masterVolume,
        rs: Math.round(ctx.settings.resolutionScale * 100),
        ev: ctx.settings.engineVolume,
        sv: ctx.settings.sfxVolume,
        be: ctx.botsEnabled,
        hl: ctx.headlightsOn,
        r: inRace,
        px: raceSnap ? Math.round(raceSnap.posX * 10) : 0,
        pz: raceSnap ? Math.round(raceSnap.posZ * 10) : 0,
        lt: raceSnap ? Math.round(raceSnap.lapTimeMs / 250) : 0,
        sp: raceSnap ? Math.round(raceSnap.speedKmh) : 0,
      });
      if (!force && digest === lastCloudDigestRef.current) return;
      lastCloudDigestRef.current = digest;

      try {
        await saveUserCloudState(ctx.user.uid, {
          displayName: ctx.user.displayName || ctx.playerName,
          carId: ctx.selectedCar.id,
          trackId: ctx.selectedTrack.id,
          colorName: ctx.selectedColor.name,
          bodyColor: ctx.selectedColor.bodyColor,
          accentColor: ctx.selectedColor.accentColor,
          language: ctx.settings.language,
          cameraView: ctx.settings.cameraView,
          cameraZoomFactor: ctx.cameraZoomFactor,
          touchControls: ctx.settings.touchControls,
          joystickXPct: ctx.joystickPos.xPct,
          joystickYPct: ctx.joystickPos.yPct,
          graphicsQuality: ctx.settings.graphicsQuality,
          resolutionScale: ctx.settings.resolutionScale,
          speedUnit: ctx.settings.assists.speedUnit,
          transmission: ctx.settings.assists.transmission,
          absEnabled: ctx.settings.assists.absEnabled,
          tcsEnabled: ctx.settings.assists.tcsEnabled,
          espEnabled: ctx.settings.assists.espEnabled,
          noDriftEasySteer: ctx.settings.assists.noDriftEasySteer,
          useWasmSimd: ctx.settings.assists.useWasmSimd,
          masterVolume: ctx.settings.masterVolume,
          engineVolume: ctx.settings.engineVolume,
          sfxVolume: ctx.settings.sfxVolume,
          botsEnabled: ctx.botsEnabled,
          headlightsOn: ctx.headlightsOn,
          inRace,
          race: raceSnap,
        });
        cloudWriteBlockedUntilRef.current = 0;
        if (force || inRace) {
          flashCloudLabel(getTranslations(ctx.settings.language).cloudSaved);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('Missing or insufficient permissions')) {
          cloudWriteBlockedUntilRef.current = Date.now() + 30000;
        }
        console.error('Cloud save failed', err);
      }
    },
    [flashCloudLabel]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthReady(true);
      if (!u) return;

      setAuthError(null);
      if (u.displayName) setPlayerName(u.displayName.slice(0, 18));

      try {
        const [saved, cloudBestLaps] = await Promise.all([
          loadUserCloudState(u.uid),
          loadUserBestLaps(u.uid),
        ]);
        if (cloudBestLaps.length > 0) {
          mergeCloudBestLaps(cloudBestLaps);
        }
        if (!saved) {
          void pushCloudSave(false, true);
          return;
        }
        const restoredCar = getCarById(saved.carId);
        const restoredTrack = getTrackById(saved.trackId);
        setSelectedCar(restoredCar);
        saveSelectedCarId(restoredCar.id);
        setSelectedTrack(restoredTrack);
        saveSelectedTrackId(restoredTrack.id);
        setHeadlightsOn(
          typeof saved.headlightsOn === 'boolean'
            ? saved.headlightsOn
            : restoredTrack.id === 'tokyo-wangan'
        );
        if (typeof saved.botsEnabled === 'boolean') {
          setBotsEnabled(saved.botsEnabled);
        }

        if (saved.bodyColor && saved.accentColor) {
          const matchedPreset =
            restoredCar.colorPresets.find(
              (p) => p.name === saved.colorName || p.bodyColor.toLowerCase() === saved.bodyColor?.toLowerCase()
            ) || restoredCar.colorPresets[0];
          const restoredColor: CarColorPreset = {
            ...matchedPreset,
            name: saved.colorName || matchedPreset.name,
            bodyColor: saved.bodyColor,
            accentColor: saved.accentColor,
          };
          setSelectedColor(restoredColor);
          saveColorPreset(restoredCar.id, restoredColor);
        } else {
          setSelectedColor(loadSavedColorPreset(restoredCar));
        }

        if (typeof saved.cameraZoomFactor === 'number') {
          setCameraZoomFactor(Math.max(0.8, Math.min(2.6, saved.cameraZoomFactor)));
        }

        if (typeof saved.joystickXPct === 'number' && typeof saved.joystickYPct === 'number') {
          const jp = {
            xPct: Math.max(8, Math.min(48, saved.joystickXPct)),
            yPct: Math.max(24, Math.min(88, saved.joystickYPct)),
          };
          setJoystickPos(jp);
          saveLocalJoystickPos(jp);
        }

        setSettings((prev) => {
          const updated: GameSettings = {
            ...prev,
            language: (saved.language as LanguageCode) || prev.language,
            cameraView:
              (saved.cameraView as GameSettings['cameraView']) || prev.cameraView,
            graphicsQuality:
              (saved.graphicsQuality as GameSettings['graphicsQuality']) || prev.graphicsQuality,
            resolutionScale:
              typeof saved.resolutionScale === 'number'
                ? Math.max(0.25, Math.min(2.0, saved.resolutionScale))
                : prev.resolutionScale,
            touchControls:
              typeof saved.touchControls === 'boolean' ? saved.touchControls : prev.touchControls,
            masterVolume:
              typeof saved.masterVolume === 'number' ? saved.masterVolume : prev.masterVolume,
            engineVolume:
              typeof saved.engineVolume === 'number' ? saved.engineVolume : prev.engineVolume,
            sfxVolume: typeof saved.sfxVolume === 'number' ? saved.sfxVolume : prev.sfxVolume,
            assists: {
              ...prev.assists,
              speedUnit:
                (saved.speedUnit as GameSettings['assists']['speedUnit']) || prev.assists.speedUnit,
              transmission:
                (saved.transmission as GameSettings['assists']['transmission']) ||
                prev.assists.transmission,
              absEnabled:
                typeof saved.absEnabled === 'boolean' ? saved.absEnabled : prev.assists.absEnabled,
              tcsEnabled:
                typeof saved.tcsEnabled === 'boolean' ? saved.tcsEnabled : prev.assists.tcsEnabled,
              espEnabled:
                typeof saved.espEnabled === 'boolean' ? saved.espEnabled : prev.assists.espEnabled,
              noDriftEasySteer:
                typeof saved.noDriftEasySteer === 'boolean'
                  ? saved.noDriftEasySteer
                  : prev.assists.noDriftEasySteer,
              useWasmSimd:
                typeof saved.useWasmSimd === 'boolean'
                  ? saved.useWasmSimd
                  : prev.assists.useWasmSimd,
            },
          };
          saveGameSettings(updated);
          soundEngine.setMasterVolume(updated.masterVolume);
          musicEngine.setMasterVolume(updated.masterVolume);
          musicEngine.setMuted(updated.masterVolume === 0);
          soundEngine.setEngineVolume(updated.engineVolume);
          soundEngine.setSfxVolume(updated.sfxVolume);
          return updated;
        });

        setBestLapTimeMs(loadBestLapFor(restoredTrack.id, restoredCar.id)?.lapTimeMs || null);

        if (saved.inRace && saved.race) {
          resumeSnapshotRef.current = saved.race;
          setCurrentLapTimeMs(saved.race.lapTimeMs || 0);
          setCurrentSector((Math.max(1, Math.min(3, saved.race.currentSector || 1))) as 1 | 2 | 3);
          setGameState('playing');
          document.body.dataset.state = 'playing';
          flashCloudLabel(getTranslations((saved.language as LanguageCode) || 'en').raceResumed);
        } else {
          flashCloudLabel(getTranslations((saved.language as LanguageCode) || 'en').cloudSaved);
        }
      } catch (err) {
        console.error('Failed loading cloud save', err);
      }
    });
    return () => unsub();
  }, [flashCloudLabel, pushCloudSave]);

  useEffect(() => {
    multiplayerClient.onRoomEvent = (event, room, prevCode) => {
      const ctx = latestRef.current;
      if (!ctx.user) return;
      if (event === 'left' && prevCode) {
        void removeCloudRoomPlayer(prevCode, ctx.user.uid);
        void deleteCloudRoom(prevCode);
        return;
      }
      if (!room) return;
      void upsertCloudRoom(
        room.code,
        room.trackId,
        ctx.user.uid,
        ctx.user.displayName || ctx.playerName || 'Racer',
        room.status,
        room.players.length
      );
      if (event === 'joined' || event === 'started') {
        void upsertCloudRoomPlayer(room.code, ctx.user.uid, {
          name: ctx.user.displayName || ctx.playerName || 'Racer',
          carId: ctx.selectedCar.id,
          bodyColor: ctx.selectedColor.bodyColor,
          accentColor: ctx.selectedColor.accentColor,
        });
      }
    };
    return () => {
      multiplayerClient.onRoomEvent = null;
    };
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    const interval = window.setInterval(() => {
      const ctx = latestRef.current;
      if (ctx.gameState === 'playing') {
        void pushCloudSave(true, false);
        if (multiplayerClient.room && ctx.user && getSnapshotRef.current) {
          const snap = getSnapshotRef.current();
          void upsertCloudRoomPlayer(multiplayerClient.room.code, ctx.user.uid, {
            name: ctx.user.displayName || ctx.playerName || 'Racer',
            carId: ctx.selectedCar.id,
            bodyColor: ctx.selectedColor.bodyColor,
            accentColor: ctx.selectedColor.accentColor,
            posX: snap.posX,
            posY: snap.posY,
            posZ: snap.posZ,
            headingRad: snap.headingRad,
            speedKmh: snap.speedKmh,
          });
        }
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [authReady, user, pushCloudSave]);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden' && latestRef.current.user) {
        void pushCloudSave(latestRef.current.gameState === 'playing', true);
      }
    };
    const onUnload = () => {
      if (latestRef.current.user) {
        void pushCloudSave(latestRef.current.gameState === 'playing', true);
      }
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [pushCloudSave]);

  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  useEffect(() => {
    soundEngine.init();
    soundEngine.setMasterVolume(settings.masterVolume);
    soundEngine.setEngineVolume(settings.engineVolume);
    soundEngine.setSfxVolume(settings.sfxVolume);
    musicEngine.setMasterVolume(settings.masterVolume);
    musicEngine.setMuted(settings.masterVolume === 0);
    if (settings.radioEnabled) {
      void musicEngine.initRealSongs();
    }

    const kickOffMusic = () => {
      if (!latestRef.current.settings.radioEnabled) {
        window.removeEventListener('pointerdown', kickOffMusic);
        window.removeEventListener('keydown', kickOffMusic);
        return;
      }
      if (musicEngine.startOnFirstGesture()) {
        window.removeEventListener('pointerdown', kickOffMusic);
        window.removeEventListener('keydown', kickOffMusic);
      }
    };
    window.addEventListener('pointerdown', kickOffMusic, { passive: true });
    window.addEventListener('keydown', kickOffMusic, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', kickOffMusic);
      window.removeEventListener('keydown', kickOffMusic);
    };
  }, []);

  const applyRadioSetting = useCallback((enabled: boolean) => {
    setSettings((prev) => {
      const updated = { ...prev, radioEnabled: enabled };
      saveGameSettings(updated);
      return updated;
    });
    if (enabled) {
      musicEngine.setMasterVolume(latestRef.current.settings.masterVolume);
      musicEngine.setMuted(latestRef.current.settings.masterVolume === 0);
      musicEngine.play();
    } else {
      musicEngine.disableAndRelease();
    }
  }, []);

  const handleSignIn = useCallback(async () => {
    setAuthError(null);
    const { user: signedIn, error } = await signInWithGoogle();
    if (error && !signedIn) {
      setAuthError(error.replace(/^Firebase:\s*/i, '').slice(0, 64));
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await pushCloudSave(gameState === 'playing', true);
    await logoutUser();
    setUser(null);
    lastCloudDigestRef.current = '';
  }, [gameState, pushCloudSave]);

  const handleToggleZoom = useCallback(() => {
    setCameraZoomFactor((prev) => {
      const idx = ZOOM_LEVELS.findIndex((z) => Math.abs(z - prev) < 0.08);
      const next = ZOOM_LEVELS[(idx + 1) % ZOOM_LEVELS.length];
      return next;
    });
    window.setTimeout(() => void pushCloudSave(undefined, true), 50);
  }, [pushCloudSave]);

  const handleChangeJoystickPos = useCallback((pos: JoystickPosition) => {
    setJoystickPos(pos);
    saveLocalJoystickPos(pos);
  }, []);

  const handleToggleTouchControls = useCallback(() => {
    setSettings((prev) => {
      const updated = { ...prev, touchControls: !prev.touchControls };
      saveGameSettings(updated);
      return updated;
    });
    window.setTimeout(() => void pushCloudSave(undefined, true), 50);
  }, [pushCloudSave]);

  const handleStartGame = useCallback(() => {
    soundEngine.resume();
    soundEngine.playGearShift();
    if (latestRef.current.settings.radioEnabled) {
      musicEngine.startOnFirstGesture();
    }
    resumeSnapshotRef.current = null;
    setRestartTrigger((n) => n + 1);
    setGameState('playing');
    document.body.dataset.state = 'playing';
    const ctx = latestRef.current;
    if (ctx.user) {
      void saveUserGarageCar(
        ctx.user.uid,
        ctx.selectedCar.id,
        `${ctx.selectedCar.brand} ${ctx.selectedCar.name}`,
        ctx.selectedColor.name,
        ctx.selectedColor.bodyColor,
        ctx.selectedColor.accentColor
      ).catch((err) => console.error('Garage sync failed', err));
    }
    window.setTimeout(() => void pushCloudSave(true, true), 120);
  }, [pushCloudSave]);

  const handlePauseGame = useCallback(() => {
    if (gameState === 'playing') {
      void pushCloudSave(true, true);
      setGameState('paused');
    }
  }, [gameState, pushCloudSave]);

  const handleResumeGame = useCallback(() => {
    soundEngine.resume();
    setGameState('playing');
  }, []);

  const handleRestartLap = useCallback(() => {
    soundEngine.resume();
    resumeSnapshotRef.current = null;
    setCurrentLapTimeMs(0);
    setCurrentSector(1);
    setLastSectorDeltaMs(null);
    setRestartTrigger((n) => n + 1);
    setGameState('playing');
    window.setTimeout(() => void pushCloudSave(true, true), 120);
  }, [pushCloudSave]);

  const handleReturnToGarage = useCallback(() => {
    setGameState('title');
    void pushCloudSave(false, true);
  }, [pushCloudSave]);

  const handleLapComplete = useCallback(
    (record: LapRecord, isNewBest: boolean) => {
      saveLapRecord(record);
      setCompletedRecord(record);
      setIsNewRecord(isNewBest);
      if (isNewBest) {
        setBestLapTimeMs(record.lapTimeMs);
      }
      const ctx = latestRef.current;
      if (ctx.user) {
        const trackId = record.trackId || ctx.selectedTrack.id;
        const cloudRecord = {
          trackId,
          carId: record.carId,
          lapTimeMs: record.lapTimeMs,
          sector1Ms: record.sector1Ms,
          sector2Ms: record.sector2Ms,
          sector3Ms: record.sector3Ms,
          topSpeedKmh: record.topSpeedKmh,
          driftScore: record.driftScore || 0,
          date: record.date || new Date().toISOString(),
        };
        void saveCloudBestLap(
          ctx.user.uid,
          ctx.user.displayName || ctx.playerName || 'Driver',
          trackId,
          record.carId,
          `${ctx.selectedCar.brand} ${ctx.selectedCar.name}`,
          record.lapTimeMs,
          record.topSpeedKmh,
          record.driftScore || 0
        ).catch((err) => console.error('Cloud leaderboard write failed', err));
        void saveUserBestLap(ctx.user.uid, cloudRecord).catch((err) =>
          console.error('Cloud best lap write failed', err)
        );
        void logUserLapHistory(ctx.user.uid, cloudRecord).catch((err) =>
          console.error('Cloud lap history write failed', err)
        );
        void saveUserGarageCar(
          ctx.user.uid,
          record.carId,
          `${ctx.selectedCar.brand} ${ctx.selectedCar.name}`,
          ctx.selectedColor.name,
          ctx.selectedColor.bodyColor,
          ctx.selectedColor.accentColor,
          record.topSpeedKmh,
          record.driftScore || 0
        ).catch((err) => console.error('Garage stat sync failed', err));
        if (multiplayerClient.room) {
          void upsertCloudRoomPlayer(multiplayerClient.room.code, ctx.user.uid, {
            name: ctx.user.displayName || ctx.playerName || 'Driver',
            carId: record.carId,
            bodyColor: ctx.selectedColor.bodyColor,
            accentColor: ctx.selectedColor.accentColor,
            finished: true,
            finishTimeMs: record.lapTimeMs,
          });
        }
        void pushCloudSave(false, true);
      }
      setGameState('gameover');
    },
    [pushCloudSave]
  );

  const handleSectorUpdate = useCallback((sector: 1 | 2 | 3, deltaMs: number | null) => {
    setCurrentSector(sector);
    setLastSectorDeltaMs(deltaMs);
  }, []);

  const handleTrackLoaded = useCallback((pts: { x: number; z: number }[]) => {
    setTrackPoints(pts);
  }, []);

  useEffect(() => {
    if (settings.wasmConfig) {
      wasmSimdKernel.reconfigure(settings.wasmConfig);
    }
  }, [settings.wasmConfig]);

  const handleCycleCamera = useCallback(() => {
    const cameraOrder: ('chase' | 'hood' | 'cockpit' | 'top-down')[] = ['chase', 'hood', 'cockpit', 'top-down'];
    const currentIdx = cameraOrder.indexOf(settings.cameraView as 'chase' | 'hood' | 'cockpit' | 'top-down');
    const nextCam = cameraOrder[(currentIdx + 1) % cameraOrder.length];
    const updated = { ...settings, cameraView: nextCam };
    setSettings(updated);
    saveGameSettings(updated);
    window.setTimeout(() => void pushCloudSave(undefined, true), 50);
  }, [settings, pushCloudSave]);

  const handleToggleZenMode = useCallback(() => {
    const updated = { ...settings, zenMode: !settings.zenMode };
    setSettings(updated);
    saveGameSettings(updated);
    window.setTimeout(() => void pushCloudSave(undefined, true), 50);
  }, [settings, pushCloudSave]);

  const handleToggleMute = useCallback(() => {
    const isMuted = soundEngine.isMuted();
    soundEngine.setMuted(!isMuted);
    musicEngine.setMuted(!isMuted);
    const updated = { ...settings, masterVolume: !isMuted ? 0 : 0.8 };
    musicEngine.setMasterVolume(updated.masterVolume);
    setSettings(updated);
    saveGameSettings(updated);
    window.setTimeout(() => void pushCloudSave(undefined, true), 50);
  }, [settings, pushCloudSave]);

  const handleToggleHeadlights = useCallback(() => {
    setHeadlightsOn((prev) => !prev);
    window.setTimeout(() => void pushCloudSave(undefined, true), 50);
  }, [pushCloudSave]);

  const handleTouchInput = (
    type: 'steer' | 'throttle' | 'brake' | 'handbrake' | 'nitro' | 'shiftUp' | 'shiftDown',
    value: number | boolean
  ) => {
    soundEngine.resume();
    if (type === 'steer') touchInputsRef.current.steer = Number(value);
    else if (type === 'throttle') touchInputsRef.current.throttle = Number(value);
    else if (type === 'brake') touchInputsRef.current.brake = Number(value);
    else if (type === 'handbrake') touchInputsRef.current.handbrake = Boolean(value);
    else if (type === 'nitro') touchInputsRef.current.nitro = Boolean(value);
    else if (type === 'shiftUp') touchInputsRef.current.shiftUp = Boolean(value);
    else if (type === 'shiftDown') touchInputsRef.current.shiftDown = Boolean(value);
  };

  useEffect(() => {
    const handleGlobalKeys = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.key === 'Escape' || k === 'p') {
        if (gameState === 'playing') {
          handlePauseGame();
        } else if (gameState === 'paused') {
          handleResumeGame();
        }
      } else if (k === 'c' && gameState === 'playing') {
        handleCycleCamera();
      } else if (k === 'h' && gameState === 'playing') {
        const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
        if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
          handleToggleZenMode();
        }
      } else if (k === 'z' && gameState === 'playing') {
        handleToggleZoom();
      } else if (k === 'r' && (gameState === 'playing' || gameState === 'paused')) {
        handleRestartLap();
      } else if (k === 'l' && gameState === 'playing') {
        handleToggleHeadlights();
      } else if (k === 'n' && latestRef.current.settings.radioEnabled) {
        musicEngine.nextTrack();
      } else if (k === 'm') {
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', handleGlobalKeys);
    return () => window.removeEventListener('keydown', handleGlobalKeys);
  }, [
    gameState,
    handlePauseGame,
    handleResumeGame,
    handleCycleCamera,
    handleToggleZenMode,
    handleToggleZoom,
    handleRestartLap,
    handleToggleHeadlights,
    handleToggleMute,
  ]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-zinc-950 font-sans select-none">
      <GameCanvas
        gameState={gameState}
        selectedCar={selectedCar}
        selectedColor={selectedColor}
        selectedTrack={selectedTrack}
        restartTrigger={restartTrigger}
        headlightsOn={headlightsOn}
        botsEnabled={botsEnabled}
        settings={settings}
        onLapComplete={handleLapComplete}
        onSectorUpdate={handleSectorUpdate}
        onUpdateLapTime={setCurrentLapTimeMs}
        onTrackLoaded={handleTrackLoaded}
        touchInputsRef={touchInputsRef}
        cameraZoomFactor={cameraZoomFactor}
        getSnapshotRef={getSnapshotRef}
        resumeSnapshotRef={resumeSnapshotRef}
        fpsRef={fpsValueRef}
      />

      {gameState === 'title' && (
        <TitleScreen
          selectedCar={selectedCar}
          selectedColor={selectedColor}
          selectedTrack={selectedTrack}
          botsEnabled={botsEnabled}
          onToggleBots={() => {
            setBotsEnabled((v) => !v);
            window.setTimeout(() => void pushCloudSave(false, true), 50);
          }}
          playerName={playerName}
          onChangePlayerName={setPlayerName}
          onSelectCar={(car) => {
            setSelectedCar(car);
            saveSelectedCarId(car.id);
            setBestLapTimeMs(loadBestLapFor(selectedTrack.id, car.id)?.lapTimeMs || null);
            window.setTimeout(() => void pushCloudSave(false, true), 50);
          }}
          onSelectColor={(col) => {
            setSelectedColor(col);
            saveColorPreset(selectedCar.id, col);
            window.setTimeout(() => void pushCloudSave(false, true), 50);
          }}
          onSelectTrack={(track) => {
            setSelectedTrack(track);
            saveSelectedTrackId(track.id);
            setHeadlightsOn(track.id === 'tokyo-wangan');
            setBestLapTimeMs(loadBestLapFor(track.id, selectedCar.id)?.lapTimeMs || null);
            window.setTimeout(() => void pushCloudSave(false, true), 50);
          }}
          onStartGame={handleStartGame}
          onOnlineRaceStarted={(trackId) => {
            const tr = getTrackById(trackId);
            setSelectedTrack(tr);
            saveSelectedTrackId(tr.id);
            setHeadlightsOn(tr.id === 'tokyo-wangan');
            handleStartGame();
          }}
          settings={settings}
          onUpdateSettings={(newSettings) => {
            const radioChanged = newSettings.radioEnabled !== settings.radioEnabled;
            setSettings(newSettings);
            saveGameSettings(newSettings);
            soundEngine.setMasterVolume(newSettings.masterVolume);
            musicEngine.setMasterVolume(newSettings.masterVolume);
            musicEngine.setMuted(newSettings.masterVolume === 0);
            if (radioChanged) {
              if (newSettings.radioEnabled) musicEngine.play();
              else musicEngine.disableAndRelease();
            }
            window.setTimeout(() => void pushCloudSave(false, true), 50);
          }}
          user={user}
          authError={authError}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          cloudSyncedLabel={cloudSyncedLabel}
        />
      )}

      {gameState === 'playing' && (
        <RacingHud
          car={selectedCar}
          track={selectedTrack}
          trackPoints={trackPoints}
          settings={settings}
          headlightsOn={headlightsOn}
          currentLapTimeMs={currentLapTimeMs}
          bestLapTimeMs={bestLapTimeMs}
          currentSector={currentSector}
          lastSectorDeltaMs={lastSectorDeltaMs}
          onPause={handlePauseGame}
          onRestart={handleRestartLap}
          onCycleCamera={handleCycleCamera}
          onToggleMute={handleToggleMute}
          onToggleHeadlights={handleToggleHeadlights}
          onToggleZenMode={handleToggleZenMode}
          onToggleTouchControls={handleToggleTouchControls}
          onTouchInput={handleTouchInput}
          cameraZoomFactor={cameraZoomFactor}
          onToggleZoom={handleToggleZoom}
          joystickPos={joystickPos}
          onChangeJoystickPos={handleChangeJoystickPos}
          cloudSyncedLabel={cloudSyncedLabel || (user ? t.cloudSaved : null)}
          isSignedIn={Boolean(user)}
        />
      )}

      {gameState === 'paused' && (
        <PauseModal
          car={selectedCar}
          track={selectedTrack}
          settings={settings}
          onUpdateSettings={(newSettings) => {
            const radioChanged = newSettings.radioEnabled !== settings.radioEnabled;
            setSettings(newSettings);
            saveGameSettings(newSettings);
            if (radioChanged) {
              if (newSettings.radioEnabled) musicEngine.play();
              else musicEngine.disableAndRelease();
            }
            window.setTimeout(() => void pushCloudSave(undefined, true), 50);
          }}
          onResume={handleResumeGame}
          onRestart={handleRestartLap}
          onReturnToGarage={handleReturnToGarage}
        />
      )}

      {gameState === 'gameover' && completedRecord && (
        <VictoryModal
          car={selectedCar}
          track={selectedTrack}
          record={completedRecord}
          isNewBest={isNewRecord}
          language={settings.language}
          onContinue={handleRestartLap}
          onReturnToGarage={handleReturnToGarage}
        />
      )}

      {showMapDrawNotice && (
        <div
          data-testid="map-draw-notice"
          className="fixed top-20 right-4 z-50 pointer-events-none px-3.5 py-2 rounded-lg bg-zinc-950/90 border border-amber-500/60 shadow-xl text-amber-300 text-xs font-black italic uppercase tracking-wider"
        >
          Map Draw Coming Soon
        </div>
      )}

      {!(gameState === 'playing' && settings.zenMode) && (
        <div
          data-testid="fps-meter"
          className={`fixed left-3 z-40 pointer-events-none select-none px-2 py-0.5 rounded-md bg-zinc-950/90 border border-zinc-700/80 shadow-lg font-mono text-[10px] font-bold tracking-wider tabular-nums ${
            gameState === 'playing' ? 'top-[116px] max-sm:top-[76px]' : 'top-[86px]'
          }`}
        >
          <span ref={fpsValueRef} style={{ color: '#34d399' }}>
            -- FPS
          </span>
        </div>
      )}

      {settings.radioEnabled ? (
        !(gameState === 'playing' && settings.zenMode) && (
          <MusicPlayerWidget
            inRace={gameState === 'playing'}
            onDisableRadio={() => applyRadioSetting(false)}
          />
        )
      ) : (
        gameState === 'title' && (
          <button
            type="button"
            data-testid="radio-enable-btn"
            onClick={() => applyRadioSetting(true)}
            className="fixed bottom-2 left-3 max-sm:top-[108px] max-sm:bottom-auto z-40 px-2.5 py-1 rounded-md bg-zinc-950/90 hover:bg-zinc-900 border border-zinc-700/80 text-zinc-300 hover:text-white text-[10px] font-bold uppercase tracking-wider cursor-pointer"
          >
            Enable Radio
          </button>
        )
      )}
    </main>
  );
}

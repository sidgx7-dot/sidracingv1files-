import React, { useEffect, useMemo, useRef, useState } from 'react';
import { VehiclePhysicsState } from '../game/physics/vehiclePhysics';
import { CarSpec } from '../game/physics/carSpecs';
import { TrackSpec } from '../game/models/trackGenerator';
import { GameSettings } from '../game/state/gameStore';
import { getTranslations } from '../game/i18n/translations';
import {
  Camera,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
  Sun,
  Flame,
  ZoomOut,
  Move,
  Lock,
  Gamepad2,
  CloudCheck,
  Smartphone,
  EyeOff,
} from 'lucide-react';
import { soundEngine } from '../game/audio/soundEffects';

export interface JoystickPosition {
  xPct: number;
  yPct: number;
}

interface RacingHudProps {
  car: CarSpec;
  track: TrackSpec;
  trackPoints: { x: number; z: number }[];
  settings: GameSettings;
  headlightsOn: boolean;
  currentLapTimeMs: number;
  bestLapTimeMs: number | null;
  currentSector: 1 | 2 | 3;
  lastSectorDeltaMs: number | null;
  onPause: () => void;
  onRestart: () => void;
  onCycleCamera: () => void;
  onToggleMute: () => void;
  onToggleHeadlights: () => void;
  onToggleZenMode?: () => void;
  onToggleTouchControls?: () => void;
  onTouchInput?: (
    type: 'steer' | 'throttle' | 'brake' | 'handbrake' | 'nitro' | 'shiftUp' | 'shiftDown',
    value: number | boolean
  ) => void;
  cameraZoomFactor?: number;
  onToggleZoom?: () => void;
  joystickPos: JoystickPosition;
  onChangeJoystickPos: (pos: JoystickPosition) => void;
  cloudSyncedLabel?: string | null;
  isSignedIn?: boolean;
}

const MINIMAP_SIZE = 104;
const MINIMAP_PAD = 10;

const RacingHudInner: React.FC<RacingHudProps> = ({
  car,
  track,
  trackPoints,
  settings,
  headlightsOn,
  currentLapTimeMs,
  bestLapTimeMs,
  currentSector,
  lastSectorDeltaMs,
  onPause,
  onRestart,
  onCycleCamera,
  onToggleMute,
  onToggleHeadlights,
  onToggleZenMode,
  onToggleTouchControls,
  onTouchInput,
  cameraZoomFactor = 1.0,
  onToggleZoom,
  joystickPos,
  onChangeJoystickPos,
  cloudSyncedLabel,
  isSignedIn,
}) => {
  const t = getTranslations(settings.language);
  const [editPadMode, setEditPadMode] = useState(false);
  const [joyOffset, setJoyOffset] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const [activeButtons, setActiveButtons] = useState<Record<string, boolean>>({});
  const joyPointerIdRef = useRef<number | null>(null);
  const joyOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragPadPointerIdRef = useRef<number | null>(null);

  const speedDisplayRef = useRef<HTMLDivElement>(null);
  const speedArcRef = useRef<SVGCircleElement>(null);
  const rpmNumRef = useRef<HTMLDivElement>(null);
  const rpmNeedleRef = useRef<SVGGElement>(null);
  const gearRef = useRef<HTMLDivElement>(null);
  const shiftLightRefs = useRef<(HTMLDivElement | null)[]>([]);
  const gBallRef = useRef<HTMLDivElement>(null);
  const gValueRef = useRef<HTMLDivElement>(null);
  const nitroFillRef = useRef<HTMLDivElement>(null);
  const nitroPctRef = useRef<HTMLSpanElement>(null);
  const driftScoreRef = useRef<HTMLSpanElement>(null);
  const peakSpeedRef = useRef<HTMLSpanElement>(null);
  const offTrackBadgeRef = useRef<HTMLDivElement>(null);
  const curbBadgeRef = useRef<HTMLDivElement>(null);
  const driftBadgeRef = useRef<HTMLDivElement>(null);
  const minimapPlayerRef = useRef<SVGGElement>(null);

  const stDistanceRef = useRef<HTMLSpanElement>(null);
  const st0100Ref = useRef<HTMLSpanElement>(null);
  const st0200Ref = useRef<HTMLSpanElement>(null);
  const st0300Ref = useRef<HTMLSpanElement>(null);
  const stQuarterRef = useRef<HTMLSpanElement>(null);
  const posValueRef = useRef<HTMLSpanElement>(null);
  const posBadgeRef = useRef<HTMLDivElement>(null);
  const onlineBadgeRef = useRef<HTMLSpanElement>(null);
  const nitroVignetteRef = useRef<HTMLDivElement>(null);
  const slipstreamBadgeRef = useRef<HTMLDivElement>(null);
  const eventBannerRef = useRef<HTMLDivElement>(null);
  const countdownBoxRef = useRef<HTMLDivElement>(null);
  const countdownTextRef = useRef<HTMLDivElement>(null);

  const tireFlRef = useRef<HTMLDivElement>(null);
  const tireFrRef = useRef<HTMLDivElement>(null);
  const tireRlRef = useRef<HTMLDivElement>(null);
  const tireRrRef = useRef<HTMLDivElement>(null);

  const handleJoyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    soundEngine.resume();
    e.currentTarget.setPointerCapture(e.pointerId);

    if (editPadMode) {
      dragPadPointerIdRef.current = e.pointerId;
      const xPct = Math.max(8, Math.min(48, (e.clientX / window.innerWidth) * 100));
      const yPct = Math.max(24, Math.min(88, (e.clientY / window.innerHeight) * 100));
      onChangeJoystickPos({ xPct, yPct });
      return;
    }

    joyPointerIdRef.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateJoyFromPoint(e.clientX, e.clientY);
  };

  const updateJoyFromPoint = (clientX: number, clientY: number) => {
    const dx = clientX - joyOriginRef.current.x;
    const dy = clientY - joyOriginRef.current.y;
    const maxR = 46;
    const dist = Math.hypot(dx, dy);
    const clampedX = dist > maxR ? (dx / dist) * maxR : dx;
    const clampedY = dist > maxR ? (dy / dist) * maxR : dy;
    setJoyOffset({ x: clampedX, y: clampedY, active: true });
    const steerVal = Math.max(-1, Math.min(1, clampedX / maxR));
    onTouchInput?.('steer', Math.abs(steerVal) < 0.08 ? 0 : steerVal);
    if (clampedY < -maxR * 0.42) {
      const th = Math.min(1, (-clampedY - maxR * 0.25) / (maxR * 0.75));
      onTouchInput?.('throttle', th);
    } else if (!activeButtons.gas) {
      onTouchInput?.('throttle', 0);
    }
  };

  const handleJoyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (editPadMode && dragPadPointerIdRef.current === e.pointerId) {
      const xPct = Math.max(8, Math.min(48, (e.clientX / window.innerWidth) * 100));
      const yPct = Math.max(24, Math.min(88, (e.clientY / window.innerHeight) * 100));
      onChangeJoystickPos({ xPct, yPct });
      return;
    }
    if (joyPointerIdRef.current !== e.pointerId) return;
    updateJoyFromPoint(e.clientX, e.clientY);
  };

  const handleJoyPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragPadPointerIdRef.current === e.pointerId) {
      dragPadPointerIdRef.current = null;
      return;
    }
    if (joyPointerIdRef.current !== e.pointerId) return;
    joyPointerIdRef.current = null;
    setJoyOffset({ x: 0, y: 0, active: false });
    onTouchInput?.('steer', 0);
    if (!activeButtons.gas) {
      onTouchInput?.('throttle', 0);
    }
  };

  const pressBtn = (
    key: 'gas' | 'brake' | 'nitro' | 'drift',
    type: 'throttle' | 'brake' | 'nitro' | 'handbrake',
    value: number | boolean
  ) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    soundEngine.resume();
    setActiveButtons((prev) => ({ ...prev, [key]: true }));
    onTouchInput?.(type, value);
  };

  const releaseBtn = (
    key: 'gas' | 'brake' | 'nitro' | 'drift',
    type: 'throttle' | 'brake' | 'nitro' | 'handbrake',
    value: number | boolean
  ) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveButtons((prev) => ({ ...prev, [key]: false }));
    onTouchInput?.(type, value);
  };

  const minimapData = useMemo(() => {
    if (!trackPoints || trackPoints.length < 3) return null;
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const p of trackPoints) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
    const spanX = Math.max(1, maxX - minX);
    const spanZ = Math.max(1, maxZ - minZ);
    const avail = MINIMAP_SIZE - MINIMAP_PAD * 2;
    const scale = avail / Math.max(spanX, spanZ);
    const offsetX = (MINIMAP_SIZE - spanX * scale) * 0.5 - minX * scale;
    const offsetZ = (MINIMAP_SIZE - spanZ * scale) * 0.5 - minZ * scale;

    const toSvg = (x: number, z: number) => ({
      sx: x * scale + offsetX,
      sy: z * scale + offsetZ,
    });

    const pts = trackPoints.map((p) => {
      const { sx, sy } = toSvg(p.x, p.z);
      return `${sx.toFixed(1)},${sy.toFixed(1)}`;
    });
    const startPt = toSvg(trackPoints[0].x, trackPoints[0].z);

    return {
      pathD: `M ${pts.join(' L ')} Z`,
      startPt,
      scale,
      offsetX,
      offsetZ,
    };
  }, [trackPoints]);

  const formatLapTime = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const millis = Math.floor(ms % 1000);
    return `${mins}:${secs.toString().padStart(2, '0')}.${millis.toString().padStart(3, '0')}`;
  };

  useEffect(() => {
    const speedArcCircumference = 2 * Math.PI * 84;
    const maxSpeedArcFraction = 240 / 360;
    const maxSpeedArcLength = speedArcCircumference * maxSpeedArcFraction;

    (window as any).__updateRacingHudTelemetry = (
      state: VehiclePhysicsState,
      driftScore = 0,
      topSpeedKmh = 0,
      speedTest: {
        distanceM: number;
        zeroTo100S: number | null;
        zeroTo200S: number | null;
        zeroTo300S: number | null;
        quarterMileS: number | null;
        quarterMileSpeedKmh: number | null;
      } | null = null,
      raceMeta: { position: number; total: number; isOnline: boolean } | null = null,
      raceEvents: {
        countdownLabel: string | null;
        slipstream: boolean;
        eventBanner: string | null;
      } | null = null
    ) => {
      const isKmh = settings.assists.speedUnit === 'kmh';
      const displaySpeed = isKmh ? Math.round(state.speedKmh) : Math.round(state.speedMph);

      if (speedDisplayRef.current) {
        speedDisplayRef.current.innerText = displaySpeed.toString();
      }

      if (speedArcRef.current) {
        const speedFrac = Math.max(0, Math.min(1, state.speedKmh / Math.max(180, car.topSpeedKmh)));
        const drawLen = speedFrac * maxSpeedArcLength;
        speedArcRef.current.setAttribute('stroke-dasharray', `${drawLen.toFixed(1)} ${speedArcCircumference.toFixed(1)}`);
        speedArcRef.current.setAttribute(
          'stroke',
          state.isBoosting ? '#38bdf8' : speedFrac > 0.82 ? '#ef4444' : '#f97316'
        );
      }

      if (peakSpeedRef.current) {
        const peakVal = isKmh ? Math.round(topSpeedKmh) : Math.round(topSpeedKmh * 0.621371);
        peakSpeedRef.current.innerText = `${peakVal} ${isKmh ? 'km/h' : 'mph'}`;
      }
      if (driftScoreRef.current) {
        driftScoreRef.current.innerText = driftScore.toLocaleString();
      }

      if (gearRef.current) {
        if (state.isShifting) {
          gearRef.current.innerText = '-';
          gearRef.current.className = 'text-xl sm:text-2xl font-black text-amber-400 leading-none';
        } else if (state.currentGear === -1) {
          gearRef.current.innerText = 'R';
          gearRef.current.className = 'text-xl sm:text-2xl font-black text-red-500 leading-none';
        } else if (state.currentGear === 0) {
          gearRef.current.innerText = 'N';
          gearRef.current.className = 'text-xl sm:text-2xl font-black text-zinc-400 leading-none';
        } else {
          gearRef.current.innerText = state.currentGear.toString();
          gearRef.current.className = 'text-xl sm:text-2xl font-black text-white leading-none';
        }
      }

      if (rpmNumRef.current) {
        rpmNumRef.current.innerText = Math.round(state.rpm).toString();
      }
      if (rpmNeedleRef.current) {
        const rpmRatio = Math.max(0, Math.min(1.0, (state.rpm - car.idleRpm) / (car.redlineRpm - car.idleRpm)));
        const needleAngle = -120 + rpmRatio * 240;
        rpmNeedleRef.current.setAttribute('transform', `rotate(${needleAngle} 100 100)`);
      }

      const rpmFraction = state.rpm / car.redlineRpm;
      const blinkOn = Math.floor(performance.now() / 80) % 2 === 0;
      shiftLightRefs.current.forEach((led, idx) => {
        if (!led) return;
        const threshold = 0.64 + idx * 0.042;
        if (rpmFraction >= 0.96) {
          led.style.backgroundColor = blinkOn ? '#38bdf8' : '#ef4444';
          led.style.boxShadow = blinkOn ? '0 0 10px #38bdf8' : '0 0 10px #ef4444';
        } else if (rpmFraction > threshold) {
          if (idx < 3) {
            led.style.backgroundColor = '#22c55e';
            led.style.boxShadow = '0 0 8px #22c55e';
          } else if (idx < 6) {
            led.style.backgroundColor = '#eab308';
            led.style.boxShadow = '0 0 8px #eab308';
          } else {
            led.style.backgroundColor = '#ef4444';
            led.style.boxShadow = '0 0 12px #ef4444';
          }
        } else {
          led.style.backgroundColor = '#27272a';
          led.style.boxShadow = 'none';
        }
      });

      const nitroPct = Math.max(0, Math.min(100, Math.round(state.nitroPercent)));
      if (nitroFillRef.current) {
        nitroFillRef.current.style.width = `${nitroPct}%`;
        if (state.nitroDepleted) {
          nitroFillRef.current.style.backgroundColor = '#f59e0b';
          nitroFillRef.current.style.boxShadow = '0 0 8px rgba(245, 158, 11, 0.5)';
        } else {
          nitroFillRef.current.style.backgroundColor = state.isBoosting ? '#38bdf8' : '#0284c7';
          nitroFillRef.current.style.boxShadow = state.isBoosting ? '0 0 12px #38bdf8' : 'none';
        }
      }
      if (nitroPctRef.current) {
        if (state.nitroDepleted) {
          nitroPctRef.current.innerText = `RECHARGE ${nitroPct}%`;
          nitroPctRef.current.style.color = '#fbbf24';
        } else {
          nitroPctRef.current.innerText = state.isBoosting ? `BOOST ${nitroPct}%` : `${nitroPct}%`;
          nitroPctRef.current.style.color = '#7dd3fc';
        }
      }

      if (gBallRef.current) {
        const maxOffsetPx = 22;
        const xOffset = Math.max(-maxOffsetPx, Math.min(maxOffsetPx, (state.gForceLat / 2.5) * maxOffsetPx));
        const yOffset = Math.max(-maxOffsetPx, Math.min(maxOffsetPx, (-state.gForceLong / 2.5) * maxOffsetPx));
        gBallRef.current.style.transform = `translate(${xOffset}px, ${yOffset}px)`;
      }
      if (gValueRef.current) {
        const currentG = Math.hypot(state.gForceLat, state.gForceLong).toFixed(1);
        gValueRef.current.innerText = `${currentG}G`;
      }

      const tireRefs = [tireFlRef.current, tireFrRef.current, tireRlRef.current, tireRrRef.current];
      for (let i = 0; i < 4; i++) {
        const tireEl = tireRefs[i];
        if (!tireEl) continue;
        const wheel = state.wheels[i];
        if (wheel.slipRatio > 0.35 || wheel.temperatureC > 105) {
          tireEl.style.backgroundColor = '#ef4444';
        } else if (wheel.slipRatio > 0.15 || wheel.temperatureC > 90) {
          tireEl.style.backgroundColor = '#f59e0b';
        } else {
          tireEl.style.backgroundColor = '#10b981';
        }
      }

      if (offTrackBadgeRef.current) {
        offTrackBadgeRef.current.style.opacity = state.isOnTrack ? '0' : '1';
      }
      if (curbBadgeRef.current) {
        curbBadgeRef.current.style.opacity = state.onCurbs ? '1' : '0';
      }
      if (driftBadgeRef.current) {
        const showDrift = state.isDrifting && state.isOnTrack && Math.abs(state.driftAngleDeg) > 6;
        driftBadgeRef.current.style.opacity = showDrift ? '1' : '0';
        if (showDrift) {
          driftBadgeRef.current.innerText = `DRIFT ${Math.round(Math.abs(state.driftAngleDeg))}°`;
        }
      }

      if (minimapPlayerRef.current && minimapData) {
        const sx = state.posX * minimapData.scale + minimapData.offsetX;
        const sy = state.posZ * minimapData.scale + minimapData.offsetZ;
        const deg = (-state.headingRad * 180) / Math.PI;
        minimapPlayerRef.current.setAttribute('transform', `translate(${sx.toFixed(1)} ${sy.toFixed(1)}) rotate(${deg.toFixed(1)})`);
      }

      if (speedTest) {
        if (stDistanceRef.current) {
          stDistanceRef.current.innerText =
            speedTest.distanceM >= 1000
              ? `${(speedTest.distanceM / 1000).toFixed(2)} km`
              : `${Math.round(speedTest.distanceM)} m`;
        }
        if (st0100Ref.current) st0100Ref.current.innerText = speedTest.zeroTo100S !== null ? `${speedTest.zeroTo100S.toFixed(2)}s` : '--';
        if (st0200Ref.current) st0200Ref.current.innerText = speedTest.zeroTo200S !== null ? `${speedTest.zeroTo200S.toFixed(2)}s` : '--';
        if (st0300Ref.current) st0300Ref.current.innerText = speedTest.zeroTo300S !== null ? `${speedTest.zeroTo300S.toFixed(2)}s` : '--';
        if (stQuarterRef.current) {
          if (speedTest.quarterMileS !== null && speedTest.quarterMileSpeedKmh !== null) {
            const trap = isKmh
              ? `${Math.round(speedTest.quarterMileSpeedKmh)} km/h`
              : `${Math.round(speedTest.quarterMileSpeedKmh * 0.621371)} mph`;
            stQuarterRef.current.innerText = `${speedTest.quarterMileS.toFixed(2)}s @ ${trap}`;
          } else {
            stQuarterRef.current.innerText = '--';
          }
        }
      }
      if (posBadgeRef.current && posValueRef.current) {
        if (raceMeta && raceMeta.total > 1) {
          posBadgeRef.current.style.opacity = '1';
          posValueRef.current.innerText = `P${raceMeta.position}/${raceMeta.total}`;
          if (onlineBadgeRef.current) {
            onlineBadgeRef.current.style.display = raceMeta.isOnline ? 'inline' : 'none';
          }
        } else {
          posBadgeRef.current.style.opacity = '0';
        }
      }

      if (nitroVignetteRef.current) {
        const speedIntensity = Math.max(0, Math.min(0.65, (state.speedKmh - 260) / 260));
        const glow = state.isBoosting ? Math.max(0.55, speedIntensity) : speedIntensity * 0.45;
        nitroVignetteRef.current.style.opacity = glow.toFixed(2);
      }

      if (slipstreamBadgeRef.current) {
        slipstreamBadgeRef.current.style.opacity = raceEvents?.slipstream ? '1' : '0';
      }
      if (eventBannerRef.current) {
        if (raceEvents?.eventBanner) {
          eventBannerRef.current.style.opacity = '1';
          eventBannerRef.current.innerText = raceEvents.eventBanner;
        } else {
          eventBannerRef.current.style.opacity = '0';
        }
      }
      if (countdownBoxRef.current && countdownTextRef.current) {
        if (raceEvents?.countdownLabel) {
          countdownBoxRef.current.style.opacity = '1';
          countdownTextRef.current.innerText = raceEvents.countdownLabel;
          const isGo = raceEvents.countdownLabel === 'GO!';
          countdownTextRef.current.className = isGo
            ? 'text-5xl md:text-6xl font-black italic tracking-widest text-emerald-400 drop-shadow-[0_0_24px_rgba(16,185,129,0.9)]'
            : 'text-5xl md:text-6xl font-black italic tracking-widest text-amber-400 drop-shadow-[0_0_20px_rgba(245,158,11,0.85)]';
        } else {
          countdownBoxRef.current.style.opacity = '0';
        }
      }
    };

    return () => {
      delete (window as any).__updateRacingHudTelemetry;
    };
  }, [car, settings, minimapData]);

  const cameraLabel =
    settings.cameraView === 'top-down'
      ? 'TOP'
      : settings.cameraView === 'cockpit'
      ? 'CAB'
      : settings.cameraView === 'hood'
      ? 'HOOD'
      : 'CHASE';

  if (settings.zenMode) {
    return (
      <div className="fixed inset-0 pointer-events-none select-none z-10 flex flex-col justify-between p-4 text-white font-sans overflow-hidden touch-none">
        <div
          ref={nitroVignetteRef}
          className="fixed inset-0 pointer-events-none transition-opacity duration-100 hud-speed-glow"
          style={{ opacity: 0 }}
        />

        <div className="flex items-start justify-end gap-2 relative z-30">
          {onToggleZenMode && (
            <button
              onClick={onToggleZenMode}
              data-testid="exit-zen-btn"
              className="pointer-events-auto px-2.5 py-1.5 rounded-lg bg-zinc-950/60 hover:bg-zinc-900/90 border border-white/15 text-white/75 hover:text-white text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5 transition cursor-pointer"
              title="Exit Zen Mode [H]"
              aria-label="Exit Zen Mode"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>ZEN [H]</span>
            </button>
          )}
          <button
            onClick={onPause}
            className="pointer-events-auto p-1.5 rounded-lg bg-zinc-950/60 hover:bg-zinc-900/90 border border-white/15 text-white/75 hover:text-white transition cursor-pointer"
            title="Pause Game [Esc / P]"
            aria-label="Pause Game"
          >
            <Pause className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-1.5 mb-2">
          <div className="flex items-baseline gap-3">
            <div
              ref={speedDisplayRef}
              data-testid="speedometer-value"
              className="text-6xl font-black italic tracking-tighter tabular-nums text-white/95 leading-none drop-shadow-[0_2px_18px_rgba(0,0,0,0.85)]"
            >
              0
            </div>
            <div className="flex flex-col items-start">
              <span className="text-[10px] font-black uppercase tracking-[0.22em] text-white/60">
                {settings.assists.speedUnit === 'kmh' ? 'KM/H' : 'MPH'}
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-[9px] font-bold uppercase tracking-widest text-white/40">G</span>
                <div ref={gearRef} className="text-lg font-black text-white/90 leading-none tabular-nums">
                  1
                </div>
              </div>
            </div>
          </div>

          <div className="w-44 h-1 rounded-full bg-white/15 overflow-hidden">
            <div
              ref={nitroFillRef}
              className="h-full rounded-full hud-nitro-bar transition-[width] duration-75"
              style={{ width: '100%' }}
            />
          </div>
          <span ref={nitroPctRef} className="sr-only">100%</span>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 pointer-events-none select-none z-10 flex flex-col justify-between p-2 sm:p-4 text-white font-sans overflow-hidden touch-none">
      <div
        ref={nitroVignetteRef}
        className="fixed inset-0 pointer-events-none transition-opacity duration-100 hud-speed-glow"
        style={{
          opacity: 0,
        }}
      />

      <div className="flex sm:hidden portrait:flex landscape:hidden items-center justify-center gap-1.5 bg-sky-950/90 border border-sky-500/60 text-sky-200 text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mx-auto mb-1 shadow-lg z-30">
        <Smartphone className="w-3 h-3 rotate-90" />
        <span>{t.rotateLandscape}</span>
      </div>

      <div className="flex items-start justify-between w-full gap-1.5 relative z-30">
        <div className="pointer-events-auto hud-carbon-panel border hud-panel-accent rounded-xl px-2.5 py-2 sm:p-3 shadow-2xl flex flex-col gap-1 min-w-[148px] sm:min-w-[238px]">
          <div className="flex items-center justify-between gap-2 text-[9px] sm:text-[10px] text-zinc-400 font-bold uppercase tracking-wider border-b border-zinc-800 pb-0.5">
            <span className="truncate max-w-[110px] sm:max-w-none text-zinc-200">
              <span className="text-red-500 font-black mr-1">SID</span>
              {track.name}
            </span>
            <span className="shrink-0">
              {track.isFreeDrive ? 'FREE' : track.isInfinite ? '∞' : `S${currentSector}/3`}
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[9px] sm:text-[10px] text-zinc-400 uppercase font-bold">
              {track.isFreeDrive ? 'CRUISE' : track.isInfinite ? t.hudRun : t.hudLap}
            </span>
            <span className="text-sm sm:text-xl font-mono font-black tabular-nums text-white leading-tight">
              {formatLapTime(currentLapTimeMs)}
            </span>
          </div>

          {track.isInfinite ? (
            <div className="hidden sm:flex items-baseline justify-between text-xs text-zinc-400">
              <span className="text-[10px] text-amber-400 uppercase font-bold">{t.hudSpecTop}</span>
              <span className="font-mono font-bold tabular-nums text-amber-400">
                {settings.assists.speedUnit === 'kmh'
                  ? `${car.topSpeedKmh} km/h`
                  : `${Math.round(car.topSpeedKmh * 0.621371)} mph`}
              </span>
            </div>
          ) : (
            <div className="hidden sm:flex items-baseline justify-between text-xs text-zinc-400">
              <span className="text-[10px] text-amber-400 uppercase font-bold">{t.hudBest}</span>
              <span className="font-mono font-bold tabular-nums text-amber-400">
                {bestLapTimeMs ? formatLapTime(bestLapTimeMs) : '--:--.---'}
              </span>
            </div>
          )}

          {lastSectorDeltaMs !== null && (
            <div className="hidden sm:flex items-center justify-between text-[10px]">
              <span className="text-zinc-500 uppercase font-bold">DELTA</span>
              <span className={`font-mono font-bold ${lastSectorDeltaMs <= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {lastSectorDeltaMs <= 0 ? '-' : '+'}{(Math.abs(lastSectorDeltaMs) / 1000).toFixed(2)}s
              </span>
            </div>
          )}

          <div className="flex items-center justify-between text-[9px] sm:text-[10px] border-t border-zinc-800/80 pt-0.5 text-zinc-400 gap-2">
            <span>
              {t.hudPeak} <span ref={peakSpeedRef} className="font-mono font-bold text-zinc-200 tabular-nums">0</span>
            </span>
            <span className="hidden sm:inline">
              {t.hudDrift} <span ref={driftScoreRef} className="font-mono font-bold text-sky-400 tabular-nums">0</span>
            </span>
          </div>
        </div>

        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-1.5">
            <div
              ref={posBadgeRef}
              data-testid="race-position-badge"
              className="opacity-0 transition-opacity bg-zinc-950/90 border border-amber-400/70 rounded-xl px-2.5 sm:px-4 py-1 shadow-xl flex items-center gap-1.5"
            >
              <span ref={posValueRef} className="text-sm sm:text-lg font-mono font-black italic text-amber-400">
                P1/6
              </span>
              <span
                ref={onlineBadgeRef}
                style={{ display: 'none' }}
                className="text-[8px] sm:text-[9px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-400/40"
              >
                ONLINE
              </span>
            </div>

            {isSignedIn && cloudSyncedLabel && (
              <div className="bg-emerald-950/90 border border-emerald-500/60 text-emerald-300 rounded-xl px-2 py-1 text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 shadow-lg">
                <CloudCheck className="w-3 h-3" />
                <span className="hidden sm:inline">{cloudSyncedLabel}</span>
              </div>
            )}
          </div>

          <div
            ref={offTrackBadgeRef}
            className="opacity-0 transition-opacity bg-red-600/95 text-white font-black text-[10px] sm:text-xs uppercase tracking-widest px-3 py-0.5 rounded-full border border-red-400 shadow-lg"
          >
            OFF-TRACK
          </div>
          <div
            ref={curbBadgeRef}
            className="opacity-0 transition-opacity bg-amber-500/95 text-black font-black text-[10px] uppercase tracking-widest px-3 py-0.5 rounded-full border border-amber-300"
          >
            KERB
          </div>
          <div
            ref={driftBadgeRef}
            className="opacity-0 transition-opacity bg-sky-500/95 text-zinc-950 font-black text-[10px] sm:text-xs uppercase tracking-widest px-3 py-0.5 rounded-full border border-sky-300"
          >
            DRIFT 0°
          </div>
          <div
            ref={slipstreamBadgeRef}
            data-testid="slipstream-badge"
            className="opacity-0 transition-opacity bg-cyan-500/95 text-zinc-950 font-black text-[10px] sm:text-xs uppercase tracking-widest px-3 py-0.5 rounded-full border border-cyan-200 shadow-lg"
          >
            SLIPSTREAM +TOW
          </div>
          <div
            ref={eventBannerRef}
            data-testid="race-event-banner"
            className="opacity-0 transition-opacity bg-zinc-950/90 text-amber-300 font-black italic text-xs sm:text-sm uppercase tracking-widest px-4 py-1 rounded-xl border border-amber-400/70 shadow-2xl"
          >
            OVERTAKE!
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 flex-wrap justify-end max-w-[46%]">
          <button
            onClick={onToggleZoom}
            data-testid="zoom-out-btn"
            className={`px-2 py-2 sm:px-2.5 sm:py-2.5 rounded-xl border transition cursor-pointer flex items-center gap-1 text-[10px] sm:text-xs font-black ${
              cameraZoomFactor > 1.05
                ? 'bg-cyan-950/95 border-cyan-400 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                : 'bg-zinc-900/90 hover:bg-zinc-800 border-zinc-700/80 text-zinc-200'
            }`}
            title={`${t.zoomOut} [Z]`}
            aria-label={t.zoomOut}
          >
            <ZoomOut className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400" />
            <span>{cameraZoomFactor > 1.05 ? `${cameraZoomFactor.toFixed(1)}x` : t.zoomOut}</span>
          </button>

          {settings.touchControls && (
            <button
              onClick={() => setEditPadMode((v) => !v)}
              data-testid="move-joystick-btn"
              className={`px-2 py-2 sm:px-2.5 sm:py-2.5 rounded-xl border transition cursor-pointer flex items-center gap-1 text-[10px] sm:text-xs font-black ${
                editPadMode
                  ? 'bg-amber-500 border-white text-zinc-950 shadow-lg'
                  : 'bg-zinc-900/90 hover:bg-zinc-800 border-zinc-700/80 text-amber-300'
              }`}
              title={editPadMode ? t.lockPad : t.movePad}
              aria-label={editPadMode ? t.lockPad : t.movePad}
            >
              {editPadMode ? <Lock className="w-3.5 h-3.5" /> : <Move className="w-3.5 h-3.5" />}
              <span className="hidden md:inline">{editPadMode ? t.lockPad : t.movePad}</span>
            </button>
          )}

          {onToggleTouchControls && (
            <button
              onClick={onToggleTouchControls}
              className={`p-2 sm:p-2.5 rounded-xl border transition cursor-pointer ${
                settings.touchControls
                  ? 'bg-emerald-950/90 border-emerald-500 text-emerald-300'
                  : 'bg-zinc-900/90 hover:bg-zinc-800 border-zinc-700/80 text-zinc-400'
              }`}
              title={t.touchControls}
              aria-label={t.touchControls}
            >
              <Gamepad2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          )}

          <button
            onClick={onToggleHeadlights}
            className={`p-2 sm:p-2.5 rounded-xl border transition cursor-pointer hidden md:flex items-center gap-1 text-xs font-bold ${
              headlightsOn
                ? 'bg-sky-950/90 border-sky-400 text-sky-200'
                : 'bg-zinc-900/90 hover:bg-zinc-800 border-zinc-700/80 text-zinc-400'
            }`}
            title="Toggle Headlights [L]"
            aria-label="Toggle Headlights"
          >
            <Sun className="w-4 h-4" />
          </button>

          {onToggleZenMode && (
            <button
              onClick={onToggleZenMode}
              data-testid="toggle-zen-btn"
              className="p-2 sm:p-2.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-300 hover:text-white transition cursor-pointer hidden sm:flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider"
              title="Zen Mode (Minimalist HUD) [H]"
              aria-label="Zen Mode"
            >
              <EyeOff className="w-3.5 h-3.5 text-emerald-400" />
            </button>
          )}

          <button
            onClick={onCycleCamera}
            data-testid="cycle-camera-btn"
            className="px-2 sm:px-2.5 py-2 sm:py-2.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 transition cursor-pointer flex items-center gap-1 text-[10px] font-bold tracking-wider"
            title="Cycle Camera View [C]"
            aria-label="Cycle Camera View"
          >
            <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-400" />
            <span className="hidden sm:inline">{cameraLabel}</span>
          </button>

          <button
            onClick={onToggleMute}
            className="p-2 sm:p-2.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 transition cursor-pointer hidden sm:flex"
            title="Toggle Sound [M]"
            aria-label="Toggle Sound"
          >
            {soundEngine.isMuted() ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>

          <button
            onClick={onRestart}
            className="p-2 sm:p-2.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 transition cursor-pointer"
            title="Restart Lap [R]"
            aria-label="Restart Lap"
          >
            <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" />
          </button>

          <button
            onClick={onPause}
            className="p-2 sm:p-2.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 transition cursor-pointer"
            title="Pause Game [Esc / P]"
            aria-label="Pause Game"
          >
            <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
          </button>
        </div>
      </div>

      <div
        ref={countdownBoxRef}
        className="pointer-events-none fixed inset-x-0 top-1/3 flex flex-col items-center justify-center opacity-0 transition-opacity duration-150"
      >
        <div className="bg-zinc-950/85 border border-zinc-700/80 px-8 py-4 rounded-2xl shadow-2xl flex flex-col items-center gap-1">
          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-red-500">SID RACING LAUNCH</span>
          <div ref={countdownTextRef} className="text-5xl md:text-6xl font-black italic tracking-widest text-amber-400">
            3
          </div>
          <span className="text-[10px] font-semibold text-zinc-300 uppercase tracking-wider">Hold W / Gas to Rev</span>
        </div>
      </div>

      {settings.touchControls && (
        <div
          data-testid="mobile-joystick-pad"
          onPointerDown={handleJoyPointerDown}
          onPointerMove={handleJoyPointerMove}
          onPointerUp={handleJoyPointerUp}
          onPointerCancel={handleJoyPointerUp}
          className={`fixed z-40 pointer-events-auto touch-none select-none rounded-full flex items-center justify-center transition-colors ${
            editPadMode
              ? 'border-4 border-dashed border-amber-400 bg-amber-500/25 shadow-[0_0_30px_rgba(251,191,36,0.6)] cursor-move'
              : 'border-2 border-cyan-400/80 bg-zinc-950/55 shadow-[0_0_24px_rgba(34,211,238,0.28)] cursor-grab active:cursor-grabbing'
          }`}
          style={{
            left: `${joystickPos.xPct}%`,
            top: `${joystickPos.yPct}%`,
            width: 'clamp(98px, 14vw, 132px)',
            height: 'clamp(98px, 14vw, 132px)',
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div className="absolute inset-2 rounded-full border border-cyan-400/25 pointer-events-none" />
          <div className="absolute inset-x-3 top-1/2 h-[1px] bg-cyan-400/20 pointer-events-none" />
          <div className="absolute inset-y-3 left-1/2 w-[1px] bg-cyan-400/20 pointer-events-none" />
          <div className="absolute left-1.5 text-[10px] font-black text-cyan-300/70 pointer-events-none">◀</div>
          <div className="absolute right-1.5 text-[10px] font-black text-cyan-300/70 pointer-events-none">▶</div>
          <div className="absolute top-1.5 text-[8px] font-black text-emerald-300/80 pointer-events-none">▲</div>
          <div
            className={`w-12 h-12 rounded-full flex items-center justify-center border-2 pointer-events-none ${
              editPadMode
                ? 'bg-amber-400 border-white text-zinc-950'
                : joyOffset.active
                ? 'bg-cyan-400 border-white shadow-[0_0_22px_#22d3ee]'
                : 'bg-cyan-500/90 border-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.5)]'
            }`}
            style={{
              transform: `translate(${joyOffset.x}px, ${joyOffset.y}px)`,
              transition: joyOffset.active ? 'none' : 'transform 120ms ease-out',
            }}
          >
            {editPadMode ? (
              <Move className="w-5 h-5" />
            ) : (
              <div className="w-4 h-4 rounded-full bg-white/85" />
            )}
          </div>
          {editPadMode && (
            <div className="absolute -top-7 whitespace-nowrap bg-amber-500 text-zinc-950 text-[9px] font-black uppercase px-2 py-0.5 rounded-full shadow-lg pointer-events-none">
              DRAG TO PLACE
            </div>
          )}
        </div>
      )}

      {settings.touchControls && (
        <div
          className="fixed right-3 bottom-3 sm:right-4 sm:bottom-4 z-40 pointer-events-auto flex flex-col items-end gap-2 touch-none select-none"
          data-testid="mobile-action-buttons"
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={pressBtn('drift', 'handbrake', true)}
              onPointerUp={releaseBtn('drift', 'handbrake', false)}
              onPointerCancel={releaseBtn('drift', 'handbrake', false)}
              className={`h-11 sm:h-12 px-3.5 sm:px-4 rounded-2xl border-2 font-black text-[11px] sm:text-xs uppercase shadow-2xl cursor-pointer transition-transform ${
                activeButtons.drift
                  ? 'bg-amber-500 border-white text-zinc-950 scale-95'
                  : 'bg-amber-950/90 border-amber-400 text-amber-200'
              }`}
              aria-label={t.btnDrift}
            >
              {t.btnDrift}
            </button>
            <button
              type="button"
              data-testid="mobile-nitro-btn"
              onPointerDown={pressBtn('nitro', 'nitro', true)}
              onPointerUp={releaseBtn('nitro', 'nitro', false)}
              onPointerCancel={releaseBtn('nitro', 'nitro', false)}
              className={`h-12 sm:h-14 px-4 sm:px-6 rounded-2xl border-2 font-black text-xs sm:text-sm uppercase shadow-[0_0_24px_rgba(14,165,233,0.65)] flex items-center gap-1.5 cursor-pointer transition-transform ${
                activeButtons.nitro
                  ? 'bg-white border-sky-300 text-sky-900 scale-95'
                  : 'bg-sky-500 border-white text-zinc-950'
              }`}
              aria-label={t.btnNitro}
            >
              <Flame className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
              <span>{t.btnNitro}</span>
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="mobile-brake-btn"
              onPointerDown={pressBtn('brake', 'brake', 1)}
              onPointerUp={releaseBtn('brake', 'brake', 0)}
              onPointerCancel={releaseBtn('brake', 'brake', 0)}
              className={`w-16 h-16 sm:w-20 sm:h-20 rounded-3xl border-2 font-black text-xs sm:text-sm uppercase flex items-center justify-center shadow-[0_0_22px_rgba(220,38,38,0.6)] cursor-pointer transition-transform ${
                activeButtons.brake
                  ? 'bg-red-400 border-white text-zinc-950 scale-95'
                  : 'bg-red-600/95 border-white text-white'
              }`}
              aria-label={t.btnBrake}
            >
              {t.btnBrake}
            </button>
            <button
              type="button"
              data-testid="mobile-gas-btn"
              onPointerDown={pressBtn('gas', 'throttle', 1)}
              onPointerUp={releaseBtn('gas', 'throttle', 0)}
              onPointerCancel={releaseBtn('gas', 'throttle', 0)}
              className={`w-20 h-20 sm:w-24 sm:h-24 rounded-3xl border-2 font-black text-sm sm:text-base uppercase flex items-center justify-center shadow-[0_0_26px_rgba(16,185,129,0.65)] cursor-pointer transition-transform ${
                activeButtons.gas
                  ? 'bg-emerald-300 border-white text-zinc-950 scale-95'
                  : 'bg-emerald-500/95 border-white text-zinc-950'
              }`}
              aria-label={t.btnGas}
            >
              {t.btnGas}
            </button>
          </div>
        </div>
      )}

      <div className="flex items-end justify-between w-full gap-2 relative z-20">
        {!settings.touchControls && (
          <div className="pointer-events-auto hidden sm:flex items-end gap-2.5">
            {track.isInfinite ? (
              <div
                className="bg-zinc-950/92 border border-zinc-800 rounded-2xl p-3 shadow-2xl flex flex-col gap-1.5 min-w-[196px]"
                data-testid="speed-test-panel"
              >
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest border-b border-zinc-800 pb-1">
                  <span className="text-sky-400">{t.hudSpeedTrap}</span>
                  <span ref={stDistanceRef} className="font-mono text-white tabular-nums">0 m</span>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                  <span className="text-zinc-400 font-semibold">0–100 km/h</span>
                  <span ref={st0100Ref} className="font-mono font-bold text-right text-emerald-400 tabular-nums">--</span>
                  <span className="text-zinc-400 font-semibold">0–200 km/h</span>
                  <span ref={st0200Ref} className="font-mono font-bold text-right text-amber-400 tabular-nums">--</span>
                  <span className="text-zinc-400 font-semibold">0–300 km/h</span>
                  <span ref={st0300Ref} className="font-mono font-bold text-right text-red-400 tabular-nums">--</span>
                </div>
                <div className="flex items-center justify-between text-[10px] border-t border-zinc-800/80 pt-1">
                  <span className="text-zinc-400 font-semibold">1/4 Mile</span>
                  <span ref={stQuarterRef} className="font-mono font-bold text-zinc-100 tabular-nums">--</span>
                </div>
              </div>
            ) : (
              <div
                className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-2 shadow-2xl flex flex-col items-center"
                aria-label="Track Minimap"
              >
                <svg width={MINIMAP_SIZE} height={MINIMAP_SIZE} viewBox={`0 0 ${MINIMAP_SIZE} ${MINIMAP_SIZE}`}>
                  {minimapData && (
                    <>
                      <path
                        d={minimapData.pathD}
                        fill="none"
                        stroke="#3f3f46"
                        strokeWidth="6"
                        strokeLinejoin="round"
                      />
                      <path
                        d={minimapData.pathD}
                        fill="none"
                        stroke="#e4e4e7"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                      <circle
                        cx={minimapData.startPt.sx}
                        cy={minimapData.startPt.sy}
                        r="3.2"
                        fill="#fbbf24"
                      />
                      <g ref={minimapPlayerRef}>
                        <polygon points="0,-6 4.5,5 0,2.5 -4.5,5" fill="#ef4444" stroke="#ffffff" strokeWidth="1" />
                      </g>
                    </>
                  )}
                </svg>
                <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-400 mt-0.5">
                  RADAR
                </span>
              </div>
            )}

            <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3 shadow-2xl flex items-center gap-3">
              <div className="flex flex-col items-center">
                <div className="relative w-14 h-14 rounded-full border border-zinc-700 bg-zinc-900 flex items-center justify-center">
                  <div className="absolute inset-x-0 top-1/2 h-[1px] bg-zinc-700/60" />
                  <div className="absolute inset-y-0 left-1/2 w-[1px] bg-zinc-700/60" />
                  <div className="w-7 h-7 rounded-full border border-zinc-700/40" />
                  <div
                    ref={gBallRef}
                    className="w-3 h-3 rounded-full bg-red-500 shadow-md transition-transform duration-75"
                  />
                </div>
                <div ref={gValueRef} className="text-[10px] font-mono font-bold text-zinc-300 mt-1 tabular-nums">
                  0.0G
                </div>
              </div>

              <div className="flex flex-col items-center gap-1 border-l border-zinc-800 pl-3">
                <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">{t.hudTires}</span>
                <div className="grid grid-cols-2 gap-1 w-10">
                  <div ref={tireFlRef} className="h-5 rounded bg-emerald-500 transition-colors" title="Front Left" />
                  <div ref={tireFrRef} className="h-5 rounded bg-emerald-500 transition-colors" title="Front Right" />
                  <div ref={tireRlRef} className="h-5 rounded bg-emerald-500 transition-colors" title="Rear Left" />
                  <div ref={tireRrRef} className="h-5 rounded bg-emerald-500 transition-colors" title="Rear Right" />
                </div>
                <span className="text-[9px] text-zinc-500 font-mono">{t.hudGrip}</span>
              </div>
            </div>
          </div>
        )}

        <div className="flex-1" />

        <div
          className={`pointer-events-auto hud-carbon-panel border hud-panel-accent rounded-2xl sm:rounded-3xl shadow-2xl flex flex-col items-center ${
            settings.touchControls
              ? 'px-3 py-1.5 min-w-[140px] fixed left-1/2 -translate-x-1/2 bottom-2 sm:bottom-3 z-20'
              : 'px-4 py-3 min-w-[235px]'
          }`}
        >
          <div className="flex items-center gap-1 mb-0.5 sm:mb-1">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div
                key={i}
                ref={(el) => {
                  shiftLightRefs.current[i] = el;
                }}
                className="w-2.5 sm:w-3 h-1 sm:h-1.5 rounded-full bg-zinc-800 transition-all duration-75"
              />
            ))}
          </div>

          {!settings.touchControls && (
            <div className="relative w-44 h-24 mb-2">
              <svg viewBox="0 0 200 120" className="w-full h-full overflow-visible">
                <circle
                  cx="100"
                  cy="100"
                  r="84"
                  fill="none"
                  stroke="#1f2937"
                  strokeWidth="7"
                  strokeDasharray="352 528"
                  strokeLinecap="round"
                  transform="rotate(150 100 100)"
                />
                <circle
                  ref={speedArcRef}
                  cx="100"
                  cy="100"
                  r="84"
                  fill="none"
                  stroke="#f97316"
                  strokeWidth="7"
                  strokeDasharray="0 528"
                  strokeLinecap="round"
                  transform="rotate(150 100 100)"
                />
                <path
                  d="M 38 100 A 62 62 0 1 1 162 100"
                  fill="none"
                  stroke="#27272a"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <path
                  d="M 138 52 A 62 62 0 0 1 162 100"
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <g ref={rpmNeedleRef} transform="rotate(-120 100 100)">
                  <line x1="100" y1="100" x2="100" y2="48" stroke="#ef4444" strokeWidth="2.8" strokeLinecap="round" />
                  <circle cx="100" cy="100" r="5" fill="#f8fafc" />
                </g>
              </svg>
            </div>
          )}

          <div className="flex items-center justify-between w-full px-1 pt-1 sm:pt-2 border-t border-zinc-800/70 gap-3">
            <div className="flex items-baseline gap-1">
              <div
                ref={speedDisplayRef}
                data-testid="speedometer-value"
                className={`${settings.touchControls ? 'text-2xl sm:text-3xl' : 'text-4xl'} font-black italic tracking-tighter tabular-nums text-white leading-none`}
              >
                0
              </div>
              <span className="text-[9px] sm:text-[10px] font-black uppercase text-red-500">
                {settings.assists.speedUnit === 'kmh' ? 'KM/H' : 'MPH'}
              </span>
            </div>

            <div className="flex flex-col items-end">
              <div className="flex items-center gap-1">
                <span className="text-[8px] sm:text-[9px] uppercase font-bold text-zinc-500">{t.hudGear}</span>
                <div ref={gearRef} className="text-xl sm:text-2xl font-black text-white leading-none">
                  1
                </div>
              </div>
              <div className="hidden sm:flex items-baseline gap-1 text-zinc-400">
                <div ref={rpmNumRef} className="text-[11px] font-mono font-bold text-zinc-200 tabular-nums">
                  {car.idleRpm}
                </div>
                <span className="text-[9px] uppercase font-bold">RPM</span>
              </div>
            </div>
          </div>

          <div className="w-full mt-1 sm:mt-2 pt-1 sm:pt-2 border-t border-zinc-800/80 flex flex-col gap-0.5 sm:gap-1">
            <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-bold uppercase tracking-wider">
              <span className="flex items-center gap-1 text-sky-400">
                <Flame className="w-3 h-3" /> {settings.touchControls ? t.btnNitro : t.hudNitro}
              </span>
              <span ref={nitroPctRef} className="font-mono text-sky-300 tabular-nums">100%</span>
            </div>
            <div className="w-full h-1.5 sm:h-2 rounded-full bg-zinc-800 overflow-hidden">
              <div
                ref={nitroFillRef}
                className="h-full rounded-full hud-nitro-bar transition-[width] duration-75"
                style={{ width: '100%' }}
              />
            </div>
          </div>

          {!settings.touchControls && (
            <div className="flex items-center gap-2.5 mt-1.5 text-[10px] font-bold text-zinc-400">
              <span className={settings.assists.absEnabled ? 'text-emerald-400' : 'text-zinc-600'}>ABS</span>
              <span className={settings.assists.tcsEnabled ? 'text-emerald-400' : 'text-zinc-600'}>TCS</span>
              <span className={settings.assists.espEnabled ? 'text-emerald-400' : 'text-zinc-600'}>ESP</span>
              <span className={settings.assists.useWasmSimd !== false ? 'text-sky-400' : 'text-zinc-600'}>WASM</span>
              <span className="text-zinc-500 font-mono">
                {settings.assists.transmission === 'auto' ? 'AUTO' : 'MANUAL'}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const RacingHud = React.memo(RacingHudInner);

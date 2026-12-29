import React from 'react';
import { CarSpec } from '../game/physics/carSpecs';
import { TrackSpec } from '../game/models/trackGenerator';
import { LapRecord } from '../game/state/gameStore';
import { LanguageCode, getTranslations } from '../game/i18n/translations';
import { Trophy, Play, Home, Zap, Flame } from 'lucide-react';

interface VictoryModalProps {
  car: CarSpec;
  track?: TrackSpec;
  record: LapRecord;
  isNewBest: boolean;
  language?: LanguageCode;
  onContinue: () => void;
  onReturnToGarage: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  car,
  track,
  record,
  isNewBest,
  language,
  onContinue,
  onReturnToGarage,
}) => {
  const t = getTranslations(language);
  const formatTime = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const millis = Math.floor(ms % 1000);
    return `${mins}:${secs.toString().padStart(2, '0')}.${millis.toString().padStart(3, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/85 p-4 select-none">
      <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl flex flex-col gap-6 text-white text-center animate-in fade-in zoom-in-95 duration-150">
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-500/50 flex items-center justify-center mb-3">
            <Trophy className="w-8 h-8 text-amber-400" />
          </div>

          {isNewBest ? (
            <span className="text-xs font-black tracking-widest text-emerald-400 uppercase bg-emerald-950/80 px-3 py-1 rounded-full border border-emerald-700/60">
              {t.newRecord}
            </span>
          ) : (
            <span className="text-xs font-black tracking-widest text-zinc-400 uppercase bg-zinc-900 px-3 py-1 rounded-full border border-zinc-800">
              {t.lapComplete}
            </span>
          )}

          <h2 className="text-3xl font-black italic tracking-wide text-white drop-shadow mt-2">
            {formatTime(record.lapTimeMs)}
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            {car.name} {track ? `· ${track.name}` : `· ${car.category}`}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 bg-zinc-900/60 p-3.5 rounded-2xl border border-zinc-800/80 text-left">
          <div className="flex flex-col">
            <span className="text-[10px] text-zinc-500 font-semibold uppercase">{t.sector1}</span>
            <span className="text-xs font-mono font-bold text-zinc-200">{formatTime(record.sector1Ms)}</span>
          </div>

          <div className="flex flex-col">
            <span className="text-[10px] text-zinc-500 font-semibold uppercase">{t.sector2}</span>
            <span className="text-xs font-mono font-bold text-zinc-200">{formatTime(record.sector2Ms)}</span>
          </div>

          <div className="flex flex-col">
            <span className="text-[10px] text-zinc-500 font-semibold uppercase">{t.sector3}</span>
            <span className="text-xs font-mono font-bold text-zinc-200">{formatTime(record.sector3Ms)}</span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs bg-zinc-900/40 p-3 rounded-xl border border-zinc-800/60 text-zinc-300">
            <span className="flex items-center gap-1.5 font-semibold">
              <Zap className="w-4 h-4 text-amber-400" /> {t.topSpeedReached}
            </span>
            <span className="font-mono font-bold text-white text-sm">{Math.round(record.topSpeedKmh)} km/h</span>
          </div>

          {typeof record.driftScore === 'number' && record.driftScore > 0 && (
            <div className="flex items-center justify-between text-xs bg-sky-950/30 p-3 rounded-xl border border-sky-800/60 text-sky-200">
              <span className="flex items-center gap-1.5 font-semibold">
                <Flame className="w-4 h-4 text-sky-400" /> {t.driftScore}
              </span>
              <span className="font-mono font-bold text-sky-300 text-sm">{record.driftScore.toLocaleString()}</span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            data-start="true"
            onClick={onContinue}
            className="w-full py-3.5 rounded-xl bg-red-600 hover:bg-red-500 active:bg-red-700 text-white font-black text-base uppercase italic tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-red-600/30 transition cursor-pointer"
          >
            <Play className="w-5 h-5 fill-white" />
            <span>{t.keepRacing}</span>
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

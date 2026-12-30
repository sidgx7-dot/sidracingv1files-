import React, { useEffect, useRef, useState } from 'react';
import {
  Disc3,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  Upload,
  ChevronDown,
  ChevronUp,
  Search,
  Shuffle,
  Repeat1,
  X,
} from 'lucide-react';
import { musicEngine, MusicTrack } from '../game/audio/musicEngine';

interface MusicPlayerWidgetProps {
  inRace: boolean;
  onDisableRadio?: () => void;
}

function formatSec(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const MusicPlayerWidget: React.FC<MusicPlayerWidgetProps> = React.memo(({ inRace, onDisableRadio }) => {
  const [, forceUpdate] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<MusicTrack[]>([]);
  const [searching, setSearching] = useState(false);
  const [showOffline, setShowOffline] = useState(false);
  const [progress, setProgress] = useState<{ cur: number; dur: number }>({ cur: 0, dur: 0 });
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const unsub = musicEngine.subscribe(() => forceUpdate((n) => n + 1));
    void musicEngine.initRealSongs();
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!expanded) return;
    return musicEngine.subscribeProgress((cur, dur) => {
      setProgress({ cur, dur });
    });
  }, [expanded]);

  const allTracks = musicEngine.getTracks();
  const realTracks = allTracks.filter((t) => t.isRemotePreview || t.isCustom);
  const offlineTracks = allTracks.filter((t) => !t.isRemotePreview && !t.isCustom);
  const current = musicEngine.getCurrentTrack();
  const playing = musicEngine.isPlaying();
  const volume = musicEngine.getVolume();
  const loadingReal = musicEngine.isLoadingReal();
  const shuffle = musicEngine.isShuffle();
  const repeatOne = musicEngine.isRepeatOne();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      musicEngine.loadCustomFile(file);
    }
    e.target.value = '';
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const results = await musicEngine.searchSongs(q);
      setSearchResults(results);
    } finally {
      setSearching(false);
    }
  };

  const baseQueue = showOffline || realTracks.length === 0 ? allTracks : realTracks;
  const displayList = searchResults.length > 0 ? searchResults : baseQueue;
  const progressPct = progress.dur > 0 ? Math.min(100, (progress.cur / progress.dur) * 100) : 0;

  return (
    <div
      data-testid="music-player-widget"
      className={`fixed z-40 pointer-events-auto select-none ${
        inRace
          ? 'bottom-2 left-1/2 -translate-x-1/2'
          : 'bottom-2 left-3 max-sm:top-[108px] max-sm:bottom-auto max-sm:left-3'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {expanded && (
        <div className="mb-2 w-80 max-w-[calc(100vw-24px)] rounded-xl bg-zinc-950/95 border border-zinc-700/90 shadow-2xl p-3 text-white">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2 mb-2">
            <div className="flex items-center gap-1.5">
              <Disc3
                className="w-4 h-4"
                style={{ color: playing ? current.accent : '#a1a1aa' }}
              />
              <span className="text-[11px] font-black italic uppercase tracking-wider">
                Asphalt 9 <span className="text-red-500">Radio</span>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono uppercase text-zinc-400">
                {loadingReal
                  ? `Loading ${realTracks.length}/20…`
                  : `${realTracks.length} Tracks · [N] Next`}
              </span>
              {onDisableRadio && (
                <button
                  type="button"
                  onClick={onDisableRadio}
                  aria-label="Remove Radio"
                  title="Remove Radio (Smoother FPS)"
                  className="p-0.5 rounded hover:bg-zinc-800 text-zinc-400 hover:text-red-400 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="mb-2.5 p-2 rounded-lg bg-zinc-900/90 border border-zinc-800 flex items-center gap-2.5">
            {current.artworkUrl ? (
              <img
                src={current.artworkUrl}
                alt=""
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-md object-cover shrink-0 border border-zinc-700"
              />
            ) : (
              <div
                className="w-11 h-11 rounded-md shrink-0 flex items-center justify-center bg-zinc-800 border border-zinc-700"
                style={{ borderColor: current.accent }}
              >
                <Disc3 className="w-5 h-5" style={{ color: current.accent }} />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-black truncate leading-tight">{current.title}</div>
              <div className="text-[10px] text-zinc-400 truncate">{current.artist || current.vibe}</div>
              <div className="flex items-center gap-1.5 mt-1">
                <span
                  className="text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded text-zinc-950"
                  style={{ backgroundColor: current.accent }}
                >
                  {current.vibe}
                </span>
                {current.isRemotePreview && (
                  <span className="text-[9px] font-mono text-zinc-400 tabular-nums">
                    {formatSec(progress.cur)} / {formatSec(progress.dur || 30)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {(current.isRemotePreview || current.isCustom) && (
            <div className="mb-2.5 px-0.5">
              <input
                type="range"
                min={0}
                max={100}
                step={0.5}
                value={progressPct}
                onChange={(e) => musicEngine.seekToRatio(Number(e.target.value) / 100)}
                aria-label="Seek Track"
                className="w-full h-1 accent-red-500 cursor-pointer"
              />
            </div>
          )}

          <div className="flex items-center justify-center gap-2 mb-2.5">
            <button
              type="button"
              onClick={() => musicEngine.toggleShuffle()}
              aria-label="Toggle Shuffle"
              title="Shuffle"
              className={`p-1.5 rounded-lg border cursor-pointer transition ${
                shuffle
                  ? 'bg-red-600/20 border-red-500 text-red-400'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              <Shuffle className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => musicEngine.prevTrack()}
              aria-label="Previous Song"
              className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 cursor-pointer"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => musicEngine.togglePlay()}
              aria-label={playing ? 'Pause Music' : 'Play Music'}
              className="px-4 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white cursor-pointer flex items-center gap-1"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
            </button>

            <button
              type="button"
              onClick={() => musicEngine.nextTrack()}
              aria-label="Next Song"
              className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => musicEngine.toggleRepeatOne()}
              aria-label="Repeat Current Track"
              title="Repeat Track"
              className={`p-1.5 rounded-lg border cursor-pointer transition ${
                repeatOne
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              <Repeat1 className="w-3.5 h-3.5" />
            </button>
          </div>

          <form onSubmit={handleSearch} className="flex gap-1.5 mb-2">
            <div className="relative flex-1">
              <Search className="w-3 h-3 text-zinc-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (!e.target.value.trim()) setSearchResults([]);
                }}
                placeholder="Search Asphalt 9 or any song"
                className="w-full pl-6 pr-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-[11px] text-white focus:outline-none focus:border-red-500"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-50 text-[10px] font-bold uppercase cursor-pointer"
            >
              {searching ? '…' : 'Go'}
            </button>
          </form>

          <div className="flex items-center justify-between mb-1 px-0.5">
            <span className="text-[9px] font-bold uppercase text-amber-400">
              {searchResults.length > 0
                ? `Search Results (${searchResults.length})`
                : `Asphalt 9 OST (${displayList.length})`}
            </span>
            {searchResults.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setSearchResults([]);
                  setSearchQuery('');
                }}
                className="text-[9px] text-zinc-400 hover:text-white underline cursor-pointer"
              >
                Show OST
              </button>
            ) : (
              offlineTracks.length > 0 &&
              realTracks.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowOffline((v) => !v)}
                  className="text-[9px] text-zinc-400 hover:text-white underline cursor-pointer"
                >
                  {showOffline ? 'Hide Synth' : 'Show Synth'}
                </button>
              )
            )}
          </div>

          <div className="flex flex-col gap-1 max-h-48 overflow-y-auto mb-2.5 pr-0.5">
            {displayList.map((tr) => {
              const active = tr.id === current.id;
              return (
                <button
                  key={tr.id}
                  onClick={() => {
                    if (searchResults.length > 0) {
                      musicEngine.addAndPlayTrack(tr);
                    } else {
                      musicEngine.selectTrack(tr.id, true);
                    }
                  }}
                  className={`w-full text-left px-2 py-1.5 rounded-lg border text-xs transition cursor-pointer flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-zinc-800/95 border-zinc-500 text-white'
                      : 'bg-zinc-900/60 border-zinc-800/80 text-zinc-300 hover:bg-zinc-800/70'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {tr.artworkUrl ? (
                      <img
                        src={tr.artworkUrl}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded object-cover shrink-0 border border-zinc-700"
                      />
                    ) : (
                      <span className="w-7 h-7 rounded shrink-0 flex items-center justify-center bg-zinc-800 border border-zinc-700">
                        <Disc3 className="w-3.5 h-3.5" style={{ color: tr.accent }} />
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="font-bold truncate leading-tight text-[11px]">{tr.title}</div>
                      <div className="text-[9px] text-zinc-400 truncate">
                        {tr.artist || tr.vibe} · {tr.isRemotePreview ? '30s Preview' : 'Full Track'}
                      </div>
                    </div>
                  </div>
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: tr.accent }}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 mb-2 px-1">
            <Volume2 className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={volume}
              onChange={(e) => musicEngine.setVolume(Number(e.target.value))}
              aria-label="Music Volume"
              className="flex-1 h-1.5 accent-red-500 cursor-pointer"
            />
            <span className="text-[10px] font-mono text-zinc-400 w-7 text-right">
              {Math.round(volume * 100)}%
            </span>
          </div>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-1.5 px-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-bold uppercase tracking-wider text-zinc-200 flex items-center justify-center gap-1.5 cursor-pointer transition"
          >
            <Upload className="w-3 h-3 text-emerald-400" />
            Load Full MP3 / Audio
          </button>
          <div className="mt-1.5 text-[9px] text-zinc-500 text-center">
            Asphalt 9: Legends soundtrack streams 30s previews & auto-advances
          </div>
        </div>
      )}

      <div className="flex items-center gap-1 bg-zinc-950/95 border border-zinc-700/90 rounded-lg px-2 py-1 shadow-xl text-white">
        <button
          onClick={() => musicEngine.prevTrack()}
          aria-label="Previous Song"
          title="Previous Song"
          className="p-1 rounded hover:bg-zinc-800 text-zinc-300 hover:text-white cursor-pointer"
        >
          <SkipBack className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={() => musicEngine.togglePlay()}
          aria-label={playing ? 'Pause Music' : 'Play Music'}
          title={playing ? 'Pause Music' : 'Play Music'}
          data-testid="music-play-toggle"
          className="p-1 rounded hover:bg-zinc-800 text-white cursor-pointer"
        >
          {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-white" />}
        </button>

        <button
          onClick={() => musicEngine.nextTrack()}
          aria-label="Next Song"
          title="Next Song [N]"
          data-testid="music-next-btn"
          className="p-1 rounded hover:bg-zinc-800 text-zinc-300 hover:text-white cursor-pointer"
        >
          <SkipForward className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1.5 pl-1.5 pr-1 py-0.5 border-l border-zinc-800 text-left cursor-pointer hover:bg-zinc-900 rounded-r"
          aria-label="Open Track List"
        >
          {current.artworkUrl ? (
            <img
              src={current.artworkUrl}
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-4 h-4 rounded-sm object-cover shrink-0"
            />
          ) : (
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: playing ? current.accent : '#71717a' }}
            />
          )}
          <div className="flex flex-col leading-none max-w-[140px]">
            <span className="text-[10px] font-bold tracking-wide truncate">{current.title}</span>
            <span className="text-[8px] text-zinc-400 truncate">
              {current.artist || 'Asphalt 9 OST'}
            </span>
          </div>
          {expanded ? (
            <ChevronDown className="w-3 h-3 text-zinc-400 shrink-0" />
          ) : (
            <ChevronUp className="w-3 h-3 text-zinc-400 shrink-0" />
          )}
        </button>

        {onDisableRadio && (
          <button
            type="button"
            onClick={onDisableRadio}
            aria-label="Turn Off Radio"
            title="Remove Radio (No Radio Mode)"
            data-testid="radio-remove-btn"
            className="p-1 ml-0.5 rounded hover:bg-zinc-800 text-zinc-400 hover:text-red-400 cursor-pointer border-l border-zinc-800"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
});

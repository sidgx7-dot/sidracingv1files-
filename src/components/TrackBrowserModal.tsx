import React, { useMemo, useState } from 'react';
import { TRACK_ROSTER, TrackSpec } from '../game/models/trackGenerator';
import { Translations } from '../game/i18n/translations';
import { Search, X, MapPin, Route, Infinity as InfinityIcon, Flag } from 'lucide-react';

interface TrackBrowserModalProps {
  selectedTrack: TrackSpec;
  t?: Translations;
  onSelect: (track: TrackSpec) => void;
  onClose: () => void;
}

type TrackFilter = 'All' | 'Free Drive' | 'Infinite Strips' | 'Circuits' | TrackSpec['difficulty'];

const FILTERS: TrackFilter[] = [
  'All',
  'Free Drive',
  'Infinite Strips',
  'Circuits',
  'High-Speed',
  'Technical',
  'Intermediate',
  'Beginner',
];

const DIFF_BADGES: Record<TrackSpec['difficulty'], string> = {
  Beginner: 'bg-emerald-950/90 text-emerald-300 border-emerald-700/60',
  Intermediate: 'bg-sky-950/90 text-sky-300 border-sky-700/60',
  Technical: 'bg-amber-950/90 text-amber-300 border-amber-700/60',
  'High-Speed': 'bg-red-950/90 text-red-300 border-red-700/60',
};

export const TrackBrowserModal: React.FC<TrackBrowserModalProps> = ({
  selectedTrack,
  t,
  onSelect,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<TrackFilter>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TRACK_ROSTER.filter((t) => {
      if (filter === 'Free Drive' && !t.isFreeDrive) return false;
      if (filter === 'Infinite Strips' && (!t.isInfinite || t.isFreeDrive)) return false;
      if (filter === 'Circuits' && (t.isInfinite || t.isFreeDrive)) return false;
      if (
        (filter === 'High-Speed' || filter === 'Technical' || filter === 'Intermediate' || filter === 'Beginner') &&
        t.difficulty !== filter
      ) {
        return false;
      }
      if (q) {
        const hay = `${t.name} ${t.location} ${t.tagline} ${t.difficulty}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [query, filter]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 md:p-6 pointer-events-auto"
      data-testid="track-browser-modal"
    >
      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-6xl h-[88vh] flex flex-col shadow-2xl overflow-hidden text-white">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800 bg-zinc-900/60">
          <div>
            <h2 className="text-xl font-black italic uppercase tracking-wider flex items-center gap-2">
              {t ? t.tracksTitle : `${TRACK_ROSTER.length} Unique Global Maps`}
              <span className="text-[11px] font-mono not-italic px-2 py-0.5 rounded bg-sky-600/20 text-sky-400 border border-sky-500/40">
                {filtered.length} / {TRACK_ROSTER.length}
              </span>
            </h2>
            <p className="text-xs text-zinc-400">
              {t ? t.tracksSubtitle : '15 infinite Vmax speed strips + 85 Grand Prix, Touge, Neon Street, Canyon & Snow circuits'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 cursor-pointer"
            aria-label="Close Track Browser"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 border-b border-zinc-800/80 flex flex-col gap-3 bg-zinc-950">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t ? t.searchTracksPlaceholder : 'Search Monza, Autobahn, Monaco, Spa, Suzuka, Japan...'}
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500"
              data-testid="track-search-input"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-md text-xs font-bold whitespace-nowrap cursor-pointer border transition ${
                  filter === f
                    ? 'bg-sky-600 border-sky-400 text-white'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {filtered.length === 0 ? (
            <div className="text-center py-16 text-zinc-500 text-sm">
              No circuits match your filter. Try clearing your search.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filtered.map((track) => {
                const isSelected = track.id === selectedTrack.id;
                return (
                  <button
                    key={track.id}
                    onClick={() => {
                      onSelect(track);
                      onClose();
                    }}
                    className={`text-left rounded-xl p-3.5 border transition cursor-pointer flex flex-col gap-2 ${
                      isSelected
                        ? 'bg-sky-950/45 border-sky-500 shadow-lg shadow-sky-600/20'
                        : 'bg-zinc-900/80 border-zinc-800 hover:border-zinc-600 hover:bg-zinc-900'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-black italic text-white truncate">{track.name}</div>
                        <div className="text-[11px] text-zinc-400 flex items-center gap-1 mt-0.5 truncate">
                          <MapPin className="w-3 h-3 text-red-400 shrink-0" />
                          <span className="truncate">{track.location}</span>
                        </div>
                      </div>
                      <span
                        className={`text-[9px] font-bold px-2 py-0.5 rounded border shrink-0 ${DIFF_BADGES[track.difficulty]}`}
                      >
                        {track.difficulty}
                      </span>
                    </div>

                    <p className="text-[11px] text-zinc-400 line-clamp-2 min-h-[30px]">{track.tagline}</p>

                    <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80 text-[11px] font-mono text-zinc-300">
                      <span className="flex items-center gap-1">
                        {track.isFreeDrive ? (
                          <>
                            <Route className="w-3.5 h-3.5 text-fuchsia-400" /> Open City
                          </>
                        ) : track.isInfinite ? (
                          <>
                            <InfinityIcon className="w-3.5 h-3.5 text-sky-400" /> Endless Strip
                          </>
                        ) : (
                          <>
                            <Route className="w-3.5 h-3.5 text-sky-400" /> {(track.lengthM / 1000).toFixed(2)} km
                          </>
                        )}
                      </span>
                      <span className="flex items-center gap-1">
                        <Flag className="w-3 h-3 text-amber-400" />
                        {track.isFreeDrive ? 'Free Drive' : track.isInfinite ? 'Vmax Test' : `${track.turns} turns`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

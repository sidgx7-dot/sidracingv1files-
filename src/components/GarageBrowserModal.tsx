import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { CAR_ROSTER, CarSpec } from '../game/physics/carSpecs';
import {
  clearStudioPortraitCache,
  fetchRealCarPhotoUrl,
  renderCarStudioPortrait,
} from '../game/models/carPhotoRenderer';
import { Translations } from '../game/i18n/translations';
import { Search, X, Gauge, Zap, Timer, Weight, Camera, Box } from 'lucide-react';

interface GarageBrowserModalProps {
  selectedCar: CarSpec;
  speedUnit: 'kmh' | 'mph';
  t: Translations;
  onSelect: (car: CarSpec) => void;
  onClose: () => void;
}

const CATEGORIES: ('All' | CarSpec['category'])[] = [
  'All',
  'Hypercar',
  'Supercar',
  'Track Special',
  'Electric EV',
  'Tuner / JDM',
  'Muscle',
  'Rally',
  'Classic',
];

type SortKey = 'default' | 'speed' | 'hp' | 'accel' | 'mass' | 'year' | 'brand';

const ROW_HEIGHT = 278;

interface GarageCarCardProps {
  car: CarSpec;
  isSelected: boolean;
  speedUnit: 'kmh' | 'mph';
  photoMode: 'real' | '3d';
  onSelect: (car: CarSpec) => void;
}

const GarageCarCard: React.FC<GarageCarCardProps> = React.memo(
  ({ car, isSelected, speedUnit, photoMode, onSelect }) => {
    const [studioUrl, setStudioUrl] = useState<string | null>(null);
    const [realPhotoUrl, setRealPhotoUrl] = useState<string | null>(null);
    const [imgFailed, setImgFailed] = useState(false);

    useEffect(() => {
      let active = true;
      const controller = new AbortController();

      if (photoMode === '3d') {
        const studioSnap = renderCarStudioPortrait(car, car.colorPresets[0]);
        if (active) setStudioUrl(studioSnap);
        setRealPhotoUrl(null);
      } else {
        setStudioUrl(null);
        setImgFailed(false);
        fetchRealCarPhotoUrl(car, controller.signal).then((url) => {
          if (active) {
            if (url) {
              setRealPhotoUrl(url);
            } else {
              const studioSnap = renderCarStudioPortrait(car, car.colorPresets[0]);
              if (active) setStudioUrl(studioSnap);
            }
          }
        });
      }

      return () => {
        active = false;
        controller.abort();
        setRealPhotoUrl(null);
        setStudioUrl(null);
      };
    }, [car, photoMode]);

    const displaySpeed =
      speedUnit === 'kmh'
        ? `${car.topSpeedKmh}`
        : `${Math.round(car.topSpeedKmh * 0.621371)}`;

    const showRealImg = photoMode === 'real' && realPhotoUrl && !imgFailed;

    return (
      <button
        onClick={() => onSelect(car)}
        data-testid={`garage-card-${car.id}`}
        className={`text-left rounded-xl overflow-hidden border transition cursor-pointer flex flex-col h-[266px] ${
          isSelected
            ? 'bg-red-950/45 border-red-500 shadow-lg shadow-red-600/20'
            : 'bg-zinc-900/85 border-zinc-800 hover:border-zinc-600 hover:bg-zinc-900'
        }`}
      >
        <div className="relative w-full h-[126px] bg-gradient-to-br from-zinc-900 via-zinc-950 to-slate-950 overflow-hidden border-b border-zinc-800/80 shrink-0">
          {!showRealImg && studioUrl && (
            <img
              src={studioUrl}
              alt={`${car.brand} ${car.name} 3D`}
              className="w-full h-full object-cover"
              decoding="async"
            />
          )}
          {!showRealImg && !studioUrl && (
            <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500 px-3 text-center">
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                {car.brand}
              </span>
              <span className="text-xs font-bold text-zinc-500 truncate max-w-full">{car.name}</span>
            </div>
          )}
          {showRealImg && (
            <img
              src={realPhotoUrl}
              alt={`${car.year} ${car.brand} ${car.name}`}
              referrerPolicy="no-referrer"
              onError={() => {
                setImgFailed(true);
                const snap = renderCarStudioPortrait(car, car.colorPresets[0]);
                setStudioUrl(snap);
              }}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-zinc-950/90 to-transparent pointer-events-none" />
          <span className="absolute top-2 left-2 text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-black/75 border border-zinc-700/80 text-zinc-200">
            {showRealImg ? 'REAL PHOTO' : photoMode === 'real' ? 'PHOTO' : '3D MODEL'}
          </span>
          <span
            className="absolute top-2 right-2 w-4 h-4 rounded-full border border-white/50 shadow"
            style={{ backgroundColor: car.colorPresets[0].bodyColor }}
          />
        </div>

        <div className="p-3 flex flex-col justify-between flex-1 min-h-0">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-red-400 truncate">
              {car.year} {car.brand}
            </div>
            <div className="text-sm font-black italic text-white truncate">{car.name}</div>
            <div className="text-[10px] text-zinc-400 truncate mt-0.5">
              {car.engineType} · {car.drivetrain}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1 text-center pt-1.5 border-t border-zinc-800/80">
            <div>
              <Gauge className="w-3 h-3 text-red-400 mx-auto" />
              <div className="text-[10px] font-mono font-bold text-zinc-100">{displaySpeed}</div>
            </div>
            <div>
              <Zap className="w-3 h-3 text-amber-400 mx-auto" />
              <div className="text-[10px] font-mono font-bold text-zinc-100">{car.maxHorsepower}</div>
            </div>
            <div>
              <Timer className="w-3 h-3 text-sky-400 mx-auto" />
              <div className="text-[10px] font-mono font-bold text-zinc-100">{car.zeroToHundredSec}s</div>
            </div>
            <div>
              <Weight className="w-3 h-3 text-emerald-400 mx-auto" />
              <div className="text-[10px] font-mono font-bold text-zinc-100">{car.mass}</div>
            </div>
          </div>
        </div>
      </button>
    );
  }
);

export const GarageBrowserModal: React.FC<GarageBrowserModalProps> = ({
  selectedCar,
  speedUnit,
  t,
  onSelect,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [category, setCategory] = useState<'All' | CarSpec['category']>('All');
  const [brand, setBrand] = useState('All');
  const [sortBy, setSortBy] = useState<SortKey>('default');
  const [photoMode, setPhotoMode] = useState<'real' | '3d'>('real');

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(560);
  const [columns, setColumns] = useState(4);

  const { allBrands, searchIndex } = useMemo(() => {
    const brandSet = new Set<string>();
    const idx = new Array<string>(CAR_ROSTER.length);
    for (let i = 0; i < CAR_ROSTER.length; i++) {
      const c = CAR_ROSTER[i];
      brandSet.add(c.brand);
      idx[i] = `${c.year} ${c.brand} ${c.name} ${c.engineType} ${c.category}`.toLowerCase();
    }
    return {
      allBrands: ['All', ...Array.from(brandSet).sort((a, b) => a.localeCompare(b))],
      searchIndex: idx,
    };
  }, []);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const list: CarSpec[] = [];
    for (let i = 0; i < CAR_ROSTER.length; i++) {
      const c = CAR_ROSTER[i];
      if (category !== 'All' && c.category !== category) continue;
      if (brand !== 'All' && c.brand !== brand) continue;
      if (q && !searchIndex[i].includes(q)) continue;
      list.push(c);
    }

    if (sortBy !== 'default') {
      list.sort((a, b) => {
        switch (sortBy) {
          case 'speed':
            return b.topSpeedKmh - a.topSpeedKmh;
          case 'hp':
            return b.maxHorsepower - a.maxHorsepower;
          case 'accel':
            return a.zeroToHundredSec - b.zeroToHundredSec;
          case 'mass':
            return a.mass - b.mass;
          case 'year':
            return b.year - a.year;
          case 'brand':
            return `${a.brand} ${a.name}`.localeCompare(`${b.brand} ${b.name}`);
          default:
            return 0;
        }
      });
    }
    return list;
  }, [deferredQuery, category, brand, sortBy, searchIndex]);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
      setScrollTop(0);
    }
  }, [deferredQuery, category, brand, sortBy]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const updateMetrics = () => {
      const w = el.clientWidth;
      const cols = w >= 1200 ? 4 : w >= 900 ? 3 : w >= 580 ? 2 : 1;
      setColumns(cols);
      setViewportHeight(el.clientHeight || 560);
    };

    updateMetrics();
    const ro = new ResizeObserver(updateMetrics);
    ro.observe(el);
    return () => {
      ro.disconnect();
      clearStudioPortraitCache();
    };
  }, []);

  const totalRows = Math.ceil(filtered.length / columns);
  const startRow = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - 1);
  const endRow = Math.min(totalRows - 1, Math.ceil((scrollTop + viewportHeight) / ROW_HEIGHT) + 1);
  const startIndex = startRow * columns;
  const endIndex = Math.min(filtered.length, (endRow + 1) * columns);
  const visibleSlice = filtered.slice(startIndex, endIndex);
  const topOffset = startRow * ROW_HEIGHT;
  const totalHeight = totalRows * ROW_HEIGHT;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 md:p-6 pointer-events-auto"
      data-testid="garage-browser-modal"
    >
      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-6xl h-[88vh] flex flex-col shadow-2xl overflow-hidden text-white">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800 bg-zinc-900/60">
          <div>
            <h2 className="text-xl font-black italic uppercase tracking-wider flex items-center gap-2">
              {t.garageTitle}
              <span className="text-[11px] font-mono not-italic px-2 py-0.5 rounded bg-red-600/20 text-red-400 border border-red-500/40">
                {filtered.length.toLocaleString()} / {CAR_ROSTER.length.toLocaleString()}
              </span>
            </h2>
            <p className="text-xs text-zinc-400">
              {allBrands.length - 1} manufacturers · {t.garageSubtitle}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg bg-zinc-900 border border-zinc-700 p-0.5 text-[11px] font-bold">
              <button
                onClick={() => setPhotoMode('real')}
                className={`px-2.5 py-1 rounded flex items-center gap-1 cursor-pointer transition ${
                  photoMode === 'real' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Camera className="w-3.5 h-3.5" /> {t.realPhotoMode}
              </button>
              <button
                onClick={() => setPhotoMode('3d')}
                className={`px-2.5 py-1 rounded flex items-center gap-1 cursor-pointer transition ${
                  photoMode === '3d' ? 'bg-sky-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Box className="w-3.5 h-3.5" /> {t.studio3dMode}
              </button>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 cursor-pointer"
              aria-label="Close Garage Browser"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 border-b border-zinc-800/80 flex flex-col gap-3 bg-zinc-950">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchCarsPlaceholder}
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                data-testid="garage-search-input"
              />
            </div>

            <select
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs font-semibold text-zinc-100 cursor-pointer"
              aria-label="Filter by Brand"
            >
              {allBrands.map((b) => (
                <option key={b} value={b}>
                  {b === 'All' ? t.allBrands : b}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs font-semibold text-zinc-100 cursor-pointer"
              aria-label="Sort Cars"
            >
              <option value="default">Featured Order</option>
              <option value="speed">Top Speed ↓</option>
              <option value="hp">Horsepower ↓</option>
              <option value="accel">0–100 km/h ↑</option>
              <option value="mass">Lightest ↑</option>
              <option value="year">Newest ↓</option>
              <option value="brand">Brand A–Z</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1 rounded-md text-xs font-bold whitespace-nowrap cursor-pointer border transition ${
                  category === cat
                    ? 'bg-red-600 border-red-400 text-white'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                {cat === 'All' ? t.allCategories : cat}
              </button>
            ))}
          </div>
        </div>

        <div
          ref={scrollContainerRef}
          onScroll={(e) => {
            const nextTop = e.currentTarget.scrollTop;
            requestAnimationFrame(() => setScrollTop(nextTop));
          }}
          className="flex-1 overflow-y-auto p-4 relative"
          data-testid="garage-virtual-scroll"
        >
          {filtered.length === 0 ? (
            <div className="text-center py-16 text-zinc-500 text-sm">
              No cars match your filters. Try clearing your search.
            </div>
          ) : (
            <div style={{ height: `${totalHeight}px`, position: 'relative' }}>
              <div
                style={{
                  transform: `translateY(${topOffset}px)`,
                  display: 'grid',
                  gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                  gap: '12px',
                }}
              >
                {visibleSlice.map((car) => (
                  <GarageCarCard
                    key={car.id}
                    car={car}
                    isSelected={car.id === selectedCar.id}
                    speedUnit={speedUnit}
                    photoMode={photoMode}
                    onSelect={(picked) => {
                      onSelect(picked);
                      onClose();
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

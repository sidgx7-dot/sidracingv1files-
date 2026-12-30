import React, { useEffect, useState } from 'react';

interface ResolutionControlProps {
  value: number;
  onChange: (scale: number) => void;
  compact?: boolean;
}

const PRESETS = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0];

export const ResolutionControl: React.FC<ResolutionControlProps> = ({
  value,
  onChange,
  compact = false,
}) => {
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  useEffect(() => {
    const handleResize = () => {
      setViewport({
        w: window.innerWidth || 1280,
        h: window.innerHeight || 720,
      });
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  const safeVal = Number.isFinite(value) ? Math.max(0.25, Math.min(2.0, value)) : 1.0;
  const pct = Math.round(safeVal * 100);
  const baseW = viewport.w;
  const baseH = viewport.h;
  const renderW = Math.max(160, Math.round(baseW * safeVal));
  const renderH = Math.max(90, Math.round(baseH * safeVal));

  const [widthDraft, setWidthDraft] = useState(String(renderW));
  const [editingWidth, setEditingWidth] = useState(false);

  useEffect(() => {
    if (!editingWidth) {
      setWidthDraft(String(renderW));
    }
  }, [renderW, editingWidth]);

  const clampScale = (n: number) => Math.round(Math.max(0.25, Math.min(2.0, n)) * 20) / 20;

  const commitWidthDraft = () => {
    setEditingWidth(false);
    const parsed = Number(widthDraft);
    if (Number.isFinite(parsed) && parsed >= 160 && baseW > 0) {
      const next = clampScale(parsed / baseW);
      onChange(next);
      setWidthDraft(String(Math.max(160, Math.round(baseW * next))));
    } else {
      setWidthDraft(String(renderW));
    }
  };

  return (
    <div
      data-testid="resolution-control"
      className={`flex flex-col gap-2 rounded-lg bg-zinc-900 border border-zinc-800 ${
        compact ? 'p-2.5' : 'p-2.5'
      }`}
    >
      <div className="flex items-center justify-between text-xs">
        <span className="text-zinc-200 font-medium">Resolution Scale</span>
        <span className="font-mono font-bold text-cyan-400 tabular-nums">
          {pct}% · {renderW}×{renderH}
        </span>
      </div>

      <input
        type="range"
        min={0.25}
        max={2.0}
        step={0.05}
        value={safeVal}
        onChange={(e) => onChange(clampScale(Number(e.target.value)))}
        aria-label="Resolution Scale"
        data-testid="resolution-slider"
        className="w-full h-1.5 accent-cyan-400 cursor-pointer"
      />

      <div className="grid grid-cols-6 gap-1">
        {PRESETS.map((preset) => {
          const active = Math.abs(safeVal - preset) < 0.03;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => onChange(preset)}
              className={`py-1 rounded text-[10px] font-bold font-mono cursor-pointer transition ${
                active
                  ? 'bg-cyan-500 text-zinc-950'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300'
              }`}
            >
              {Math.round(preset * 100)}%
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5 text-[10px] text-zinc-400">
        <span className="shrink-0">Custom Width:</span>
        <input
          type="number"
          min={160}
          max={Math.max(2560, Math.round(baseW * 2))}
          step={10}
          value={widthDraft}
          onFocus={() => setEditingWidth(true)}
          onChange={(e) => setWidthDraft(e.target.value)}
          onBlur={commitWidthDraft}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.currentTarget.blur();
            }
          }}
          aria-label="Custom Render Width"
          data-testid="resolution-width-input"
          className="w-20 px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-white font-mono text-[10px] focus:outline-none focus:border-cyan-400"
        />
        <span className="font-mono text-zinc-500">× {renderH}px</span>
      </div>
    </div>
  );
};

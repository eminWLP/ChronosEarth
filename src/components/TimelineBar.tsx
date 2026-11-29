import React, { useEffect, useState } from 'react';
import { Clock, Pause, Play } from 'lucide-react';
import type { TimeRangeOption } from '../types/intel';

interface TimelineBarProps {
  timeRange: TimeRangeOption;
  timelineHours: number;
  visibleCount: number;
  onSelectTimeRange: (range: TimeRangeOption) => void;
  onChangeTimelineHours: (hours: number) => void;
}

const PRESETS: Array<{ id: TimeRangeOption; label: string; hours: number }> = [
  { id: '24h', label: 'Son 24 Saat', hours: 24 },
  { id: '3d', label: 'Son 3 Gün', hours: 72 },
  { id: '7d', label: 'Son 7 Gün', hours: 168 },
];

export const TimelineBar: React.FC<TimelineBarProps> = ({
  timeRange,
  timelineHours,
  visibleCount,
  onSelectTimeRange,
  onChangeTimelineHours,
}) => {
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      onChangeTimelineHours(timelineHours >= 168 ? 6 : Math.min(168, timelineHours + 6));
    }, 650);
    return () => window.clearInterval(timer);
  }, [playing, timelineHours, onChangeTimelineHours]);

  const formattedWindow =
    timelineHours <= 24
      ? `Son ${timelineHours} Saat`
      : `Son ${(timelineHours / 24).toFixed(1)} Gün (${timelineHours} sa)`;

  const sliderProgress = Math.min(100, Math.max(0, ((timelineHours - 6) / (168 - 6)) * 100));

  return (
    <footer className="pointer-events-auto relative z-20 mx-3.5 mb-3 rounded-2xl px-5 py-2.5 liquid-glass-toolbar shadow-liquid-toolbar select-none">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setPlaying(false);
                onSelectTimeRange(preset.id);
              }}
              className={`rounded-full px-3 py-1 text-xs font-semibold apple-interactive ${
                timeRange === preset.id
                  ? 'border border-cyan-400/50 bg-cyan-500/25 text-white font-bold shadow-sm'
                  : 'content-item-surface text-slate-300 hover:text-white'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex flex-1 min-w-[240px] items-center gap-3.5">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white shadow-inner apple-interactive hover:bg-white/20"
            aria-label={playing ? 'Zaman akışını duraklat' : 'Zaman akışını oynat'}
          >
            {playing ? <Pause className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" /> : <Play className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />}
          </button>

          <input
            type="range"
            min={6}
            max={168}
            step={6}
            value={timelineHours}
            style={{ '--slider-progress': `${sliderProgress}%` } as React.CSSProperties}
            onChange={(e) => {
              setPlaying(false);
              onChangeTimelineHours(Number(e.target.value));
            }}
            className="intel-slider w-full"
            aria-label="Zaman çizelgesi saat aralığı"
          />
        </div>

        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 text-slate-200">
            <Clock className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            <span className="font-mono font-medium tabular-nums">{formattedWindow}</span>
          </div>
          <div className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-cyan-200">
            {visibleCount} olay gösteriliyor
          </div>
        </div>
      </div>
    </footer>
  );
};

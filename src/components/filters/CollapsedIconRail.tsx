import React from 'react';
import { Anchor, Building2, ChevronRight, Flame, Layers } from 'lucide-react';
import type { FilterState } from '../../types/intel';

interface CollapsedIconRailProps {
  filters: FilterState;
  onExpand: () => void;
  onToggleProvinces: () => void;
  onToggleChokepoints: () => void;
  onToggleEventDensity: () => void;
}

export const CollapsedIconRail: React.FC<CollapsedIconRailProps> = ({
  filters,
  onExpand,
  onToggleProvinces,
  onToggleChokepoints,
  onToggleEventDensity,
}) => (
  <aside
    aria-label="Katman ve filtre hızlı erişim rayı"
    className="pointer-events-auto relative z-20 ml-3 mt-2.5 flex w-11 flex-col items-center gap-2 rounded-2xl p-1.5 obsidian-panel self-start select-none animate-panel-enter"
  >
    <button
      type="button"
      onClick={onExpand}
      className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-cyan-300 apple-interactive hover:bg-white/20 hover:text-white"
      aria-label="Katman panelini aç"
      title="Katmanlar & İller panelini aç"
    >
      <Layers className="h-4 w-4" aria-hidden="true" />
    </button>
    <div className="h-px w-6 bg-white/10" aria-hidden="true" />
    <button
      type="button"
      onClick={onToggleProvinces}
      aria-pressed={filters.showProvinces}
      aria-label="İl ve bölge sınırlarını aç veya kapat"
      title="İl & Bölge Vektörleri"
      className={`flex h-8 w-8 items-center justify-center rounded-xl border apple-interactive ${
        filters.showProvinces
          ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
          : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
      }`}
    >
      <Building2 className="h-4 w-4" aria-hidden="true" />
    </button>
    <button
      type="button"
      onClick={onToggleChokepoints}
      aria-pressed={filters.showChokepoints}
      aria-label="Stratejik boğazlar katmanını aç veya kapat"
      title="Stratejik Boğazlar & Kanallar"
      className={`flex h-8 w-8 items-center justify-center rounded-xl border apple-interactive ${
        filters.showChokepoints
          ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
          : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
      }`}
    >
      <Anchor className="h-4 w-4" aria-hidden="true" />
    </button>
    <button
      type="button"
      onClick={onToggleEventDensity}
      aria-pressed={filters.showEventDensity}
      aria-label="Olay yoğunluğu katmanını aç veya kapat"
      title="Olay Yoğunluğu"
      className={`flex h-8 w-8 items-center justify-center rounded-xl border apple-interactive ${
        filters.showEventDensity
          ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
          : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
      }`}
    >
      <Flame className="h-4 w-4" aria-hidden="true" />
    </button>
    <button
      type="button"
      onClick={onExpand}
      className="mt-1 flex h-7 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
      aria-label="Paneli genişlet"
      title="Paneli genişlet"
    >
      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  </aside>
);

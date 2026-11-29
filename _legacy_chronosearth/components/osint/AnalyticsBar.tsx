'use client'

import type { FC } from 'react'
import type { EventCategory } from '@/types/event'
import { getCategoryIcon, IconAlert } from '@/lib/utils/icons'

interface AnalyticsBarProps {
  counts: {
    total: number
    conflict: number
    diplomacy: number
    cyber: number
    disaster: number
  }
  activeCategory: EventCategory | 'all'
  onSelectCategory: (cat: EventCategory | 'all') => void
  defconMode?: boolean
  onToggleDefcon?: () => void
}

export const AnalyticsBar: FC<AnalyticsBarProps> = ({
  counts,
  activeCategory,
  onSelectCategory,
  defconMode = false,
  onToggleDefcon,
}) => {
  const items: Array<{
    category: EventCategory | 'all'
    label: string
    count: number
    color: string
    activeBg: string
  }> = [
    {
      category: 'all',
      label: 'Toplam',
      count: counts.total,
      color: 'text-zinc-200',
      activeBg: 'bg-zinc-800/80 border-zinc-500/60',
    },
    {
      category: 'conflict',
      label: 'Çatışma',
      count: counts.conflict,
      color: 'text-red-400',
      activeBg: 'bg-red-500/15 border-red-500/50',
    },
    {
      category: 'diplomacy',
      label: 'Diplomasi',
      count: counts.diplomacy,
      color: 'text-blue-400',
      activeBg: 'bg-blue-500/15 border-blue-500/50',
    },
    {
      category: 'cyber',
      label: 'Siber',
      count: counts.cyber,
      color: 'text-yellow-400',
      activeBg: 'bg-yellow-500/15 border-yellow-500/50',
    },
    {
      category: 'disaster',
      label: 'Afet',
      count: counts.disaster,
      color: 'text-orange-400',
      activeBg: 'bg-orange-500/15 border-orange-500/50',
    },
  ]

  return (
    <div
      role="toolbar"
      aria-label="Kategori Analiz Çubuğu"
      className="fixed left-1/2 top-[42px] z-30 hidden -translate-x-1/2 items-center gap-1 rounded-full border border-white/[0.08] bg-zinc-950/85 px-1.5 py-1 shadow-2xl backdrop-blur-xl md:flex"
    >
      {items.map((item) => {
        const isActive = activeCategory === item.category
        return (
          <button
            key={item.category}
            onClick={() => onSelectCategory(item.category)}
            className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all duration-150 border ${
              isActive
                ? `${item.activeBg} ${item.color}`
                : 'border-transparent text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-300'
            }`}
            aria-pressed={isActive}
          >
            <span className="flex items-center justify-center h-3.5 w-3.5" aria-hidden="true">
              {getCategoryIcon(item.category, 'h-3.5 w-3.5')}
            </span>
            <span className="hidden lg:inline">{item.label}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums min-w-[20px] text-center ${
                isActive ? 'bg-white/10' : 'bg-white/[0.04] text-zinc-500'
              }`}
            >
              {item.count}
            </span>
          </button>
        )
      })}

      {/* DEFCON Butonu */}
      {onToggleDefcon && (
        <>
          <div className="h-4 w-[1px] bg-white/15 mx-0.5" aria-hidden="true" />
          <button
            onClick={onToggleDefcon}
            title={
              defconMode
                ? 'DEFCON 1 Alarmını Kapat (Tüm Olayları Göster)'
                : 'DEFCON 1 Alarmını Başlat (Sadece Seviye 3 Kritik Tehditler)'
            }
            aria-pressed={defconMode}
            className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-black transition-all duration-150 border tracking-wider ${
              defconMode
                ? 'bg-red-600 text-white border-red-400 shadow-[0_0_20px_rgba(239,68,68,0.6)] animate-pulse'
                : 'border-red-500/30 bg-red-950/20 text-red-500 hover:bg-red-500/15 hover:text-red-300 hover:border-red-500/50'
            }`}
          >
            <IconAlert className={`h-3 w-3 ${defconMode ? 'text-white' : 'text-red-400'}`} />
            <span>DEFCON 1</span>
          </button>
        </>
      )}
    </div>
  )
}

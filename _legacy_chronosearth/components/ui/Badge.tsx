'use client'

import type { FC } from 'react'
import { CATEGORY_LABELS } from '@/types/event'
import { CATEGORY_BG_CLASSES } from '@/lib/utils/categoryColors'
import type { EventCategory } from '@/types/event'
import { getCategoryIcon } from '@/lib/utils/icons'

interface BadgeProps {
  category: EventCategory
  size?: 'sm' | 'md'
  showIcon?: boolean
}

export const Badge: FC<BadgeProps> = ({ category, size = 'sm', showIcon = false }) => {
  const colorClass = CATEGORY_BG_CLASSES[category]
  const sizeClass = size === 'sm' ? 'text-xs px-1.5 py-0.5' : 'text-sm px-2 py-1'

  return (
    <span
      className={`inline-flex items-center gap-1 rounded border font-medium ${colorClass} ${sizeClass}`}
    >
      {showIcon && (
        <span aria-hidden="true" className="inline-flex items-center">
          {getCategoryIcon(category, 'h-3 w-3')}
        </span>
      )}
      {CATEGORY_LABELS[category]}
    </span>
  )
}

'use client'

import type { FC } from 'react'

export const Spinner: FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      role="status"
      aria-label="Yükleniyor"
      className={`inline-block animate-spin rounded-full border-2 border-white/[0.08] border-t-blue-500 ${className}`}
    >
      <span className="sr-only">Yükleniyor...</span>
    </div>
  )
}

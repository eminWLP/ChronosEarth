'use client'

import type { FC, ReactNode } from 'react'

interface TooltipProps {
  content: ReactNode
  children: ReactNode
}

export const Tooltip: FC<TooltipProps> = ({ content, children }) => {
  return (
    <div className="group relative inline-flex">
      {children}
      <div
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-zinc-800 px-3 py-1.5 text-xs text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100"
      >
        {content}
        <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-zinc-800" />
      </div>
    </div>
  )
}

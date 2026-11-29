'use client'

import { useEffect, type FC } from 'react'

export interface ToastMessage {
  id: string
  title: string
  description?: string
  type: 'info' | 'success' | 'warning' | 'error'
}

interface ToastProps {
  toast: ToastMessage | null
  onClose: () => void
}

const TYPE_CONFIG: Record<
  ToastMessage['type'],
  { border: string; bg: string; dot: string; iconBg: string }
> = {
  info: {
    border: 'border-blue-500/30',
    bg: 'bg-blue-950/90',
    dot: 'bg-blue-400',
    iconBg: 'bg-blue-500',
  },
  success: {
    border: 'border-green-500/30',
    bg: 'bg-green-950/90',
    dot: 'bg-green-400',
    iconBg: 'bg-green-500',
  },
  warning: {
    border: 'border-amber-500/30',
    bg: 'bg-amber-950/90',
    dot: 'bg-amber-400',
    iconBg: 'bg-amber-500',
  },
  error: {
    border: 'border-red-500/30',
    bg: 'bg-red-950/90',
    dot: 'bg-red-400',
    iconBg: 'bg-red-500',
  },
}

const TYPE_ICONS: Record<ToastMessage['type'], string> = {
  info: 'ℹ',
  success: '✓',
  warning: '⚠',
  error: '✕',
}

export const Toast: FC<ToastProps> = ({ toast, onClose }) => {
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(onClose, 4500)
    return () => clearTimeout(timer)
  }, [toast, onClose])

  if (!toast) return null

  const config = TYPE_CONFIG[toast.type]

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`toast-in fixed right-4 top-14 z-50 flex items-start gap-2.5 rounded-xl border p-3 shadow-2xl backdrop-blur-xl max-w-[300px] overflow-hidden ${config.border} ${config.bg}`}
    >
      {/* Tip ikonu */}
      <div
        className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-black text-zinc-950 ${config.iconBg}`}
        aria-hidden="true"
      >
        {TYPE_ICONS[toast.type]}
      </div>

      {/* İçerik */}
      <div className="flex-1 min-w-0">
        <h4 className="text-xs font-bold text-white leading-tight">{toast.title}</h4>
        {toast.description && (
          <p className="mt-0.5 text-[10px] text-zinc-400 leading-relaxed">{toast.description}</p>
        )}
      </div>

      {/* Kapat */}
      <button
        onClick={onClose}
        className="flex-shrink-0 rounded p-0.5 text-zinc-600 transition-colors hover:text-white"
        aria-label="Bildirimi kapat"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-3 w-3">
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </button>

      {/* Progress bar */}
      <div
        className={`absolute bottom-0 left-0 h-0.5 ${config.dot} opacity-40`}
        style={{
          width: '100%',
          animation: 'shrink-width 4.5s linear forwards',
        }}
        aria-hidden="true"
      />
    </div>
  )
}

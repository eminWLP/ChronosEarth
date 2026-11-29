'use client'

import React, { useState, useMemo, type FC } from 'react'
import type { WorldEvent } from '@/types/event'
import {
  buildOntologyGraph,
  searchAround,
} from '@/lib/ontology/ontologyEngine'
import type {
  OntologyEntity,
  OntologyEntityType,
  OntologyEdgeType,
} from '@/types/ontology'
import { soundEngine } from '@/lib/utils/audio'
import { IconGraph, IconTarget, IconGlobe } from '@/lib/utils/icons'

interface GraphViewModalProps {
  isOpen: boolean
  onClose: () => void
  events: WorldEvent[]
  initialRootId?: string | null
  onFocusCoordinates?: (lat: number, lng: number, title: string) => void
}

const ENTITY_ICONS: Record<OntologyEntityType, string> = {
  ACTOR: 'ACT',
  ASSET: 'AST',
  INCIDENT: 'INC',
  CYBER_NODE: 'C2',
}

const ENTITY_COLORS: Record<OntologyEntityType, { border: string; bg: string; text: string }> = {
  ACTOR: { border: 'border-blue-500/50', bg: 'bg-blue-950/80', text: 'text-blue-300' },
  ASSET: { border: 'border-cyan-500/50', bg: 'bg-cyan-950/80', text: 'text-cyan-300' },
  INCIDENT: { border: 'border-amber-500/50', bg: 'bg-amber-950/80', text: 'text-amber-300' },
  CYBER_NODE: { border: 'border-purple-500/50', bg: 'bg-purple-950/80', text: 'text-purple-300' },
}

const EDGE_COLORS: Record<OntologyEdgeType, string> = {
  DISRUPTS: '#ef4444',
  THREATENS: '#f97316',
  TARGETS: '#a855f7',
  LOCATED_IN: '#475569',
  CONTROLS: '#3b82f6',
  ASSOCIATED_WITH: '#10b981',
}

export const GraphViewModal: FC<GraphViewModalProps> = ({
  isOpen,
  onClose,
  events,
  initialRootId,
  onFocusCoordinates,
}) => {
  const [depth, setDepth] = useState<1 | 2>(1)
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null)
  const [filterType, setFilterType] = useState<OntologyEntityType | 'ALL'>('ALL')

  // 1. Ontoloji Grafını Oluştur (Memoized)
  const graph = useMemo(() => {
    return buildOntologyGraph({ events })
  }, [events])

  // 2. Kök Varlık Belirle
  const effectiveRootId = useMemo(() => {
    if (selectedEntityId && graph.entities.some((e) => e.id === selectedEntityId)) {
      return selectedEntityId
    }
    if (initialRootId && graph.entities.some((e) => e.id === initialRootId)) {
      return initialRootId
    }
    // Varsayılan: En çok bağlantıya sahip varlık veya ilk olay
    let maxConnections = -1
    let bestId = graph.entities[0]?.id || ''
    for (const [id, edgeIds] of Object.entries(graph.adjacency)) {
      if (edgeIds.length > maxConnections) {
        maxConnections = edgeIds.length
        bestId = id
      }
    }
    return bestId
  }, [graph, selectedEntityId, initialRootId])

  // 3. Search Around Sorgusu
  const searchResult = useMemo(() => {
    if (!effectiveRootId) return null
    return searchAround(graph, effectiveRootId, depth)
  }, [graph, effectiveRootId, depth])

  // Seçili Düğüm Detayı
  const activeEntity = useMemo(() => {
    const targetId = selectedEntityId || effectiveRootId
    return graph.entities.find((e) => e.id === targetId) || null
  }, [graph, selectedEntityId, effectiveRootId])

  if (!isOpen) return null

  // Filtre uygulanmış varlıklar
  const visibleEntities = (searchResult?.entities || []).filter((ent) => {
    if (ent.id === effectiveRootId) return true // Kök daima görünür
    if (filterType === 'ALL') return true
    return ent.type === filterType
  })

  // SVG Görselleştirme Koordinat Hesaplaması (Merkez Odaklı Polar Layout)
  const width = 640
  const height = 480
  const cx = width / 2
  const cy = height / 2

  const nodePositions = new Map<string, { x: number; y: number }>()
  nodePositions.set(effectiveRootId, { x: cx, y: cy })

  const otherNodes = visibleEntities.filter((e) => e.id !== effectiveRootId)
  const totalOther = otherNodes.length

  otherNodes.forEach((node, idx) => {
    // 1. derece ve 2. derece yarıçap ayrımı
    const isDirectNeighbor = (graph.adjacency[effectiveRootId] || []).some((edgeId) => {
      const edge = graph.edges.find((e) => e.id === edgeId)
      return edge && (edge.sourceId === node.id || edge.targetId === node.id)
    })

    const radius = isDirectNeighbor ? 140 : 210
    const angle = (idx / Math.max(1, totalOther)) * 2 * Math.PI - Math.PI / 2
    const x = cx + radius * Math.cos(angle)
    const y = cy + radius * Math.sin(angle)
    nodePositions.set(node.id, { x, y })
  })

  const handleSelectNode = (entity: OntologyEntity) => {
    soundEngine.playLockBeep()
    setSelectedEntityId(entity.id)
  }

  const handleFocus = (entity: OntologyEntity) => {
    if (entity.lat !== undefined && entity.lng !== undefined && onFocusCoordinates) {
      onFocusCoordinates(entity.lat, entity.lng, entity.label)
      onClose()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-black/85 backdrop-blur-lg">
      <div
        role="dialog"
        aria-label="Palantir Derecesi Çizge ve Ontoloji Analizcisi"
        className="relative flex flex-col w-full max-w-6xl h-[90vh] rounded-2xl border border-white/10 bg-zinc-950/98 shadow-[0_25px_70px_rgba(0,0,0,0.95)] backdrop-blur-2xl overflow-hidden font-mono"
      >
        {/* Üst Başlık Barı */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 bg-black/40">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/25 text-base">
              <IconGraph className="h-4 w-4" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white tracking-wider">
                  PALANTIR GOTHAM ÇİZGE VE İLİŞKİSEL ONTOLOJİ ANALİZCİSİ
                </h2>
                <span className="rounded bg-cyan-500/20 px-2 py-0.5 text-[10px] font-semibold text-cyan-300 border border-cyan-500/30">
                  SEARCH AROUND BFS
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">
                Kriz merkezleri, kritik boğazlar, C2 siber düğümleri ve etki yarıçapı matrisi
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Derinlik Seçici (1. / 2. Derece) */}
            <div className="flex items-center bg-zinc-900 border border-white/10 rounded-lg p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setDepth(1)}
                className={`px-3 py-1 rounded-md transition-all ${
                  depth === 1
                    ? 'bg-cyan-500 text-black font-bold shadow'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                1. Derece (Doğrudan)
              </button>
              <button
                type="button"
                onClick={() => setDepth(2)}
                className={`px-3 py-1 rounded-md transition-all ${
                  depth === 2
                    ? 'bg-cyan-500 text-black font-bold shadow'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                2. Derece (Genişletilmiş)
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white transition-colors"
              aria-label="Kapat"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Gövde: Sol Çizge Tuvali + Sağ Müfettiş Paneli */}
        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* Sol Panel: Çizge Tuvali ve Filtreler */}
          <div className="flex flex-col flex-1 border-r border-white/10 bg-gradient-to-b from-zinc-950 via-zinc-900/60 to-black relative">
            {/* Filtre Barı */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-white/5 bg-zinc-900/40 text-[11px]">
              <div className="flex items-center gap-1.5">
                <span className="text-zinc-500 uppercase tracking-wider font-semibold">Filtrele:</span>
                {(['ALL', 'INCIDENT', 'ASSET', 'CYBER_NODE', 'ACTOR'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFilterType(t)}
                    className={`px-2.5 py-1 rounded border transition-colors ${
                      filterType === t
                        ? 'border-cyan-500 bg-cyan-500/20 text-cyan-300 font-bold'
                        : 'border-white/5 bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800'
                    }`}
                  >
                    {t === 'ALL' && 'Tümü'}
                    {t === 'INCIDENT' && 'Olaylar'}
                    {t === 'ASSET' && 'Altyapı'}
                    {t === 'CYBER_NODE' && 'Siber C2'}
                    {t === 'ACTOR' && 'Aktörler'}
                  </button>
                ))}
              </div>

              {/* Tehdit Skoru Göstergesi */}
              {searchResult && (
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400">Etki / Tehdit Skoru:</span>
                  <div className="flex items-center gap-1.5 bg-black/60 border border-white/10 px-2 py-0.5 rounded font-bold">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        searchResult.threatScore > 65
                          ? 'bg-red-500 animate-pulse'
                          : searchResult.threatScore > 35
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                    />
                    <span
                      className={
                        searchResult.threatScore > 65
                          ? 'text-red-400'
                          : searchResult.threatScore > 35
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                      }
                    >
                      {searchResult.threatScore} / 100
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* SVG Çizge Alanı */}
            <div className="flex-1 flex items-center justify-center p-2 relative overflow-hidden select-none">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="w-full h-full max-h-[560px]"
                style={{ filter: 'drop-shadow(0 0 10px rgba(0,0,0,0.5))' }}
              >
                <defs>
                  <radialGradient id="graphBgGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.08" />
                    <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
                  </radialGradient>
                  {/* Ok Uçları */}
                  {Object.entries(EDGE_COLORS).map(([type, color]) => (
                    <marker
                      key={type}
                      id={`arrow-${type}`}
                      viewBox="0 0 10 10"
                      refX="18"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 0 L 10 5 L 0 10 z" fill={color} opacity={0.8} />
                    </marker>
                  ))}
                </defs>

                {/* Merkez Işıma Çemberleri */}
                <circle cx={cx} cy={cy} r="210" fill="url(#graphBgGlow)" />
                <circle cx={cx} cy={cy} r="140" fill="none" stroke="rgba(255,255,255,0.05)" strokeDasharray="4 4" />
                <circle cx={cx} cy={cy} r="210" fill="none" stroke="rgba(255,255,255,0.03)" strokeDasharray="4 4" />

                {/* Kenarlar (Edges) */}
                {(searchResult?.edges || []).map((edge) => {
                  const p1 = nodePositions.get(edge.sourceId)
                  const p2 = nodePositions.get(edge.targetId)
                  if (!p1 || !p2) return null

                  const edgeColor = EDGE_COLORS[edge.type] || '#94a3b8'
                  const isCritical = edge.type === 'DISRUPTS' || edge.type === 'THREATENS'

                  return (
                    <g key={edge.id} className="transition-opacity hover:opacity-100">
                      <line
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        stroke={edgeColor}
                        strokeWidth={Math.max(1, edge.weight * 2.5)}
                        strokeOpacity={0.65}
                        strokeDasharray={isCritical ? '4 2' : undefined}
                        markerEnd={`url(#arrow-${edge.type})`}
                      />
                    </g>
                  )
                })}

                {/* Düğümler (Nodes) */}
                {visibleEntities.map((entity) => {
                  const pos = nodePositions.get(entity.id)
                  if (!pos) return null

                  const isRoot = entity.id === effectiveRootId
                  const isSelected = entity.id === (selectedEntityId || effectiveRootId)
                  const style = ENTITY_COLORS[entity.type] || ENTITY_COLORS.INCIDENT

                  return (
                    <g
                      key={entity.id}
                      transform={`translate(${pos.x}, ${pos.y})`}
                      className="cursor-pointer group"
                      onClick={() => handleSelectNode(entity)}
                    >
                      {/* Düğüm Dış Halkası (Seçili veya Kök) */}
                      {isRoot && (
                        <circle
                          r="28"
                          fill="none"
                          stroke="#06b6d4"
                          strokeWidth="2"
                          strokeDasharray="6 3"
                          className="animate-spin"
                          style={{ animationDuration: '10s' }}
                        />
                      )}
                      {isSelected && !isRoot && (
                        <circle
                          r="22"
                          fill="none"
                          stroke="#38bdf8"
                          strokeWidth="1.5"
                          opacity="0.8"
                        />
                      )}

                      {/* Düğüm Gövdesi */}
                      <circle
                        r={isRoot ? '20' : '15'}
                        fill={isRoot ? '#082f49' : '#09090b'}
                        stroke={isRoot ? '#38bdf8' : style.text.replace('text-', '#')}
                        strokeWidth={isRoot ? '2.5' : '1.5'}
                        className="transition-transform group-hover:scale-125"
                      />

                      {/* İkon */}
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={isRoot ? '12' : '10'}
                        className="pointer-events-none"
                      >
                        {ENTITY_ICONS[entity.type]}
                      </text>

                      {/* Etiket */}
                      <text
                        y={isRoot ? '32' : '25'}
                        textAnchor="middle"
                        fontSize="9"
                        fill="#cbd5e1"
                        className="pointer-events-none font-bold"
                        style={{ textShadow: '0 1px 3px rgba(0,0,0,0.9)' }}
                      >
                        {entity.label.length > 18 ? `${entity.label.slice(0, 16)}…` : entity.label}
                      </text>
                    </g>
                  )
                })}
              </svg>

              {/* Alt Bilgi Lejantı */}
              <div className="absolute bottom-2 left-4 flex flex-wrap items-center gap-3 text-[10px] text-zinc-400 bg-black/70 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-red-500" /> DISRUPTS
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-orange-500" /> THREATENS
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-purple-500" /> TARGETS
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-slate-500" /> LOCATED_IN
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" /> ASSOCIATED
                </span>
              </div>
            </div>
          </div>

          {/* Sağ Panel: Varlık Müfettişi (Inspector HUD) */}
          <div className="w-80 border-l border-white/10 bg-zinc-950 p-4 flex flex-col justify-between overflow-y-auto">
            {activeEntity ? (
              <div className="space-y-4">
                {/* Varlık Başlığı */}
                <div className="border-b border-white/10 pb-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">
                      {activeEntity.type}
                    </span>
                    {activeEntity.severity && (
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                          activeEntity.severity === 3
                            ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                            : activeEntity.severity === 2
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                        }`}
                      >
                        Şiddet Seviye {activeEntity.severity}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-white leading-snug">
                    {activeEntity.label}
                  </h3>
                  {activeEntity.countryCode && (
                    <p className="text-xs text-zinc-400 mt-1">
                      Ülke: <span className="text-zinc-200">{activeEntity.countryCode}</span>
                    </p>
                  )}
                </div>

                {/* Özet Metrikler */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded bg-zinc-900 border border-white/5">
                    <div className="text-[10px] text-zinc-500">Bağlantı Sayısı</div>
                    <div className="text-base font-bold text-cyan-400">
                      {(graph.adjacency[activeEntity.id] || []).length}
                    </div>
                  </div>
                  <div className="p-2 rounded bg-zinc-900 border border-white/5">
                    <div className="text-[10px] text-zinc-500">Kategori</div>
                    <div className="text-xs font-semibold text-zinc-300 truncate">
                      {activeEntity.category || 'Belirtilmemiş'}
                    </div>
                  </div>
                </div>

                {/* Koordinatlar */}
                {activeEntity.lat !== undefined && activeEntity.lng !== undefined && (
                  <div className="p-2.5 rounded bg-zinc-900/80 border border-white/5 text-xs space-y-1">
                    <div className="text-[10px] text-zinc-500 uppercase">Coğrafi Koordinat</div>
                    <div className="font-mono text-zinc-300">
                      {activeEntity.lat.toFixed(4)}°, {activeEntity.lng.toFixed(4)}°
                    </div>
                  </div>
                )}

                {/* Bağlı Kenarlar Listesi */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                    Doğrudan İlişkiler (Edges)
                  </div>
                  <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                    {(graph.adjacency[activeEntity.id] || []).map((edgeId) => {
                      const edge = graph.edges.find((e) => e.id === edgeId)
                      if (!edge) return null
                      const otherId = edge.sourceId === activeEntity.id ? edge.targetId : edge.sourceId
                      const other = graph.entities.find((e) => e.id === otherId)
                      if (!other) return null

                      return (
                        <div
                          key={edge.id}
                          onClick={() => handleSelectNode(other)}
                          className="flex items-center justify-between p-1.5 rounded bg-zinc-900/50 hover:bg-zinc-800 border border-white/5 cursor-pointer text-[11px] transition-colors"
                        >
                          <span className="text-zinc-300 truncate max-w-[130px]">
                            {other.label}
                          </span>
                          <span
                            className="text-[9px] px-1.5 py-0.5 rounded font-bold"
                            style={{
                              backgroundColor: `${EDGE_COLORS[edge.type]}22`,
                              color: EDGE_COLORS[edge.type],
                            }}
                          >
                            {edge.type}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center text-xs text-zinc-500 py-10">
                İncelemek için çizgeden bir düğüm seçin.
              </div>
            )}

            {/* Aksiyon Butonları */}
            <div className="pt-3 border-t border-white/10 space-y-2">
              {activeEntity && activeEntity.id !== effectiveRootId && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playLockBeep()
                    setSelectedEntityId(activeEntity.id)
                  }}
                  className="w-full py-2 px-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-black font-bold text-xs transition-colors flex items-center justify-center gap-1.5 shadow"
                >
                  <IconTarget className="h-3.5 w-3.5" />
                  <span>Bu Varlığı Merkez Yap</span>
                </button>
              )}

              {activeEntity?.lat !== undefined && activeEntity?.lng !== undefined && (
                <button
                  type="button"
                  onClick={() => handleFocus(activeEntity)}
                  className="w-full py-2 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white font-medium text-xs transition-colors flex items-center justify-center gap-1.5 border border-white/10"
                >
                  <IconGlobe className="h-3.5 w-3.5 text-cyan-400" />
                  <span>3D Kürede Odaklan</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

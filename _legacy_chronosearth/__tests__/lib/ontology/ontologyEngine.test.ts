import { describe, it, expect } from 'vitest'
import { buildOntologyGraph, searchAround } from '@/lib/ontology/ontologyEngine'
import type { WorldEvent } from '@/types/event'
import type { StrategicAsset } from '@/lib/data/infrastructure'
import type { StrategicChokepoint } from '@/lib/data/chokepoints'

describe('ontologyEngine — Palantir Ontoloji ve Çizge Motoru', () => {
  const mockChokepoint: StrategicChokepoint = {
    id: 'hormuz-test',
    name: 'Hürmüz Test Boğazı',
    region: 'Körfez',
    lat: 26.5,
    lng: 56.5,
    significance: 'Stratejik petrol geçişi',
    monitoringRadiusKm: 300,
  }

  const mockAsset: StrategicAsset = {
    id: 'infra-test-1',
    name: 'Test Enerji Terminali',
    type: 'nuclear',
    lat: 26.0,
    lng: 56.0,
    country: 'İran',
    details: 'Test tesisi',
    status: 'YÜKSEK GÜVENLİK',
  }

  const mockEvents: WorldEvent[] = [
    {
      id: 'ev-1',
      title: 'Boğaz Yakınında Füze Tatbikatı',
      description: 'Hürmüz açıklarında füze atışları tespit edildi.',
      category: 'conflict',
      lat: 26.4,
      lng: 56.4, // Hürmüz boğazına ~15 km uzaklıkta
      country: 'İran',
      targetCountry: 'BAE',
      source: 'GDELT',
      timestamp: '2026-03-30T10:00:00Z',
      severity: 3,
    },
    {
      id: 'ev-2',
      title: 'İkinci Donanma Hareketi',
      description: 'Aynı bölgede ikinci gemi hareketi.',
      category: 'conflict',
      lat: 26.45,
      lng: 56.45, // ev-1'e çok yakın (< 20 km)
      country: 'İran',
      source: 'GDELT',
      timestamp: '2026-03-30T11:00:00Z',
      severity: 2,
    },
    {
      id: 'ev-3',
      title: 'C2 Botnet Saldırısı',
      description: 'Kritik altyapıya yönelik DDoS saldırısı.',
      category: 'cyber',
      lat: 35.68,
      lng: 51.38,
      country: 'İran',
      source: 'CYBER',
      timestamp: '2026-03-30T12:00:00Z',
      severity: 3,
    },
  ]

  it('verilen olaylar ve varlıklarla semantik ontoloji grafını eksiksiz kurmalıdır', () => {
    const graph = buildOntologyGraph({
      events: mockEvents,
      assets: [mockAsset],
      chokepoints: [mockChokepoint],
    })

    expect(graph.entities.length).toBeGreaterThan(0)
    expect(graph.edges.length).toBeGreaterThan(0)

    // Varlık tiplerini doğrula
    const types = new Set(graph.entities.map((e) => e.type))
    expect(types.has('ASSET')).toBe(true)
    expect(types.has('INCIDENT')).toBe(true)
    expect(types.has('CYBER_NODE')).toBe(true)
    expect(types.has('ACTOR')).toBe(true)
  })

  it('yakın mesafedeki şiddetli olaylar için DISRUPTS veya THREATENS kenarları üretmelidir', () => {
    const graph = buildOntologyGraph({
      events: mockEvents,
      assets: [mockAsset],
      chokepoints: [mockChokepoint],
    })

    // ev-1 Hürmüz Boğazına 15 km mesafede ve severity=3 -> DISRUPTS olmalı
    const disruptEdge = graph.edges.find(
      (e) =>
        e.sourceId === 'incident-ev-1' &&
        e.targetId === 'asset-cp-hormuz-test' &&
        e.type === 'DISRUPTS'
    )
    expect(disruptEdge).toBeDefined()
    expect(disruptEdge?.weight).toBeGreaterThan(0.9)
  })

  it('hedef ülke tanımlıysa TARGETS kenarı oluşturmalıdır', () => {
    const graph = buildOntologyGraph({
      events: mockEvents,
      assets: [mockAsset],
      chokepoints: [mockChokepoint],
    })

    const targetsEdge = graph.edges.find(
      (e) =>
        e.sourceId === 'incident-ev-1' &&
        e.type === 'TARGETS' &&
        e.targetId === 'actor-bae'
    )
    expect(targetsEdge).toBeDefined()
  })

  it('aynı kategoride ve birbirine yakın olayları ASSOCIATED_WITH ile kümelemelidir', () => {
    const graph = buildOntologyGraph({
      events: mockEvents,
      assets: [mockAsset],
      chokepoints: [mockChokepoint],
    })

    const clusterEdge = graph.edges.find((e) => e.type === 'ASSOCIATED_WITH')
    expect(clusterEdge).toBeDefined()
    expect(clusterEdge?.sourceId).toBe('incident-ev-1')
    expect(clusterEdge?.targetId).toBe('incident-ev-2')
  })

  it('Search Around 1. derece sorgusunda doğrudan bağlı komşuları getirmelidir', () => {
    const graph = buildOntologyGraph({
      events: mockEvents,
      assets: [mockAsset],
      chokepoints: [mockChokepoint],
    })

    const result = searchAround(graph, 'incident-ev-1', 1)
    expect(result).not.toBeNull()
    if (!result) return

    expect(result.depth).toBe(1)
    expect(result.rootEntity.id).toBe('incident-ev-1')

    // ev-1 doğrudan Hürmüz Boğazına, İran aktörüne, BAE aktörüne ve ev-2'ye bağlıdır
    const entityIds = result.entities.map((e) => e.id)
    expect(entityIds).toContain('incident-ev-1')
    expect(entityIds).toContain('asset-cp-hormuz-test')
    expect(entityIds).toContain('actor-iran')
    expect(entityIds).toContain('actor-bae')
    expect(result.threatScore).toBeGreaterThan(30)
  })

  it('Search Around 2. derece sorgusunda derinlemesine etki ağını genişletmelidir', () => {
    const graph = buildOntologyGraph({
      events: mockEvents,
      assets: [mockAsset],
      chokepoints: [mockChokepoint],
    })

    const resDepth1 = searchAround(graph, 'asset-cp-hormuz-test', 1)
    const resDepth2 = searchAround(graph, 'asset-cp-hormuz-test', 2)

    expect(resDepth1).not.toBeNull()
    expect(resDepth2).not.toBeNull()
    if (!resDepth1 || !resDepth2) return

    // 2. derece sorgu 1. dereceden daha fazla veya eşit varlık içermelidir
    expect(resDepth2.entities.length).toBeGreaterThanOrEqual(resDepth1.entities.length)
  })

  it('var olmayan bir kök ID için null dönmelidir', () => {
    const graph = buildOntologyGraph({
      events: mockEvents,
    })

    const result = searchAround(graph, 'non-existent-id', 1)
    expect(result).toBeNull()
  })
})

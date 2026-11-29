/**
 * ChronosEarth — Palantir Derecesi Ontoloji ve Çizge (Graph) Analiz Motoru
 * Çok boyutlu OSINT olaylarını, kritik altyapıları, boğazları ve siber C2 düğümlerini
 * anlamsal bir ilişkisel çizgede (semantic graph) birleştirir.
 * "Search Around" algoritması ile 1. ve 2. derece etki zincirlerini çıkarır.
 */

import type { WorldEvent } from '@/types/event'
import type { StrategicAsset } from '@/lib/data/infrastructure'
import type { StrategicChokepoint } from '@/lib/data/chokepoints'
import { STRATEGIC_INFRASTRUCTURE } from '@/lib/data/infrastructure'
import { STRATEGIC_CHOKEPOINTS } from '@/lib/data/chokepoints'
import { calculateGeoDistance } from '@/lib/utils/geoDistance'
import type {
  OntologyEntity,
  OntologyEdge,
  OntologyGraph,
  SearchAroundResult,
} from '@/types/ontology'

export interface BuildGraphOptions {
  events: WorldEvent[]
  assets?: StrategicAsset[]
  chokepoints?: StrategicChokepoint[]
  maxThreatRadiusKm?: number
  clusterRadiusKm?: number
}

const DEFAULT_THREAT_RADIUS_KM = 500
const DEFAULT_CLUSTER_RADIUS_KM = 250

function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/**
 * Ham olay ve altyapı verilerini Palantir Gotham formatında semantik bir ontoloji grafına dönüştürür.
 */
export function buildOntologyGraph(options: BuildGraphOptions): OntologyGraph {
  const {
    events,
    assets = STRATEGIC_INFRASTRUCTURE,
    chokepoints = STRATEGIC_CHOKEPOINTS,
    maxThreatRadiusKm = DEFAULT_THREAT_RADIUS_KM,
    clusterRadiusKm = DEFAULT_CLUSTER_RADIUS_KM,
  } = options

  const entityMap = new Map<string, OntologyEntity>()
  const edges: OntologyEdge[] = []
  const adjacency: Record<string, string[]> = {}

  const addEdge = (edge: OntologyEdge) => {
    edges.push(edge)
    if (!adjacency[edge.sourceId]) adjacency[edge.sourceId] = []
    if (!adjacency[edge.targetId]) adjacency[edge.targetId] = []
    adjacency[edge.sourceId].push(edge.id)
    adjacency[edge.targetId].push(edge.id)
  }

  // 1. Ülke / Aktör Düğümlerini Başlat (ACTOR)
  const actorMap = new Map<string, string>() // countryName -> entityId
  const getOrCreateActor = (countryName?: string): string | null => {
    if (!countryName || countryName.trim() === '' || countryName === 'Global') return null
    const cleanName = countryName.trim()
    const slug = slugify(cleanName) || 'unknown'
    const actorId = `actor-${slug}`
    if (!entityMap.has(actorId)) {
      const entity: OntologyEntity = {
        id: actorId,
        type: 'ACTOR',
        label: cleanName,
        metadata: { isCountry: true },
      }
      entityMap.set(actorId, entity)
      actorMap.set(cleanName, actorId)
    }
    return actorId
  }

  // 2. Kritik Boğaz Düğümleri (ASSET)
  for (const cp of chokepoints) {
    const assetId = `asset-cp-${cp.id}`
    const entity: OntologyEntity = {
      id: assetId,
      type: 'ASSET',
      label: cp.name,
      category: 'chokepoint',
      lat: cp.lat,
      lng: cp.lng,
      metadata: {
        region: cp.region,
        significance: cp.significance,
        monitoringRadiusKm: cp.monitoringRadiusKm,
      },
    }
    entityMap.set(assetId, entity)
  }

  // 3. Stratejik Tesis / Altyapı Düğümleri (ASSET)
  for (const infra of assets) {
    const assetId = `asset-infra-${infra.id}`
    const entity: OntologyEntity = {
      id: assetId,
      type: 'ASSET',
      label: infra.name,
      category: infra.type,
      lat: infra.lat,
      lng: infra.lng,
      countryCode: infra.country,
      metadata: {
        details: infra.details,
        status: infra.status,
      },
    }
    entityMap.set(assetId, entity)

    // Altyapı -> Ülke İlişkisi (LOCATED_IN)
    const actorId = getOrCreateActor(infra.country)
    if (actorId) {
      addEdge({
        id: `edge-${assetId}-in-${actorId}`,
        sourceId: assetId,
        targetId: actorId,
        type: 'LOCATED_IN',
        weight: 1.0,
        label: 'Bulunur',
      })
    }
  }

  // 4. Olay Düğümleri (INCIDENT & CYBER_NODE)
  for (const ev of events) {
    const isCyber = ev.category === 'cyber' || ev.source === 'CYBER'
    const entityId = isCyber ? `cyber-${ev.id}` : `incident-${ev.id}`

    const entity: OntologyEntity = {
      id: entityId,
      type: isCyber ? 'CYBER_NODE' : 'INCIDENT',
      label: ev.title,
      category: ev.category,
      lat: ev.lat,
      lng: ev.lng,
      countryCode: ev.country,
      severity: ev.severity,
      metadata: {
        source: ev.source,
        timestamp: ev.timestamp,
        magnitude: ev.magnitude,
      },
    }
    entityMap.set(entityId, entity)

    // Olay -> Ülke İlişkisi (LOCATED_IN)
    const actorId = getOrCreateActor(ev.country)
    if (actorId) {
      addEdge({
        id: `edge-${entityId}-in-${actorId}`,
        sourceId: entityId,
        targetId: actorId,
        type: 'LOCATED_IN',
        weight: 0.8,
        label: 'Meydana Geldi',
      })
    }

    // Hedef Ülke Varsa (TARGETS)
    if (ev.targetCountry && ev.targetCountry !== ev.country) {
      const targetActorId = getOrCreateActor(ev.targetCountry)
      if (targetActorId) {
        addEdge({
          id: `edge-${entityId}-targets-${targetActorId}`,
          sourceId: entityId,
          targetId: targetActorId,
          type: 'TARGETS',
          weight: 0.9,
          label: isCyber ? 'Hedef Siber Ağ' : 'Hedef Bölge',
        })
      }
    }

    // 5. Olay -> Stratejik Altyapı ve Boğaz Etki Analizi (THREATENS / DISRUPTS)
    for (const [otherId, otherEntity] of entityMap.entries()) {
      if (otherEntity.type !== 'ASSET' || otherEntity.lat === undefined || otherEntity.lng === undefined) {
        continue
      }

      const dist = calculateGeoDistance(ev.lat, ev.lng, otherEntity.lat, otherEntity.lng)
      const thresholdKm =
        (otherEntity.metadata?.monitoringRadiusKm as number | undefined) || maxThreatRadiusKm

      if (dist.km <= thresholdKm) {
        // 100 km içi ve severity 3 ise doğrudan DISRUPTS, aksi halde THREATENS
        const isDisrupting = dist.km <= 120 && ev.severity === 3
        const proximityWeight = Math.max(0.1, Number((1 - dist.km / thresholdKm).toFixed(2)))

        addEdge({
          id: `edge-${entityId}-${isDisrupting ? 'disrupts' : 'threatens'}-${otherId}`,
          sourceId: entityId,
          targetId: otherId,
          type: isDisrupting ? 'DISRUPTS' : 'THREATENS',
          weight: proximityWeight,
          label: `${dist.km.toFixed(0)} km - ${isDisrupting ? 'Kritik Tehdit' : 'Yakın Kriz'}`,
        })
      }
    }
  }

  // 6. Aynı Odaktaki Olayları Birbirine Bağla (ASSOCIATED_WITH)
  const eventList = events.slice(0, 100) // Performans için ilk 100 olay kümelenir
  for (let i = 0; i < eventList.length; i++) {
    for (let j = i + 1; j < eventList.length; j++) {
      const e1 = eventList[i]
      const e2 = eventList[j]
      if (e1.category === e2.category) {
        const dist = calculateGeoDistance(e1.lat, e1.lng, e2.lat, e2.lng)
        if (dist.km <= clusterRadiusKm) {
          const id1 = e1.category === 'cyber' ? `cyber-${e1.id}` : `incident-${e1.id}`
          const id2 = e2.category === 'cyber' ? `cyber-${e2.id}` : `incident-${e2.id}`
          const edgeId = `edge-cluster-${id1}-${id2}`
          addEdge({
            id: edgeId,
            sourceId: id1,
            targetId: id2,
            type: 'ASSOCIATED_WITH',
            weight: Number((1 - dist.km / clusterRadiusKm).toFixed(2)),
            label: `${dist.km.toFixed(0)} km Küme`,
          })
        }
      }
    }
  }

  return {
    entities: Array.from(entityMap.values()),
    edges,
    adjacency,
  }
}

/**
 * Palantir "Search Around" Çok Katmanlı İlişki Keşfi (BFS Traversal)
 * Belirtilen kök varlıktan başlayarak 1. ve 2. derece komşuları ve kenarları filtreler.
 */
export function searchAround(
  graph: OntologyGraph,
  rootEntityId: string,
  depth: 1 | 2 = 1
): SearchAroundResult | null {
  const entityMap = new Map(graph.entities.map((e) => [e.id, e]))
  const edgeMap = new Map(graph.edges.map((e) => [e.id, e]))

  const rootEntity = entityMap.get(rootEntityId)
  if (!rootEntity) return null

  const visitedEntityIds = new Set<string>([rootEntityId])
  const matchedEdgeIds = new Set<string>()

  // 1. Derece Tarama
  let currentLayer = [rootEntityId]
  for (let d = 1; d <= depth; d++) {
    const nextLayer: string[] = []
    for (const entId of currentLayer) {
      const connectedEdgeIds = graph.adjacency[entId] || []
      for (const edgeId of connectedEdgeIds) {
        matchedEdgeIds.add(edgeId)
        const edge = edgeMap.get(edgeId)
        if (!edge) continue

        const neighborId = edge.sourceId === entId ? edge.targetId : edge.sourceId
        if (!visitedEntityIds.has(neighborId)) {
          visitedEntityIds.add(neighborId)
          nextLayer.push(neighborId)
        }
      }
    }
    currentLayer = nextLayer
  }

  const resultEntities = Array.from(visitedEntityIds)
    .map((id) => entityMap.get(id))
    .filter((e): e is OntologyEntity => Boolean(e))

  const resultEdges = Array.from(matchedEdgeIds)
    .map((id) => edgeMap.get(id))
    .filter((e): e is OntologyEdge => Boolean(e))

  // İstatistikleri ve Tehdit Yayılım Skorunu (0-100) Hesapla
  let incidentCount = 0
  let assetCount = 0
  let cyberCount = 0
  let actorCount = 0
  let totalThreatWeight = 0

  for (const ent of resultEntities) {
    if (ent.type === 'INCIDENT') {
      incidentCount++
      totalThreatWeight += (ent.severity || 1) * 10
    } else if (ent.type === 'CYBER_NODE') {
      cyberCount++
      totalThreatWeight += (ent.severity || 1) * 12
    } else if (ent.type === 'ASSET') {
      assetCount++
    } else if (ent.type === 'ACTOR') {
      actorCount++
    }
  }

  for (const edge of resultEdges) {
    if (edge.type === 'DISRUPTS') totalThreatWeight += 25
    if (edge.type === 'THREATENS') totalThreatWeight += 15
    if (edge.type === 'TARGETS') totalThreatWeight += 10
  }

  const threatScore = Math.min(100, Math.round(totalThreatWeight))

  return {
    rootEntity,
    depth,
    entities: resultEntities,
    edges: resultEdges,
    threatScore,
    summary: {
      incidentCount,
      assetCount,
      cyberCount,
      actorCount,
    },
  }
}

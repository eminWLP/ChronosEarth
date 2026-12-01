import { useEffect, useRef, useState } from 'react';
import {
  groupEventsForGlobe,
  SPATIAL_CLUSTER_THRESHOLD,
  type GlobeClusterWorkerRequest,
  type GlobeClusterWorkerResponse,
  type GlobeEventGroup,
} from '../services/globeClusters';
import type { IntelEvent } from '../types/intel';

export function useGlobeClusterWorker(
  events: IntelEvent[],
  detailLevel: 0 | 1 | 2,
  selectedEventId: string | null
): GlobeEventGroup[] {
  const [clusteredEvents, setClusteredEvents] = useState<GlobeEventGroup[]>([]);
  const clusterWorkerRef = useRef<Worker | null>(null);
  const clusterRequestIdRef = useRef(0);
  const latestClusterRequestRef = useRef<GlobeClusterWorkerRequest | null>(null);

  useEffect(() => () => {
    clusterWorkerRef.current?.terminate();
    clusterWorkerRef.current = null;
  }, []);

  useEffect(() => {
    const request: GlobeClusterWorkerRequest = {
      requestId: ++clusterRequestIdRef.current,
      events,
      detailLevel,
      selectedEventId,
    };
    latestClusterRequestRef.current = request;

    if (events.length <= SPATIAL_CLUSTER_THRESHOLD) {
      setClusteredEvents(groupEventsForGlobe(events, detailLevel, selectedEventId));
      return;
    }

    const fallbackToSync = () => {
      setClusteredEvents(groupEventsForGlobe(request.events, request.detailLevel, request.selectedEventId));
    };

    try {
      let worker = clusterWorkerRef.current;
      if (!worker) {
        worker = new Worker(new URL('../workers/globeCluster.worker.ts', import.meta.url), { type: 'module' });
        clusterWorkerRef.current = worker;
        worker.onmessage = (message: MessageEvent<GlobeClusterWorkerResponse>) => {
          if (message.data.requestId !== latestClusterRequestRef.current?.requestId) return;
          setClusteredEvents(message.data.groups);
        };
        worker.onerror = () => {
          worker?.terminate();
          if (clusterWorkerRef.current === worker) clusterWorkerRef.current = null;
          const latestRequest = latestClusterRequestRef.current;
          if (latestRequest) {
            setClusteredEvents(groupEventsForGlobe(
              latestRequest.events,
              latestRequest.detailLevel,
              latestRequest.selectedEventId,
            ));
          }
        };
      }
      worker.postMessage(request);
    } catch {
      clusterWorkerRef.current?.terminate();
      clusterWorkerRef.current = null;
      fallbackToSync();
    }
  }, [events, detailLevel, selectedEventId]);

  return clusteredEvents;
}

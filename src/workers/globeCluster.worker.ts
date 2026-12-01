import {
  groupEventsForGlobe,
  type GlobeClusterWorkerRequest,
} from '../services/globeClusters';

const workerScope = self as unknown as {
  onmessage: ((message: MessageEvent<GlobeClusterWorkerRequest>) => void) | null;
  postMessage: (response: { requestId: number; groups: ReturnType<typeof groupEventsForGlobe> }) => void;
};

workerScope.onmessage = (message: MessageEvent<GlobeClusterWorkerRequest>) => {
  const request = message.data;
  try {
    const response = {
      requestId: request.requestId,
      groups: groupEventsForGlobe(request.events, request.detailLevel, request.selectedEventId),
    };
    workerScope.postMessage(response);
  } catch {
    workerScope.postMessage({
      requestId: request.requestId,
      groups: [],
    });
  }
};

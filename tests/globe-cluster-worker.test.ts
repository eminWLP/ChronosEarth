import { describe, it, expect, vi } from 'vitest';
import type { IntelEvent } from '../src/types/intel';

describe('globeCluster.worker', () => {
  it('returns results with the matching request id', async () => {
    const responses: Array<{ requestId: number; groups: Array<{ data?: IntelEvent }> }> = [];
    const originalSelf = globalThis.self;
    const mockScope = {
      onmessage: null as ((event: MessageEvent) => void) | null,
      postMessage: vi.fn((response) => responses.push(response)),
    };

    vi.stubGlobal('self', mockScope);
    vi.resetModules();
    await import('../src/workers/globeCluster.worker');

    const event = {
      id: 'event-1',
      category: 'afet',
      severity: 'kritik',
      provider: 'USGS',
      lat: 12,
      lng: 34,
    } as unknown as IntelEvent;

    mockScope.onmessage?.({
      data: {
        requestId: 42,
        events: [event],
        detailLevel: 2,
        selectedEventId: null,
      },
    } as MessageEvent);

    vi.stubGlobal('self', originalSelf);

    expect(responses).toHaveLength(1);
    expect(responses[0].requestId).toBe(42);
    expect(responses[0].groups[0].data?.id).toBe('event-1');
  });
});

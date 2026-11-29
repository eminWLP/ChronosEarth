import { describe, it, expect } from 'vitest'
import { WORKER_SCRIPT } from '@/lib/workers/geoWorker'

describe('GeoWorker Web Worker Script', () => {
  it('WORKER_SCRIPT geçerli bir JavaScript string kodu içermeli', () => {
    expect(WORKER_SCRIPT).toBeDefined()
    expect(WORKER_SCRIPT).toContain('self.onmessage')
    expect(WORKER_SCRIPT).toContain('self.postMessage')
    expect(WORKER_SCRIPT).toContain('threatScore')
    expect(WORKER_SCRIPT).toContain('computationTimeMs')
  })

  it('WORKER_SCRIPT olayları filtreleme ve sayaç toplama mantığını barındırmalı', () => {
    expect(WORKER_SCRIPT).toContain('activeCategory')
    expect(WORKER_SCRIPT).toContain('minSeverity')
    expect(WORKER_SCRIPT).toContain('timeRangeHours')
  })
})

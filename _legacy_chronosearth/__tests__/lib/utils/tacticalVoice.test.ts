import { describe, it, expect, beforeEach } from 'vitest'
import { tacticalVoice } from '@/lib/utils/tacticalVoice'

describe('tacticalVoice synthesizer', () => {
  beforeEach(() => {
    tacticalVoice.setEnabled(false)
  })

  it('varsayılan olarak devre dışı başlamalı ve setEnabled ile açılabilmeli', () => {
    expect(tacticalVoice.isEnabled()).toBe(false)
    tacticalVoice.setEnabled(true)
    expect(tacticalVoice.isEnabled()).toBe(true)
  })

  it('kapalıyken announce çağrısı sessizce hata fırlatmadan geçmeli', () => {
    expect(() => {
      tacticalVoice.announce('Test Anonsu', 'normal')
    }).not.toThrow()
  })
})

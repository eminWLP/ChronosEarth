import { describe, it, expect } from 'vitest'
import { soundEngine } from '@/lib/utils/audio'

describe('Tactical Sound Engine', () => {
  it('initializes in muted state for clean UX', () => {
    expect(soundEngine.getMuted()).toBe(true)
  })

  it('toggles mute state correctly', () => {
    const isMutedNow = soundEngine.toggleMute()
    expect(isMutedNow).toBe(false)
    expect(soundEngine.getMuted()).toBe(false)

    // Tekrar sessize al
    const mutedAgain = soundEngine.toggleMute()
    expect(mutedAgain).toBe(true)
    expect(soundEngine.getMuted()).toBe(true)
  })

  it('safe execution without audio context in test environment', () => {
    expect(() => {
      soundEngine.playLockBeep()
      soundEngine.playSonarPulse()
      soundEngine.playAlertTone()
    }).not.toThrow()
  })
})

/**
 * ChronosEarth — Taktiksel Sesli Anons Motoru (Tactical Voice Synthesizer)
 * %100 Ücretsiz, yerel tarayıcı Web Speech API (speechSynthesis) kullanır.
 * Harici API veya ağ maliyeti yoktur, sıfır gecikmeyle yerel çalışır.
 */

class TacticalVoiceEngine {
  private enabled: boolean = false
  private voice: SpeechSynthesisVoice | null = null

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.initVoice()
      window.speechSynthesis.onvoiceschanged = () => this.initVoice()
    }
  }

  private initVoice() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const voices = window.speechSynthesis.getVoices()
    // Tercihen Türkçe veya nötr bir sistem sesi seç
    this.voice =
      voices.find((v) => v.lang.startsWith('tr')) ||
      voices.find((v) => v.lang.startsWith('en')) ||
      voices[0] ||
      null
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled
    if (!enabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  }

  public isEnabled(): boolean {
    return this.enabled
  }

  /**
   * Taktiksel sesli uyarı anonsu yapar.
   */
  public announce(text: string, priority: 'normal' | 'urgent' = 'normal') {
    if (!this.enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return
    }

    try {
      if (priority === 'urgent') {
        window.speechSynthesis.cancel()
      }

      const utterance = new SpeechSynthesisUtterance(text)
      if (this.voice) {
        utterance.voice = this.voice
      }
      utterance.rate = 1.05
      utterance.pitch = priority === 'urgent' ? 1.1 : 0.95
      utterance.volume = 0.85

      window.speechSynthesis.speak(utterance)
    } catch {
      // Sessizce yut
    }
  }
}

export const tacticalVoice = new TacticalVoiceEngine()

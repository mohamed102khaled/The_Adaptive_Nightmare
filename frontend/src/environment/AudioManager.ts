export class AudioManager {
  private context: AudioContext | null = null
  private ambient: OscillatorNode | null = null

  unlock(): void {
    if (!this.context) this.context = new AudioContext()
    if (this.context.state === 'suspended') void this.context.resume()
    if (this.ambient) return

    const oscillator = this.context.createOscillator()
    const gain = this.context.createGain()
    oscillator.type = 'sawtooth'
    oscillator.frequency.value = 38
    gain.gain.value = 0.018
    oscillator.connect(gain)
    gain.connect(this.context.destination)
    oscillator.start()
    this.ambient = oscillator
  }

  playDeceptiveSignal(distance = 1): void {
    if (!this.context) return
    const oscillator = this.context.createOscillator()
    const gain = this.context.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(420, this.context.currentTime)
    oscillator.frequency.exponentialRampToValueAtTime(180, this.context.currentTime + 0.7)
    gain.gain.setValueAtTime(Math.max(0.015, 0.06 / distance), this.context.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, this.context.currentTime + 0.7)
    oscillator.connect(gain)
    gain.connect(this.context.destination)
    oscillator.start()
    oscillator.stop(this.context.currentTime + 0.7)
  }
}

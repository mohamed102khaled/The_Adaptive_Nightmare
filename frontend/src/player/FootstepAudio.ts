export class FootstepAudio {
  private context: AudioContext | null = null
  private timer = 0
  private buffer: AudioBuffer | null = null
  private warningTimer = 0
  onStep: (() => void) | null = null

  unlock(): void {
    if (!this.context) {
      this.context = new AudioContext()
      this.buffer = this.createNoiseBuffer()
    }

    if (this.context.state === 'suspended') {
      void this.context.resume()
    }
  }

  update(
    delta: number,
    moving: boolean,
    sprinting: boolean,
    crouching: boolean,
    stamina = 100,
  ): void {
    if (stamina <= 18) {
      this.warningTimer += delta
      if (this.warningTimer >= 1.8) {
        this.warningTimer = 0
        this.playWarning()
      }
    } else {
      this.warningTimer = 0
    }

    if (!moving || !this.context || this.context.state !== 'running') {
      this.timer = 0
      return
    }

    const interval = crouching ? 0.58 : sprinting ? 0.31 : 0.48
    this.timer += delta
    if (this.timer >= interval) {
      this.timer = 0
      this.playStep(sprinting, crouching)
      this.onStep?.()
    }
  }

  private createNoiseBuffer(): AudioBuffer | null {
    if (!this.context) return null

    const length = Math.floor(this.context.sampleRate * 0.08)
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length)
    }
    return buffer
  }

  private playStep(sprinting: boolean, crouching: boolean): void {
    if (!this.context || !this.buffer) return

    const source = this.context.createBufferSource()
    const filter = this.context.createBiquadFilter()
    const gain = this.context.createGain()

    source.buffer = this.buffer
    filter.type = 'lowpass'
    filter.frequency.value = crouching ? 280 : sprinting ? 850 : 520
    gain.gain.setValueAtTime(crouching ? 0.025 : sprinting ? 0.11 : 0.065, this.context.currentTime)
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      this.context.currentTime + (crouching ? 0.08 : 0.12),
    )

    source.connect(filter)
    filter.connect(gain)
    gain.connect(this.context.destination)
    source.start()
  }

  private playWarning(): void {
    if (!this.context) return
    const oscillator = this.context.createOscillator()
    const gain = this.context.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.value = 92
    gain.gain.setValueAtTime(0.055, this.context.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, this.context.currentTime + 0.22)
    oscillator.connect(gain)
    gain.connect(this.context.destination)
    oscillator.start()
    oscillator.stop(this.context.currentTime + 0.22)
  }
}

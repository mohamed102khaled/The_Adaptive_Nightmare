export type GamePhase = 'menu' | 'playing' | 'paused' | 'gameover' | 'victory'

export class GameManager {
  phase: GamePhase = 'menu'
  objective = 'Find the Security Access Card'
  elapsedSeconds = 0
  generatorOn = false
  exitUnlocked = false

  start(): void {
    this.phase = 'playing'
  }

  pause(): void {
    if (this.phase === 'playing') this.phase = 'paused'
  }

  resume(): void {
    if (this.phase === 'paused') this.phase = 'playing'
  }

  lose(): void {
    this.phase = 'gameover'
  }

  win(): void {
    this.phase = 'victory'
  }

  update(delta: number): void {
    if (this.phase === 'playing') this.elapsedSeconds += delta
  }
}

export interface PlayerBehaviorSnapshot {
  movementSpeed: number
  sprintFrequency: number
  hidingDuration: number
  explorationRate: number
  resourceConsumption: number
  damageTaken: number
  timeSpent: number
  soundEvents: number
}

export class PlayerBehaviorTracker {
  private sprintSeconds = 0
  private walkSeconds = 0
  private hidingSeconds = 0
  private damageTaken = 0
  private resourcesUsed = 0
  private soundEvents = 0
  private totalDistance = 0

  update(
    delta: number,
    sprinting: boolean,
    moving: boolean,
    hiding: boolean,
  ): void {
    if (sprinting) this.sprintSeconds += delta
    if (moving && !sprinting) this.walkSeconds += delta
    if (hiding) this.hidingSeconds += delta
  }

  recordMovement(distance: number): void {
    this.totalDistance += distance
  }

  recordDamage(amount: number): void {
    this.damageTaken += amount
  }

  recordResourceUse(): void {
    this.resourcesUsed += 1
  }

  recordSound(): void {
    this.soundEvents += 1
  }

  snapshot(elapsedSeconds: number): PlayerBehaviorSnapshot {
    const activeSeconds = Math.max(1, elapsedSeconds)
    return {
      movementSpeed: this.totalDistance / activeSeconds,
      sprintFrequency: this.sprintSeconds / activeSeconds,
      hidingDuration: this.hidingSeconds,
      explorationRate: this.totalDistance,
      resourceConsumption: this.resourcesUsed,
      damageTaken: this.damageTaken,
      timeSpent: elapsedSeconds,
      soundEvents: this.soundEvents,
    }
  }
}

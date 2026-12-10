export type FacilityEvent =
  | 'POWER_PULSE'
  | 'FALSE_FOOTSTEPS'
  | 'LIGHT_FAILURE'
  | 'SIGNAL_LOST'

export class EventManager {
  private timer = 0
  private readonly interval: number

  constructor(interval = 22) {
    this.interval = interval
  }

  update(delta: number): FacilityEvent | null {
    this.timer += delta
    if (this.timer < this.interval) return null
    this.timer = 0

    const events: FacilityEvent[] = [
      'POWER_PULSE',
      'FALSE_FOOTSTEPS',
      'LIGHT_FAILURE',
      'SIGNAL_LOST',
    ]
    return events[Math.floor(Math.random() * events.length)]
  }
}

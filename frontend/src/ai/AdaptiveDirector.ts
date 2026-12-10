export type PlayerProfile =
  | 'Explorer'
  | 'Aggressive'
  | 'Cautious'
  | 'Resource-Conservative'

export interface AdaptationDecision {
  profile: PlayerProfile
  confidence: number
  enemySpeedMultiplier: number
  eventCooldownMultiplier: number
  resourceMultiplier: number
  description: string
}

export class AdaptiveDirector {
  private profile: PlayerProfile = 'Cautious'
  private readonly history: PlayerProfile[] = []

  classify(features: {
    movementSpeed: number
    sprintFrequency: number
    hidingDuration: number
    explorationRate: number
    resourceConsumption: number
  }): AdaptationDecision {
    let candidate: PlayerProfile
    if (features.sprintFrequency > 0.28) candidate = 'Aggressive'
    else if (features.hidingDuration > 12) candidate = 'Cautious'
    else if (features.resourceConsumption <= 1) candidate = 'Resource-Conservative'
    else candidate = 'Explorer'

    const confidence = Math.min(
      0.95,
      0.55 +
        features.sprintFrequency * 0.25 +
        Math.min(features.explorationRate / 500, 0.15),
    )

    this.history.push(candidate)
    if (this.history.length > 3) this.history.shift()
    if (confidence >= 0.62) {
      const counts = new Map<PlayerProfile, number>()
      this.history.forEach((profile) => counts.set(profile, (counts.get(profile) ?? 0) + 1))
      const stable = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]
      if (stable && stable[1] >= 2) this.profile = stable[0]
      else this.profile = candidate
    }

    const rules: Record<PlayerProfile, Omit<AdaptationDecision, 'profile' | 'confidence'>> = {
      Explorer: {
        enemySpeedMultiplier: 1.05,
        eventCooldownMultiplier: 0.9,
        resourceMultiplier: 1,
        description: 'Environmental anomalies will expand across explored rooms.',
      },
      Aggressive: {
        enemySpeedMultiplier: 1.12,
        eventCooldownMultiplier: 0.85,
        resourceMultiplier: 0.9,
        description: 'Fast movement draws stronger, but bounded, pursuit.',
      },
      Cautious: {
        enemySpeedMultiplier: 1,
        eventCooldownMultiplier: 0.8,
        resourceMultiplier: 1.1,
        description: 'Deceptive sounds and gradual pressure target caution.',
      },
      'Resource-Conservative': {
        enemySpeedMultiplier: 0.95,
        eventCooldownMultiplier: 1,
        resourceMultiplier: 1.15,
        description: 'Resources are balanced while threats remain controlled.',
      },
    }

    return { profile: this.profile, confidence, ...rules[this.profile] }
  }
}

import * as THREE from 'three'

export interface InteractionTarget {
  position: THREE.Vector3
  prompt: string
  interact: () => string
  range?: number
}

export class PlayerInteraction {
  findNearest(
    playerPosition: THREE.Vector3,
    targets: InteractionTarget[],
  ): InteractionTarget | null {
    let nearest: InteractionTarget | null = null
    let nearestDistance = Number.POSITIVE_INFINITY

    targets.forEach((target) => {
      const range = target.range ?? 1.8
      const distance = playerPosition.distanceTo(target.position)
      if (distance <= range && distance < nearestDistance) {
        nearest = target
        nearestDistance = distance
      }
    })

    return nearest
  }
}

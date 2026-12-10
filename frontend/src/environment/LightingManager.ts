import * as THREE from 'three'

export class LightingManager {
  private eventTimer = 0

  update(
    delta: number,
    elapsedTime: number,
    ambientLight: THREE.AmbientLight,
    redLight: THREE.PointLight,
    generatorOn: boolean,
  ): void {
    this.eventTimer += delta
    const naturalFlicker = Math.sin(elapsedTime * 7) > 0.97 ? 0.25 : 1
    ambientLight.intensity = 0.55 * naturalFlicker
    redLight.intensity = generatorOn
      ? 0.8
      : 2.5 + Math.sin(elapsedTime * 2) * 0.4

    if (this.eventTimer > 18) {
      this.eventTimer = 0
      const original = ambientLight.intensity
      ambientLight.intensity = 0.08
      setTimeout(() => {
        ambientLight.intensity = original
      }, 180)
    }
  }
}

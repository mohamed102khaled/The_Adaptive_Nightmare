import * as THREE from 'three'
import type { PointerLockControls } from 'three/addons/controls/PointerLockControls.js'
import { PlayerConfig } from '../core/Config'

export interface Obstacle {
  x: number
  z: number
  width: number
  depth: number
}

export interface MovementState {
  stamina: number
  crouching: boolean
  moving: boolean
  sprinting: boolean
}

export interface MovementBlocker {
  position: THREE.Vector3
  radius: number
}

export class PlayerMovement {
  readonly keys = new Set<string>()
  stamina = PlayerConfig.maxStamina
  crouching = false
  private moving = false
  private sprinting = false
  private readonly camera: THREE.PerspectiveCamera
  private readonly controls: PointerLockControls
  private readonly obstacles: Obstacle[]
  private enemyBlockers: readonly MovementBlocker[] = []

  constructor(
    camera: THREE.PerspectiveCamera,
    controls: PointerLockControls,
    obstacles: Obstacle[],
  ) {
    this.camera = camera
    this.controls = controls
    this.obstacles = obstacles
  }

  setEnemyBlockers(blockers: readonly MovementBlocker[]): void {
    this.enemyBlockers = blockers
  }

  setKey(code: string, pressed: boolean): void {
    if (pressed) {
      this.keys.add(code)
    } else {
      this.keys.delete(code)
    }
  }

  update(delta: number, active = this.controls.isLocked): MovementState {
    this.crouching =
      active &&
      (this.keys.has('ControlLeft') ||
        this.keys.has('ControlRight') ||
        this.keys.has('KeyC'))

    if (!active) {
      this.moving = false
      this.sprinting = false
      return this.getState()
    }

    const direction = new THREE.Vector3()
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) direction.z += 1
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) direction.z -= 1
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) direction.x -= 1
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) direction.x += 1

    this.moving = direction.lengthSq() > 0
    const sprintRequested =
      this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')
    this.sprinting = this.moving && sprintRequested && !this.crouching && this.stamina > 0

    if (this.sprinting) {
      this.stamina = Math.max(
        0,
        this.stamina - PlayerConfig.staminaDrain * delta,
      )
    } else {
      this.stamina = Math.min(
        PlayerConfig.maxStamina,
        this.stamina + PlayerConfig.staminaRecovery * delta,
      )
    }

    let speed = PlayerConfig.walkingSpeed
    if (this.crouching) speed = PlayerConfig.crouchingSpeed
    if (this.sprinting) speed = PlayerConfig.sprintingSpeed

    if (this.moving) {
      direction.normalize()

      const forward = new THREE.Vector3()
      this.camera.getWorldDirection(forward)
      forward.y = 0
      forward.normalize()

      const right = new THREE.Vector3()
        .crossVectors(forward, this.camera.up)
        .normalize()

      const movement = new THREE.Vector3()
        .addScaledVector(forward, direction.z * speed * delta)
        .addScaledVector(right, direction.x * speed * delta)

      const nextX = THREE.MathUtils.clamp(
        this.camera.position.x + movement.x,
        PlayerConfig.bounds.minX,
        PlayerConfig.bounds.maxX,
      )
      const nextZ = THREE.MathUtils.clamp(
        this.camera.position.z + movement.z,
        PlayerConfig.bounds.minZ,
        PlayerConfig.bounds.maxZ,
      )

      if (!this.collides(nextX, this.camera.position.z)) {
        this.camera.position.x = nextX
      }
      if (!this.collides(this.camera.position.x, nextZ)) {
        this.camera.position.z = nextZ
      }
    }

    const targetHeight = this.crouching
      ? PlayerConfig.crouchingHeight
      : PlayerConfig.standingHeight
    this.camera.position.y = THREE.MathUtils.damp(
      this.camera.position.y,
      targetHeight,
      12,
      delta,
    )

    return this.getState()
  }

  private getState(): MovementState {
    return {
      stamina: this.stamina,
      crouching: this.crouching,
      moving: this.moving,
      sprinting: this.sprinting,
    }
  }

  private collides(x: number, z: number): boolean {
    const hitsObstacle = this.obstacles.some((obstacle) => {
      const halfWidth = obstacle.width / 2 + PlayerConfig.radius
      const halfDepth = obstacle.depth / 2 + PlayerConfig.radius
      return (
        Math.abs(x - obstacle.x) < halfWidth &&
        Math.abs(z - obstacle.z) < halfDepth
      )
    })
    if (hitsObstacle) return true

    return this.enemyBlockers.some(({ position, radius }) => {
      const minDistance = PlayerConfig.radius + radius
      const dx = x - position.x
      const dz = z - position.z
      return dx * dx + dz * dz < minDistance * minDistance
    })
  }
}

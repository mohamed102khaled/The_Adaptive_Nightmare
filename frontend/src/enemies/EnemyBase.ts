import * as THREE from 'three'
import type { Obstacle } from '../player/PlayerMovement'

export type EnemyType = 'Stalker' | 'Hunter' | 'Mimic'
export type EnemyState = 'patrol' | 'investigate' | 'chase' | 'search' | 'attack'

export class EnemyBase {
  readonly mesh: THREE.Group
  readonly type: EnemyType
  state: EnemyState = 'patrol'
  health = 100
  speed: number
  detectionRange: number
  private readonly baseSpeed: number
  private patrolPoints: THREE.Vector3[]
  private patrolIndex = 0
  private searchTimer = 0
  private attackTimer = 0
  private lastTarget = new THREE.Vector3()
  private readonly obstacles: Obstacle[]

  constructor(
    type: EnemyType,
    position: THREE.Vector3,
    obstacles: Obstacle[],
  ) {
    this.type = type
    this.obstacles = obstacles
    this.speed = type === 'Hunter' ? 2.1 : type === 'Stalker' ? 1.7 : 1.35
    this.baseSpeed = this.speed
    this.detectionRange = type === 'Hunter' ? 10 : type === 'Stalker' ? 7 : 8
    this.mesh = new THREE.Group()
    this.mesh.position.copy(position)

    this.buildTypeSpecificModel(type)

    this.patrolPoints =
      type === 'Hunter'
        ? [
            new THREE.Vector3(-2.8, 0, -38),
            new THREE.Vector3(2.8, 0, -38),
            new THREE.Vector3(2.8, 0, -18),
          ]
        : type === 'Stalker'
          ? [
              new THREE.Vector3(-2.8, 0, 12),
              new THREE.Vector3(-2.8, 0, -12),
              new THREE.Vector3(-2.8, 0, -32),
            ]
          : [
              new THREE.Vector3(2.8, 0, 8),
              new THREE.Vector3(0, 0, -8),
              new THREE.Vector3(2.8, 0, -28),
            ]
  }

  private buildTypeSpecificModel(type: EnemyType): void {
    const darkCloth = new THREE.MeshStandardMaterial({
      color: type === 'Hunter' ? 0x310c0c : type === 'Mimic' ? 0x25283a : 0x121619,
      roughness: 0.72,
      metalness: type === 'Hunter' ? 0.12 : 0.28,
    })
    const paleSkin = new THREE.MeshStandardMaterial({
      color: type === 'Stalker' ? 0x9a9285 : type === 'Hunter' ? 0x5d2a27 : 0xb0b4bc,
      roughness: 0.82,
    })
    const redEye = new THREE.MeshBasicMaterial({
      color: type === 'Mimic' ? 0x91aaff : 0xb41f1f,
    })

    const torso = new THREE.Mesh(
      new THREE.CapsuleGeometry(type === 'Hunter' ? 0.48 : 0.34, type === 'Hunter' ? 1.05 : 1.28, 5, 10),
      darkCloth,
    )
    torso.position.y = 1.15
    torso.scale.set(type === 'Hunter' ? 1.15 : 1, 1, type === 'Mimic' ? 0.75 : 1)
    torso.castShadow = true
    this.mesh.add(torso)

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(type === 'Hunter' ? 0.34 : 0.29, 12, 10),
      paleSkin,
    )
    head.position.y = type === 'Hunter' ? 2.02 : 1.94
    head.scale.z = type === 'Mimic' ? 0.62 : 0.82
    head.castShadow = true
    this.mesh.add(head)

    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), redEye)
    const rightEye = leftEye.clone()
    leftEye.position.set(-0.1, head.position.y + 0.04, -0.27)
    rightEye.position.set(0.1, head.position.y + 0.04, -0.27)
    this.mesh.add(leftEye, rightEye)

    const shoulderGeometry = new THREE.BoxGeometry(type === 'Hunter' ? 1.2 : 0.85, 0.16, 0.42)
    const shoulders = new THREE.Mesh(shoulderGeometry, darkCloth)
    shoulders.position.y = 1.72
    shoulders.castShadow = true
    this.mesh.add(shoulders)

    const armGeometry = new THREE.CapsuleGeometry(0.07, 0.95, 4, 7)
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(armGeometry, darkCloth)
      arm.position.set(side * (type === 'Hunter' ? 0.58 : 0.43), 1.02, 0)
      arm.rotation.z = side * (type === 'Stalker' ? 0.1 : 0.18)
      arm.castShadow = true
      this.mesh.add(arm)
    }

    if (type === 'Hunter') {
      const armor = new THREE.Mesh(
        new THREE.BoxGeometry(0.82, 0.65, 0.18),
        new THREE.MeshStandardMaterial({ color: 0x1c2024, roughness: 0.45, metalness: 0.7 }),
      )
      armor.position.set(0, 1.25, -0.42)
      armor.castShadow = true
      this.mesh.add(armor)

      const sensor = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.1, 0.12),
        new THREE.MeshBasicMaterial({ color: 0xff3434 }),
      )
      sensor.position.set(0, head.position.y - 0.01, -0.31)
      this.mesh.add(sensor)
    }

    if (type === 'Stalker') {
      const hood = new THREE.Mesh(
        new THREE.ConeGeometry(0.38, 0.62, 10, 1, true),
        darkCloth,
      )
      hood.position.set(0, 2.12, 0)
      hood.rotation.x = Math.PI
      hood.castShadow = true
      this.mesh.add(hood)
    }

    if (type === 'Mimic') {
      const jaw = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.09, 0.18),
        paleSkin,
      )
      jaw.position.set(0, 1.72, -0.22)
      this.mesh.add(jaw)

      for (const side of [-1, 1]) {
        const tendril = new THREE.Mesh(
          new THREE.CylinderGeometry(0.018, 0.04, 0.7, 6),
          darkCloth,
        )
        tendril.position.set(side * 0.32, 1.64, 0.08)
        tendril.rotation.z = side * 0.42
        this.mesh.add(tendril)
      }
    }
  }

  setSpeedMultiplier(multiplier: number): void {
    const safeMultiplier = THREE.MathUtils.clamp(multiplier, 0.85, 1.25)
    this.speed = this.baseSpeed * safeMultiplier
  }

  investigate(position: THREE.Vector3): void {
    if (this.state === 'patrol') {
      this.lastTarget.copy(position)
      this.state = 'investigate'
    }
  }

  update(
    delta: number,
    playerPosition: THREE.Vector3,
    moving: boolean,
    sprinting: boolean,
    crouching: boolean,
    hiding = false,
  ): boolean {
    if (hiding) {
      if (this.state === 'chase') {
        this.state = 'search'
        this.searchTimer = 4
      }
      if (this.state === 'patrol') {
        const target = this.patrolPoints[this.patrolIndex]
        if (this.moveToward(target, delta)) {
          this.patrolIndex = (this.patrolIndex + 1) % this.patrolPoints.length
        }
      } else if (this.state === 'search') {
        this.searchTimer -= delta
        this.mesh.rotation.y += delta * 1.8
        if (this.searchTimer <= 0) this.state = 'patrol'
      }
      return false
    }
    const distance = Math.hypot(
      this.mesh.position.x - playerPosition.x,
      this.mesh.position.z - playerPosition.z,
    )
    const heardSprint = this.type === 'Stalker' && sprinting && distance < 14
    const playerVisible =
      this.type !== 'Stalker' &&
      distance < (crouching ? Math.min(6, this.detectionRange) : this.detectionRange) &&
      this.hasLineOfSight(playerPosition)
    const stalkerHeard =
      this.type === 'Stalker' &&
      (heardSprint || (moving && !crouching && distance < 5))
    const mimicSeen =
      this.type === 'Mimic' && distance < (crouching ? 4.5 : 7)

    if (playerVisible || stalkerHeard || mimicSeen) {
      this.lastTarget.copy(playerPosition)
      if (distance < 1.35) this.state = 'attack'
      else this.state = 'chase'
    } else if (this.state === 'chase') {
      this.state = 'search'
      this.searchTimer = 5
    }

    if (this.state === 'patrol') {
      const target = this.patrolPoints[this.patrolIndex]
      if (this.moveToward(target, delta)) {
        this.patrolIndex = (this.patrolIndex + 1) % this.patrolPoints.length
      }
    } else if (this.state === 'investigate') {
      if (this.moveToward(this.lastTarget, delta)) this.state = 'search'
    } else if (this.state === 'chase') {
      this.moveToward(this.lastTarget, delta)
    } else if (this.state === 'search') {
      this.searchTimer -= delta
      this.mesh.rotation.y += delta * 1.8
      if (this.searchTimer <= 0) this.state = 'patrol'
    } else if (this.state === 'attack') {
      this.attackTimer -= delta
      if (distance >= 1.55) this.state = 'chase'
      if (this.attackTimer <= 0) {
        this.attackTimer = 1.25
        return true
      }
    }

    return false
  }

  private hasLineOfSight(target: THREE.Vector3): boolean {
    const origin = this.mesh.position.clone()
    origin.y = 1
    const destination = target.clone()
    destination.y = 1
    for (const obstacle of this.obstacles) {
      const nearestX = THREE.MathUtils.clamp(origin.x, obstacle.x - obstacle.width / 2, obstacle.x + obstacle.width / 2)
      const nearestZ = THREE.MathUtils.clamp(origin.z, obstacle.z - obstacle.depth / 2, obstacle.z + obstacle.depth / 2)
      const obstacleDistance = new THREE.Vector2(destination.x - nearestX, destination.z - nearestZ).length()
      if (obstacleDistance < 0.4) return false
    }
    return origin.distanceTo(destination) < this.detectionRange
  }

  private moveToward(target: THREE.Vector3, delta: number): boolean {
    const direction = target.clone().sub(this.mesh.position)
    direction.y = 0
    const distance = direction.length()
    if (distance < 0.25) return true
    direction.normalize()

    const next = this.mesh.position.clone().addScaledVector(direction, this.speed * delta)
    if (!this.collides(next.x, next.z)) {
      this.mesh.position.copy(next)
      this.mesh.rotation.y = Math.atan2(direction.x, direction.z)
    } else {
      this.mesh.position.x += (Math.random() - 0.5) * 0.12
      return false
    }
    return false
  }

  private collides(x: number, z: number): boolean {
    if (x < -4.1 || x > 4.1 || z < -43.5 || z > 19.5) return true
    return this.obstacles.some((obstacle) => {
      const halfWidth = obstacle.width / 2 + 0.28
      const halfDepth = obstacle.depth / 2 + 0.28
      return Math.abs(x - obstacle.x) < halfWidth && Math.abs(z - obstacle.z) < halfDepth
    })
  }
}

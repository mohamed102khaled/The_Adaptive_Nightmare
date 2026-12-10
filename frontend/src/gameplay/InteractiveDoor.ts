import * as THREE from 'three'

export class InteractiveDoor {
  readonly mesh: THREE.Group
  readonly position: THREE.Vector3
  private readonly locked: boolean
  private readonly label: string
  private readonly leaf: THREE.Group
  private readonly hingePivot: THREE.Group
  private readonly statusLight: THREE.Mesh
  private open = false

  constructor(
    label: string,
    position: THREE.Vector3,
    locked = false,
    orientation: 'corridor' | 'side' = 'corridor',
  ) {
    this.label = label
    this.position = position.clone()
    this.locked = locked
    this.mesh = new THREE.Group()
    this.mesh.position.copy(this.position)

    const frameMaterial = new THREE.MeshStandardMaterial({
      color: 0x343d43,
      roughness: 0.4,
      metalness: 0.82,
    })
    const trimMaterial = new THREE.MeshStandardMaterial({
      color: 0xa1844d,
      roughness: 0.35,
      metalness: 0.78,
    })
    const darkMaterial = new THREE.MeshStandardMaterial({
      color: 0x10161b,
      roughness: 0.62,
      metalness: 0.55,
    })
    const frameWidth = orientation === 'side' ? 0.24 : 0.18
    const frameDepth = orientation === 'side' ? 0.18 : 0.24
    const postGeometry = new THREE.BoxGeometry(frameWidth, 3.55, frameDepth)
    const postOffset = 1.34
    const leftPost = new THREE.Mesh(postGeometry, frameMaterial)
    const rightPost = leftPost.clone()
    if (orientation === 'side') {
      leftPost.position.set(0, 1.75, -postOffset)
      rightPost.position.set(0, 1.75, postOffset)
      this.addBox(0.26, 0.24, 2.85, 0, 3.36, 0, frameMaterial)
      this.addBox(0.3, 0.09, 2.85, 0, 0.08, 0, trimMaterial)
      this.addBox(0.05, 0.055, 2.55, 0.14, 3.22, 0, trimMaterial)
    } else {
      leftPost.position.set(-postOffset, 1.75, 0)
      rightPost.position.set(postOffset, 1.75, 0)
      this.addBox(2.85, 0.24, 0.26, 0, 3.36, 0, frameMaterial)
      this.addBox(2.85, 0.09, 0.3, 0, 0.08, 0, trimMaterial)
      this.addBox(2.55, 0.055, 0.05, 0, 3.22, -0.14, trimMaterial)
    }
    this.mesh.add(leftPost, rightPost)

    this.hingePivot = new THREE.Group()
    this.hingePivot.position.set(
      orientation === 'side' ? 0 : -1.1,
      0,
      orientation === 'side' ? 1.1 : 0,
    )
    this.mesh.add(this.hingePivot)

    this.leaf = new THREE.Group()
    this.leaf.position.set(
      orientation === 'side' ? 0 : 1.1,
      0,
      orientation === 'side' ? -1.1 : 0,
    )
    this.leaf.rotation.y = orientation === 'side' ? Math.PI / 2 : 0
    const doorFaceZ = orientation === 'side' ? 0.12 : -0.12
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 3.18, 0.18),
      new THREE.MeshStandardMaterial({
        color: 0x151d22,
        roughness: 0.42,
        metalness: 0.68,
      }),
    )
    door.position.y = 1.6
    door.castShadow = true
    door.receiveShadow = true
    this.leaf.add(door)

    const raisedPanel = new THREE.Mesh(
      new THREE.BoxGeometry(1.62, 2.35, 0.045),
      new THREE.MeshStandardMaterial({
        color: 0x202a30,
        roughness: 0.48,
        metalness: 0.62,
      }),
    )
    raisedPanel.position.set(0, 1.65, doorFaceZ)
    this.leaf.add(raisedPanel)

    for (const x of [-0.96, 0.96]) {
      const brace = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 2.95, 0.07),
        frameMaterial,
      )
      brace.position.set(x, 1.6, doorFaceZ * 1.2)
      this.leaf.add(brace)
    }
    for (const y of [0.42, 2.78]) {
      const brace = new THREE.Mesh(
        new THREE.BoxGeometry(1.72, 0.075, 0.07),
        frameMaterial,
      )
      brace.position.set(0, y, doorFaceZ * 1.2)
      this.leaf.add(brace)
    }

    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.25, 0.035),
      new THREE.MeshStandardMaterial({
        color: 0x0b1115,
        roughness: 0.36,
        metalness: 0.78,
      }),
    )
    plaque.position.set(0, 2.35, doorFaceZ * 1.35)
    this.leaf.add(plaque)

    const warningStripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.16, 0.04),
      new THREE.MeshStandardMaterial({
        color: 0xb1873d,
        roughness: 0.62,
        metalness: 0.35,
      }),
    )
    warningStripe.position.set(0, 0.7, doorFaceZ * 1.35)
    this.leaf.add(warningStripe)

    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.36, 0.14),
      trimMaterial,
    )
    const handlePosition = orientation === 'side'
      ? new THREE.Vector3(0.72, 1.5, 0.15)
      : new THREE.Vector3(0.72, 1.5, -0.15)
    handle.position.copy(handlePosition)
    this.leaf.add(handle)

    const handlePlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.56, 0.04),
      darkMaterial,
    )
    handlePlate.position.copy(handlePosition)
    handlePlate.position.z += orientation === 'side' ? -0.08 : 0.04
    this.leaf.add(handlePlate)

    const hingeGeometry = new THREE.CylinderGeometry(0.055, 0.055, 0.28, 10)
    for (const y of [0.5, 1.6, 2.7]) {
      const hinge = new THREE.Mesh(hingeGeometry, trimMaterial)
      hinge.position.set(
        orientation === 'side' ? 0.05 : -1.08,
        y,
        orientation === 'side' ? 1.1 : 0.04,
      )
      this.mesh.add(hinge)
    }
    this.hingePivot.add(this.leaf)

    const readerPosition = orientation === 'side'
      ? new THREE.Vector3(0.28, 1.35, -1.55)
      : new THREE.Vector3(-1.55, 1.35, -0.28)
    const reader = new THREE.Mesh(
      orientation === 'side'
        ? new THREE.BoxGeometry(0.16, 0.58, 0.42)
        : new THREE.BoxGeometry(0.42, 0.58, 0.16),
      darkMaterial,
    )
    reader.position.copy(readerPosition)
    this.mesh.add(reader)

    const readerFace = new THREE.Mesh(
      orientation === 'side'
        ? new THREE.BoxGeometry(0.025, 0.3, 0.22)
        : new THREE.BoxGeometry(0.22, 0.3, 0.025),
      trimMaterial,
    )
    readerFace.position.copy(readerPosition)
    readerFace.position.x += orientation === 'side' ? 0.095 : 0
    readerFace.position.z += orientation === 'side' ? 0 : -0.095
    this.mesh.add(readerFace)

    const statusMaterial = new THREE.MeshBasicMaterial({ color: locked ? 0xe24335 : 0x52d69a })
    this.statusLight = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), statusMaterial)
    this.statusLight.position.copy(readerPosition)
    this.statusLight.position.y += 0.18
    this.statusLight.position.x += orientation === 'side' ? 0.105 : 0
    this.statusLight.position.z += orientation === 'side' ? 0 : -0.105
    this.mesh.add(this.statusLight)

    const labelCanvas = document.createElement('canvas')
    labelCanvas.width = 512
    labelCanvas.height = 128
    const context = labelCanvas.getContext('2d')
    if (context) {
      context.fillStyle = '#11191e'
      context.fillRect(0, 0, labelCanvas.width, labelCanvas.height)
      context.strokeStyle = '#9b8250'
      context.lineWidth = 8
      context.strokeRect(8, 8, labelCanvas.width - 16, labelCanvas.height - 16)
      context.fillStyle = '#d7c38e'
      context.font = 'bold 42px sans-serif'
      context.textAlign = 'center'
      context.textBaseline = 'middle'
      context.fillText(label.toUpperCase(), 256, 64, 470)
    }
    const labelTexture = new THREE.CanvasTexture(labelCanvas)
    labelTexture.colorSpace = THREE.SRGBColorSpace
    const roomLabel = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 0.36),
      new THREE.MeshBasicMaterial({ map: labelTexture }),
    )
    roomLabel.position.set(
      orientation === 'side' ? 0.16 : 0,
      3.04,
      orientation === 'side' ? 0 : -0.16,
    )
    if (orientation === 'side') roomLabel.rotation.y = Math.PI / 2
    this.mesh.add(roomLabel)
  }

  get isOpen(): boolean {
    return this.open
  }

  interact(hasAccessCard: boolean): string {
    if (this.locked && !hasAccessCard) {
      return `${this.label} LOCKED — SECURITY CARD REQUIRED`
    }
    this.open = !this.open
    const material = this.statusLight.material as THREE.MeshBasicMaterial
    material.color.setHex(this.open ? 0x52d69a : this.locked ? 0xe24335 : 0x52d69a)
    return this.open ? `${this.label} OPENED` : `${this.label} CLOSED`
  }

  update(delta: number): void {
    const target = this.open ? -Math.PI / 2 : 0
    this.hingePivot.rotation.y = THREE.MathUtils.damp(
      this.hingePivot.rotation.y,
      target,
      7,
      delta,
    )
  }

  private addBox(
    width: number,
    height: number,
    depth: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
  ): void {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.mesh.add(mesh)
  }
}

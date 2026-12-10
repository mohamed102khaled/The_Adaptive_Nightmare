import './style.css'
import * as THREE from 'three'
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js'
import { PlayerMovement, type Obstacle } from './player/PlayerMovement'
import { FootstepAudio } from './player/FootstepAudio'
import { EnemyBase } from './enemies/EnemyBase'
import { Inventory, type InventoryItem } from './gameplay/Inventory'
import { HealthSystem } from './gameplay/HealthSystem'
import { GameManager } from './gameplay/GameManager'
import { PlayerBehaviorTracker } from './ai/PlayerBehaviorTracker'
import { AdaptiveDirector } from './ai/AdaptiveDirector'
import { AIService } from './ai/AIService'
import { PuzzleManager } from './gameplay/PuzzleManager'
import { LightingManager } from './environment/LightingManager'
import { AudioManager } from './environment/AudioManager'
import { InteractiveDoor } from './gameplay/InteractiveDoor'
import { PlayerInteraction, type InteractionTarget } from './player/PlayerInteraction'
import { EventManager } from './environment/EventManager'

const app = document.querySelector<HTMLDivElement>('#app')!
app.innerHTML = `
  <div id="game">
    <div id="start-screen">
      <div class="start-content">
        <div class="menu-kicker"><span></span> FACILITY 07 // RESTRICTED</div>
        <div class="title-lockup">
          <p class="eyebrow">PSYCHOLOGICAL HORROR SYSTEM</p>
          <h1>ECHO<span>:</span></h1>
          <h2>THE ADAPTIVE NIGHTMARE</h2>
        </div>
        <div class="menu-grid">
          <div class="mission-brief">
            <span>ACTIVE DIRECTIVE / 01</span>
            <p>Recover the security credential, restore generator power, and survive the exit protocol.</p>
          </div>
          <div class="system-status">
            <span>SUBJECT STATUS</span>
            <strong>UNIDENTIFIED</strong>
            <small>NETWORK: STANDBY</small>
          </div>
        </div>
        <button id="start-button">ENTER THE FACILITY</button>
        <p class="controls-hint">WASD MOVE <i></i> SHIFT SPRINT <i></i> C CROUCH <i></i> E INTERACT <i></i> P PAUSE</p>
      </div>
    </div>
    <div id="hud">
      <div class="hud-top">
        <span id="room-name">ENTRANCE</span>
        <span id="status">SIGNAL: UNSTABLE</span>
      </div>
      <div id="threat-panel"><span class="hud-label">THREAT</span><strong id="threat-level">CLEAR</strong></div>
      <div class="crosshair"><span></span><span></span></div>
      <div class="hud-bottom">
        <div><span class="hud-label">VITAL SIGNS</span><div class="health-track"><div id="health-bar"></div></div></div>
        <div><span class="hud-label">STAMINA</span><div class="health-track"><div id="stamina-bar"></div></div></div>
        <div id="objective">OBJECTIVE: ACCESS THE SECURITY ROOM</div>
        <div id="flashlight-status">FLASHLIGHT: ON [F]</div>
      </div>
    </div>
    <div id="mission-tracker">
      <span class="hud-label">MISSION ROUTE</span>
      <div data-step="card"><b>01</b><span>Find Security Card</span><em>RESEARCH CORRIDOR</em></div>
      <div data-step="door"><b>02</b><span>Open Security Room</span><em>LEFT WALL / Z = -20</em></div>
      <div data-step="fuse"><b>03</b><span>Take Generator Fuse</span><em>SECURITY ROOM</em></div>
      <div data-step="key"><b>04</b><span>Find Generator Key</span><em>RIGHT WALL / STORAGE</em></div>
      <div data-step="power"><b>05</b><span>Restore Power</span><em>LEFT WALL / GENERATOR</em></div>
      <div data-step="exit"><b>06</b><span>Unlock the Exit</span><em>Z = -43</em></div>
    </div>
    <div id="interaction-message"></div>
    <div id="interaction-prompt"></div>
    <div id="inventory-panel"><span class="hud-label">INVENTORY [I]</span><div id="inventory-items">EMPTY</div></div>
    <div id="profile-panel"><span>ADAPTIVE PROFILE</span><strong id="profile-name">CALIBRATING</strong></div>
    <div id="pause-screen" class="overlay-screen">
      <div class="pause-content">
        <p class="eyebrow">SYSTEM PAUSED</p>
        <h2>PAUSE</h2>
        <label>Mouse sensitivity <input id="sensitivity-input" type="range" min="0.4" max="1.8" step="0.1" value="1"></label>
        <label>FOV <input id="fov-input" type="range" min="60" max="90" step="1" value="75"></label>
        <button id="resume-button">RESUME</button>
      </div>
    </div>
    <div id="end-screen" class="overlay-screen"><div><p id="end-eyebrow" class="eyebrow">FACILITY 07</p><h2 id="end-title">GAME OVER</h2><p id="end-description"></p><button id="restart-button">RESTART</button></div></div>
  </div>
`

const gameElement = document.querySelector<HTMLDivElement>('#game')!
const startScreen = document.querySelector<HTMLDivElement>('#start-screen')!
const startButton = document.querySelector<HTMLButtonElement>('#start-button')!
const statusElement = document.querySelector<HTMLSpanElement>('#status')!
const healthBar = document.querySelector<HTMLDivElement>('#health-bar')!
const staminaBar = document.querySelector<HTMLDivElement>('#stamina-bar')!
const objectiveElement = document.querySelector<HTMLDivElement>('#objective')!
const flashlightStatus = document.querySelector<HTMLDivElement>('#flashlight-status')!
const interactionMessage = document.querySelector<HTMLDivElement>('#interaction-message')!
const interactionPrompt = document.querySelector<HTMLDivElement>('#interaction-prompt')!
const inventoryItems = document.querySelector<HTMLDivElement>('#inventory-items')!
const profileName = document.querySelector<HTMLElement>('#profile-name')!
const pauseScreen = document.querySelector<HTMLDivElement>('#pause-screen')!
const endScreen = document.querySelector<HTMLDivElement>('#end-screen')!
const endTitle = document.querySelector<HTMLElement>('#end-title')!
const endEyebrow = document.querySelector<HTMLElement>('#end-eyebrow')!
const endDescription = document.querySelector<HTMLElement>('#end-description')!
const roomName = document.querySelector<HTMLElement>('#room-name')!
const threatLevel = document.querySelector<HTMLElement>('#threat-level')!
const sensitivityInput = document.querySelector<HTMLInputElement>('#sensitivity-input')!
const fovInput = document.querySelector<HTMLInputElement>('#fov-input')!
const missionTracker = document.querySelector<HTMLDivElement>('#mission-tracker')!

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x050609)
scene.fog = new THREE.FogExp2(0x080a0e, 0.03)

const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 100)
camera.position.set(0, 1.7, 17)

const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setSize(innerWidth, innerHeight)
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1
renderer.outputColorSpace = THREE.SRGBColorSpace
gameElement.prepend(renderer.domElement)

const controls = new PointerLockControls(camera, renderer.domElement)
scene.add(camera)

const savedSensitivity = Number(localStorage.getItem('echo-sensitivity') ?? '1')
const savedFov = Number(localStorage.getItem('echo-fov') ?? '75')
sensitivityInput.value = String(savedSensitivity)
fovInput.value = String(savedFov)
controls.pointerSpeed = savedSensitivity
camera.fov = savedFov
camera.updateProjectionMatrix()

const ambientLight = new THREE.AmbientLight(0x808990, 0.65)
scene.add(ambientLight)

const flashlight = new THREE.SpotLight(0xdce8ff, 32, 28, Math.PI / 7, 0.45, 1.2)
flashlight.position.set(0, 0, 0)
flashlight.castShadow = true
flashlight.shadow.mapSize.set(1024, 1024)
const flashlightTarget = new THREE.Object3D()
flashlightTarget.position.set(0, 0, -1)
camera.add(flashlight, flashlightTarget)
flashlight.target = flashlightTarget

const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x25282b, roughness: 0.92, metalness: 0.15 })
const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x30343a, roughness: 0.88 })
const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x11151b, roughness: 0.8 })
const metalMaterial = new THREE.MeshStandardMaterial({ color: 0x555b60, roughness: 0.55, metalness: 0.65 })
const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x9b8050, roughness: 0.38, metalness: 0.78 })
const rackMaterial = new THREE.MeshStandardMaterial({ color: 0x303a3e, roughness: 0.58, metalness: 0.72 })
const cabinetMaterial = new THREE.MeshStandardMaterial({ color: 0x252e33, roughness: 0.42, metalness: 0.74 })
const rubberMaterial = new THREE.MeshStandardMaterial({ color: 0x121619, roughness: 0.82, metalness: 0.12 })
const wallPanelMaterial = new THREE.MeshStandardMaterial({ color: 0x394147, roughness: 0.72, metalness: 0.42 })
const conduitMaterial = new THREE.MeshStandardMaterial({ color: 0x20272a, roughness: 0.62, metalness: 0.72 })
const hazardMaterial = new THREE.MeshStandardMaterial({ color: 0x8c7041, roughness: 0.8, metalness: 0.12 })
const specimenMaterial = new THREE.MeshStandardMaterial({
  color: 0x7cae9a,
  emissive: 0x183a31,
  emissiveIntensity: 0.35,
  roughness: 0.28,
  metalness: 0.08,
  transparent: true,
  opacity: 0.78,
})

function addBox(width: number, height: number, depth: number, x: number, y: number, z: number, material: THREE.Material, shadow = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material)
  mesh.position.set(x, y, z)
  mesh.castShadow = shadow
  mesh.receiveShadow = true
  scene.add(mesh)
  return mesh
}

function addConduit(radius: number, startZ: number, endZ: number, x: number, y: number): void {
  const length = startZ - endZ
  const conduit = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, length, 10),
    conduitMaterial,
  )
  conduit.rotation.x = Math.PI / 2
  conduit.position.set(x, y, (startZ + endZ) / 2)
  conduit.receiveShadow = true
  scene.add(conduit)
}

function makePlaqueMaterial(title: string, subtitle: string): THREE.MeshBasicMaterial {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 160
  const context = canvas.getContext('2d')
  if (context) {
    context.fillStyle = '#11191d'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.strokeStyle = '#9b8050'
    context.lineWidth = 8
    context.strokeRect(8, 8, canvas.width - 16, canvas.height - 16)
    context.fillStyle = '#d5c28e'
    context.font = 'bold 42px sans-serif'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(title.toUpperCase(), 256, 58, 460)
    context.fillStyle = '#89939a'
    context.font = '22px monospace'
    context.fillText(subtitle.toUpperCase(), 256, 116, 460)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshBasicMaterial({ map: texture })
}

function addIndustrialCase(
  x: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  title: string,
  subtitle: string,
  bodyMaterial: THREE.Material,
): void {
  const frontZ = z + depth / 2 + 0.025
  addBox(width, height, depth, x, height / 2, z, bodyMaterial)
  addBox(width + 0.08, 0.09, depth + 0.08, x, 0.08, z, rackMaterial, false)
  addBox(width * 0.72, height * 0.48, 0.035, x, height * 0.58, frontZ, rubberMaterial, false)
  addBox(width + 0.05, 0.06, depth + 0.05, x, height + 0.02, z, metalMaterial, false)

  for (const xOffset of [-width * 0.4, width * 0.4]) {
    addBox(0.055, height * 0.76, 0.06, x + xOffset, height * 0.52, frontZ + 0.035, rackMaterial, false)
  }
  for (let vent = 0; vent < 4; vent += 1) {
    addBox(width * 0.42, 0.025, 0.025, x, height * 0.34 + vent * 0.075, frontZ + 0.04, metalMaterial, false)
  }
  for (let stripe = 0; stripe < 4; stripe += 1) {
    addBox(0.08, 0.12, 0.025, x + width * 0.2 + stripe * 0.1, 0.2, frontZ + 0.04,
      stripe % 2 === 0 ? hazardMaterial : rubberMaterial, false)
  }

  const plaqueHeight = Math.min(0.24, height * 0.2)
  const plaqueWidth = Math.min(width * 0.62, plaqueHeight * 3.2)
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(plaqueWidth, plaqueHeight),
    makePlaqueMaterial(title, subtitle),
  )
  plaque.position.set(x, height * 0.76, frontZ + 0.045)
  scene.add(plaque)

  const indicator = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0x75b9a2 }),
  )
  indicator.position.set(x + width * 0.34, height * 0.82, frontZ + 0.05)
  scene.add(indicator)
}

addBox(9, 0.3, 65, 0, -0.15, -12, floorMaterial)
addBox(9, 0.3, 65, 0, 4.2, -12, darkMaterial)
addBox(9, 4.5, 0.4, 0, 2, -44, wallMaterial)
addBox(9, 4.5, 0.4, 0, 2, 20, wallMaterial)

for (let z = 17; z >= -41; z -= 4) {
  addBox(0.025, 0.012, 0.9, 0, 0.012, z,
    new THREE.MeshBasicMaterial({ color: 0x6d714f }), false)
}

for (let z = 15; z >= -40; z -= 5) {
  addBox(0.12, 3.5, 0.12, -4.25, 2, z, metalMaterial, false)
  addBox(0.12, 3.5, 0.12, 4.25, 2, z, metalMaterial, false)
  addBox(1.2, 0.08, 0.25, 0, 3.85, z, new THREE.MeshBasicMaterial({ color: 0x9bb7d5 }), false)
  const light = new THREE.PointLight(0x9bb7d5, z === -32 ? 1.5 : 2.6, 14)
  light.position.set(0, 3.7, z)
  scene.add(light)
}

const rooms = [
  { name: 'ENTRANCE', z: 14 },
  { name: 'MAIN CORRIDOR', z: 2 },
  { name: 'RESEARCH LAB', z: -10 },
  { name: 'SECURITY ACCESS', z: -20 },
  { name: 'STORAGE ACCESS', z: -28 },
  { name: 'GENERATOR ACCESS', z: -36 },
  { name: 'EXIT', z: -42 },
]
rooms.forEach((room) => {
  const sign = addBox(2.2, 0.64, 0.1, 0, 3.38, room.z, rubberMaterial, false)
  sign.userData.roomName = room.name
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(1.95, 0.56),
    makePlaqueMaterial(room.name, 'Facility 07 / Sector'),
  )
  label.position.set(0, 3.38, room.z + 0.056)
  scene.add(label)
})

const obstacles: Obstacle[] = [
  { x: -3.15, z: 3, width: 1.75, depth: 1.05 },
  { x: 2.5, z: -5, width: 1.4, depth: 1.4 },
  { x: -2.8, z: -15, width: 2, depth: 0.8 },
  { x: 2.5, z: -25, width: 1.5, depth: 1.5 },
]
const securityDoorCollider: Obstacle = {
  x: -4.5,
  z: -20,
  width: 0.4,
  depth: 2.4,
}
obstacles.push(securityDoorCollider)
const cartX = -3.15
const cartZ = 3
addBox(1.52, 0.09, 0.82, cartX, 0.37, cartZ, rackMaterial)
addBox(1.42, 0.07, 0.74, cartX, 0.75, cartZ, metalMaterial)
for (const xOffset of [-0.66, 0.66]) {
  for (const zOffset of [-0.32, 0.32]) {
    addBox(0.055, 0.48, 0.055, cartX + xOffset, 0.55, cartZ + zOffset, rackMaterial, false)
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.09, 14),
      rubberMaterial,
    )
    wheel.rotation.z = Math.PI / 2
    wheel.position.set(cartX + xOffset, 0.15, cartZ + zOffset)
    wheel.castShadow = true
    scene.add(wheel)
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.1, 10),
      trimMaterial,
    )
    hub.rotation.z = Math.PI / 2
    hub.position.copy(wheel.position)
    scene.add(hub)
  }
}
for (const xOffset of [-0.53, 0.53]) {
  const handleSupport = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.32, 10),
    metalMaterial,
  )
  handleSupport.position.set(cartX + xOffset, 0.94, cartZ + 0.36)
  scene.add(handleSupport)
}
const cartHandle = new THREE.Mesh(
  new THREE.CylinderGeometry(0.04, 0.04, 1.12, 12),
  trimMaterial,
)
cartHandle.rotation.z = Math.PI / 2
cartHandle.position.set(cartX, 1.1, cartZ + 0.36)
scene.add(cartHandle)
addBox(0.7, 0.24, 0.48, cartX, 0.53, cartZ - 0.08, cabinetMaterial)
for (const xOffset of [-0.34, 0.34]) {
  const vial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.085, 0.22, 12),
    specimenMaterial,
  )
  vial.position.set(cartX + xOffset, 0.9, cartZ - 0.12)
  scene.add(vial)
  const vialCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.045, 12),
    trimMaterial,
  )
  vialCap.position.set(cartX + xOffset, 1.03, cartZ - 0.12)
  scene.add(vialCap)
}
const cartLabel = new THREE.Mesh(
  new THREE.PlaneGeometry(0.9, 0.25),
  makePlaqueMaterial('Specimen Cart', 'Lab Transfer / 04'),
)
cartLabel.position.set(cartX, 0.57, cartZ + 0.424)
scene.add(cartLabel)
addIndustrialCase(2.5, -5, 1.4, 0.8, 1.4, 'SERVICE CASE', 'Electrical / 02', darkMaterial)
addIndustrialCase(-2.8, -15, 2, 1.5, 0.8, 'SPECIMEN LOCKER', 'Containment / 03', wallMaterial)
addIndustrialCase(2.5, -25, 1.5, 1.5, 1.5, 'SUPPLY CRATE', 'Storage / 07', metalMaterial)
addBox(2.5, 3.2, 0.2, -4.1, 1.6, -8, darkMaterial)
addBox(2.5, 3.2, 0.2, 4.1, 1.6, -20, darkMaterial)

function addCollisionWall(
  width: number,
  height: number,
  depth: number,
  x: number,
  y: number,
  z: number,
): void {
  addBox(width, height, depth, x, y, z, wallMaterial)
  obstacles.push({ x, z, width, depth })
}

const sideWallSegments = [
  { side: -1, start: 20, end: -18.5 },
  { side: -1, start: -21.5, end: -34.5 },
  { side: -1, start: -37.5, end: -44 },
  { side: 1, start: 20, end: -25.5 },
  { side: 1, start: -28.5, end: -44 },
]
for (const segment of sideWallSegments) {
  const depth = segment.start - segment.end
  const centerZ = (segment.start + segment.end) / 2
  addCollisionWall(0.4, 4.5, depth, segment.side * 4.5, 2, centerZ)
  addBox(0.12, 0.28, depth, segment.side * 4.15, 0.14, centerZ,
    new THREE.MeshStandardMaterial({ color: 0x171a1e, roughness: 0.7, metalness: 0.35 }), false)
  addBox(0.04, 4.1, depth, segment.side * 4.32, 2.05, centerZ,
    new THREE.MeshStandardMaterial({ color: 0x24282d, roughness: 0.82 }), false)
}

for (const segment of sideWallSegments) {
  const panelX = segment.side * 4.275
  for (let z = segment.start - 2; z > segment.end + 1.5; z -= 4.4) {
    addBox(0.035, 2.5, 3.35, panelX, 2, z, wallPanelMaterial, false)
    for (const offset of [-1.65, 1.65]) {
      addBox(0.045, 2.55, 0.055, segment.side * 4.24, 2, z + offset, metalMaterial, false)
    }
    addBox(0.05, 0.42, 1.25, segment.side * 4.235, 3.08, z, rackMaterial, false)
    for (let vent = 0; vent < 4; vent += 1) {
      addBox(0.03, 0.025, 0.82, segment.side * 4.2, 2.95 + vent * 0.085, z, metalMaterial, false)
    }
  }
  addConduit(0.065, segment.start - 0.3, segment.end + 0.3, segment.side * 4.16, 3.45)
  addConduit(0.035, segment.start - 0.3, segment.end + 0.3, segment.side * 4.16, 3.28)
}

for (const emergencyLamp of [
  { side: -1, z: -8 },
  { side: 1, z: -18 },
  { side: -1, z: -40 },
]) {
  const x = emergencyLamp.side * 4.14
  addBox(0.08, 0.3, 0.62, x, 2.95, emergencyLamp.z, rubberMaterial, false)
  addBox(0.035, 0.14, 0.38, x - emergencyLamp.side * 0.055, 2.95, emergencyLamp.z,
    new THREE.MeshBasicMaterial({ color: 0xb84039 }), false)
  const emergencyLight = new THREE.PointLight(0xb84039, 1.4, 7)
  emergencyLight.position.set(emergencyLamp.side * 3.85, 2.9, emergencyLamp.z)
  scene.add(emergencyLight)
}

for (const x of [-3.25, 3.25]) {
  addConduit(0.085, 17, -40, x, 3.94)
  for (let z = 15; z >= -40; z -= 5) {
    addBox(0.48, 0.055, 0.08, x, 3.84, z, metalMaterial, false)
  }
}

for (const x of [-3.78, 3.78]) {
  for (const z of [-18.5, -21.5, -25.5, -28.5, -34.5, -37.5]) {
    addBox(0.56, 0.018, 0.07, x, 0.012, z, hazardMaterial, false)
  }
}

const sideRooms = [
  { side: -1, name: 'SECURITY ROOM', z: -20, minZ: -23, maxZ: -17 },
  { side: 1, name: 'STORAGE ROOM', z: -27, minZ: -30, maxZ: -24 },
  { side: -1, name: 'GENERATOR ROOM', z: -36, minZ: -39, maxZ: -33 },
]
for (const room of sideRooms) {
  const roomWidth = 6.5
  const roomDepth = room.maxZ - room.minZ
  const roomCenterX = room.side * 7.75
  addBox(roomWidth, 0.3, roomDepth, roomCenterX, -0.15, room.z, floorMaterial)
  addBox(roomWidth, 0.3, roomDepth, roomCenterX, 4.35, room.z, darkMaterial)
  addCollisionWall(0.4, 4.5, roomDepth, room.side * 10.8, 2, room.z)
  addCollisionWall(roomWidth, 4.5, 0.4, roomCenterX, 2, room.minZ)
  addCollisionWall(roomWidth, 4.5, 0.4, roomCenterX, 2, room.maxZ)
  addBox(0.1, 0.4, 2.75, room.side * 4.3, 3.55, room.z, rackMaterial, false)
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 0.3),
    makePlaqueMaterial(room.name, 'Facility 07 / Access'),
  )
  sign.position.set(room.side * 4.23, 3.55, room.z)
  sign.rotation.y = -room.side * Math.PI / 2
  scene.add(sign)

  if (room.name === 'SECURITY ROOM') {
    const benchPosition = new THREE.Vector3(-7.5, 0, room.z)
    addBox(1.45, 0.14, 1, benchPosition.x, 0.44, benchPosition.z, rackMaterial)
    addBox(1.22, 0.06, 0.82, benchPosition.x, 0.54, benchPosition.z, trimMaterial)
    for (const x of [-0.58, 0.58]) {
      for (const z of [-0.38, 0.38]) {
        addBox(0.09, 0.44, 0.09, benchPosition.x + x, 0.22, benchPosition.z + z, rackMaterial)
      }
    }
    addBox(0.16, 1.25, 1.6, -10.48, 1.8, room.z, rubberMaterial)
    addBox(0.08, 0.9, 1.25, -10.36, 1.8, room.z, rackMaterial)
    const securityLight = new THREE.PointLight(0x61d4c1, 1.8, 6)
    securityLight.position.set(benchPosition.x, 2.8, room.z)
    scene.add(securityLight)
    addBox(0.9, 0.08, 0.35, benchPosition.x, 3.78, room.z, rubberMaterial, false)
    addBox(0.68, 0.035, 0.24, benchPosition.x, 3.72, room.z,
      new THREE.MeshBasicMaterial({ color: 0x82d5c6 }), false)
    obstacles.push({ x: benchPosition.x, z: benchPosition.z, width: 1.45, depth: 1 })
  }

  if (room.name === 'STORAGE ROOM') {
    const rackX = 9.95
    const rackZ = room.z
    for (const z of [rackZ - 2.25, rackZ + 2.25]) {
      addBox(0.1, 3.05, 0.1, 9.5, 1.52, z, rackMaterial)
      addBox(0.1, 3.05, 0.1, 10.3, 1.52, z, rackMaterial)
    }
    for (const y of [0.35, 1.35, 2.35]) {
      addBox(0.9, 0.12, 4.75, rackX, y, rackZ, metalMaterial)
      addBox(0.92, 0.035, 4.65, rackX, y + 0.08, rackZ, trimMaterial, false)
    }
    for (const crate of [
      { x: 9.75, y: 0.75, z: rackZ - 1.45, color: 0x55634f },
      { x: 9.75, y: 0.75, z: rackZ + 0.05, color: 0x66573f },
      { x: 9.75, y: 1.75, z: rackZ + 1.35, color: 0x48585c },
      { x: 9.75, y: 2.75, z: rackZ - 0.25, color: 0x5b5948 },
    ]) {
      const crateMaterial = new THREE.MeshStandardMaterial({
        color: crate.color,
        roughness: 0.78,
        metalness: 0.18,
      })
      addBox(0.52, 0.56, 0.82, crate.x, crate.y, crate.z, crateMaterial)
      addBox(0.55, 0.07, 0.88, crate.x, crate.y + 0.31, crate.z, rackMaterial)
      addBox(0.04, 0.18, 0.28, crate.x - 0.29, crate.y, crate.z, trimMaterial, false)
    }
    obstacles.push({ x: rackX, z: rackZ, width: 0.95, depth: 4.8 })

    addBox(1.1, 0.1, 3.9, 5.2, 0.06, rackZ, trimMaterial, false)
    addBox(1.1, 0.035, 3.7, 5.2, 0.12, rackZ, rubberMaterial, false)
    addBox(1.35, 0.12, 0.42, 5.65, 0.72, rackZ + 2.05, rackMaterial)
    addBox(1.35, 0.12, 0.42, 5.65, 0.72, rackZ + 1.55, rackMaterial)

    addBox(0.9, 0.38, 0.76, 7.5, 0.19, rackZ, cabinetMaterial)
    addBox(0.96, 0.06, 0.82, 7.5, 0.41, rackZ, trimMaterial)
    obstacles.push({ x: 7.5, z: rackZ, width: 0.9, depth: 0.76 })

    addBox(1.4, 0.12, 0.48, 7.75, 3.82, rackZ, rubberMaterial, false)
    addBox(1.18, 0.035, 0.34, 7.75, 3.74, rackZ, new THREE.MeshBasicMaterial({ color: 0xe7bd70 }), false)
    const storageLight = new THREE.PointLight(0xffc878, 2.2, 9)
    storageLight.position.set(7.75, 3.45, rackZ)
    scene.add(storageLight)
  }
}

const redLight = new THREE.PointLight(0x8d1010, 2.5, 10)
const generatorPosition = new THREE.Vector3(-7.5, 0, -36)
redLight.position.set(generatorPosition.x + 0.7, 2.8, generatorPosition.z)
scene.add(redLight)
addBox(1.9, 0.22, 1.55, generatorPosition.x, 0.11, generatorPosition.z, rubberMaterial)
addBox(1.65, 2.1, 1.25, generatorPosition.x, 1.15, generatorPosition.z, cabinetMaterial)
addBox(1.78, 0.12, 1.38, generatorPosition.x, 2.24, generatorPosition.z, rackMaterial)
addBox(1.45, 0.08, 1.05, generatorPosition.x, 2.34, generatorPosition.z, trimMaterial)
for (const zOffset of [-0.5, 0.5]) {
  addBox(1.78, 0.12, 0.16, generatorPosition.x, 0.42, generatorPosition.z + zOffset, rackMaterial)
  addBox(1.78, 0.1, 0.16, generatorPosition.x, 1.98, generatorPosition.z + zOffset, rackMaterial)
}

const generatorFrontX = generatorPosition.x + 0.84
addBox(0.05, 1.48, 0.92, generatorFrontX, 1.28, generatorPosition.z, rubberMaterial)
addBox(0.07, 0.94, 0.7, generatorFrontX + 0.025, 1.62, generatorPosition.z, rackMaterial)
for (let index = 0; index < 6; index += 1) {
  addBox(0.04, 0.045, 0.58, generatorFrontX + 0.07, 0.84 + index * 0.13, generatorPosition.z + 0.12, metalMaterial, false)
}
const generatorDisplay = new THREE.Mesh(
  new THREE.PlaneGeometry(0.55, 0.27),
  new THREE.MeshBasicMaterial({ color: 0x5ca7a1 }),
)
generatorDisplay.position.set(generatorFrontX + 0.075, 1.78, generatorPosition.z - 0.13)
generatorDisplay.rotation.y = Math.PI / 2
scene.add(generatorDisplay)
const generatorPlaque = new THREE.Mesh(
  new THREE.PlaneGeometry(0.82, 0.24),
  makePlaqueMaterial('Generator', 'Facility 07 / Power'),
)
generatorPlaque.position.set(generatorFrontX + 0.078, 2.05, generatorPosition.z - 0.12)
generatorPlaque.rotation.y = Math.PI / 2
scene.add(generatorPlaque)
const generatorStatusMaterial = new THREE.MeshBasicMaterial({ color: 0xe24335 })
const generatorStatusLight = new THREE.Mesh(
  new THREE.SphereGeometry(0.09, 12, 10),
  generatorStatusMaterial,
)
generatorStatusLight.position.set(generatorFrontX + 0.12, 1.58, generatorPosition.z + 0.32)
scene.add(generatorStatusLight)

const generatorWheel = new THREE.Mesh(
  new THREE.TorusGeometry(0.22, 0.035, 8, 18),
  trimMaterial,
)
generatorWheel.position.set(generatorFrontX + 0.13, 0.62, generatorPosition.z - 0.28)
generatorWheel.rotation.y = Math.PI / 2
scene.add(generatorWheel)
for (const zOffset of [-0.43, 0.43]) {
  const pipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 0.7, 10),
    metalMaterial,
  )
  pipe.position.set(generatorPosition.x + 0.25, 2.67, generatorPosition.z + zOffset)
  pipe.rotation.z = Math.PI / 2
  scene.add(pipe)
}
obstacles.push({
  x: generatorPosition.x,
  z: generatorPosition.z,
  width: 1.9,
  depth: 1.55,
})

const securityDoor = new InteractiveDoor(
  'SECURITY ROOM',
  new THREE.Vector3(-4.5, 0, -20),
  true,
  'side',
)
const exitDoor = new InteractiveDoor(
  'EXIT',
  new THREE.Vector3(0, 0, -43),
  true,
)
scene.add(securityDoor.mesh, exitDoor.mesh)

const computerPosition = new THREE.Vector3(2.2, 1.2, -10)
addBox(1.7, 0.12, 0.82, computerPosition.x, 0.78, computerPosition.z, rackMaterial)
addBox(1.55, 0.025, 0.66, computerPosition.x, 0.852, computerPosition.z, metalMaterial, false)
for (const xOffset of [-0.68, 0.68]) {
  for (const zOffset of [-0.3, 0.3]) {
    addBox(0.08, 0.72, 0.08, computerPosition.x + xOffset, 0.36, computerPosition.z + zOffset, rackMaterial)
  }
}
addBox(1.45, 0.08, 0.06, computerPosition.x, 0.18, computerPosition.z + 0.3, rubberMaterial, false)
for (const xOffset of [-0.63, 0.63]) {
  const specimen = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.09, 0.28, 12),
    specimenMaterial,
  )
  specimen.position.set(computerPosition.x + xOffset, 1.01, computerPosition.z - 0.13)
  scene.add(specimen)
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, 0.045, 12),
    trimMaterial,
  )
  cap.position.set(computerPosition.x + xOffset, 1.173, computerPosition.z - 0.13)
  scene.add(cap)
}
obstacles.push({
  x: computerPosition.x,
  z: computerPosition.z,
  width: 1.7,
  depth: 0.82,
})
const computer = new THREE.Mesh(
  new THREE.BoxGeometry(1.1, 0.65, 0.55),
  new THREE.MeshStandardMaterial({
    color: 0x20252d,
    roughness: 0.55,
    metalness: 0.25,
  }),
)
computer.position.copy(computerPosition)
computer.castShadow = true
scene.add(computer)

const computerScreen = new THREE.Mesh(
  new THREE.PlaneGeometry(0.78, 0.38),
  new THREE.MeshBasicMaterial({ color: 0x5da3a0 }),
)
computerScreen.position.set(computerPosition.x, 1.72, computerPosition.z - 0.29)
computerScreen.rotation.x = -0.08
scene.add(computerScreen)

const drawerPosition = new THREE.Vector3(-2.6, 0.25, -5)
const drawer = new THREE.Group()
drawer.position.copy(drawerPosition)

const cabinetBody = new THREE.Mesh(
  new THREE.BoxGeometry(1.35, 1.15, 0.72),
  cabinetMaterial,
)
cabinetBody.position.y = 0.575
cabinetBody.castShadow = true
cabinetBody.receiveShadow = true
drawer.add(cabinetBody)

function addDrawerBox(
  width: number,
  height: number,
  depth: number,
  x: number,
  y: number,
  z: number,
  material: THREE.Material,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  drawer.add(mesh)
  return mesh
}

addDrawerBox(1.5, 0.12, 0.86, 0, 1.18, 0, rackMaterial)
addDrawerBox(1.26, 0.1, 0.58, 0, 0.05, 0, rubberMaterial)
for (const x of [-0.56, 0.56]) {
  for (const z of [-0.28, 0.28]) {
    addDrawerBox(0.1, 0.3, 0.1, x, -0.1, z, rackMaterial)
  }
}
addDrawerBox(0.07, 0.78, 0.78, -0.65, 0.58, 0, rackMaterial)
addDrawerBox(0.07, 0.78, 0.78, 0.65, 0.58, 0, rackMaterial)
for (const y of [0.42, 0.54, 0.66, 0.78]) {
  addDrawerBox(0.025, 0.035, 0.36, -0.692, y, -0.04, rubberMaterial)
  addDrawerBox(0.025, 0.035, 0.36, 0.692, y, -0.04, rubberMaterial)
}

const drawerRecess = new THREE.Mesh(
  new THREE.BoxGeometry(1.24, 0.43, 0.035),
  rubberMaterial,
)
drawerRecess.position.set(0, 0.78, -0.375)
drawer.add(drawerRecess)

for (const x of [-0.62, 0.62]) {
  addDrawerBox(0.07, 0.46, 0.08, x, 0.78, -0.4, trimMaterial)
}
for (const y of [0.55, 1.01]) {
  addDrawerBox(1.3, 0.07, 0.08, 0, y, -0.4, trimMaterial)
}

const drawerFront = new THREE.Group()
drawerFront.position.set(0, 0.78, -0.43)
const drawerFace = new THREE.Mesh(
  new THREE.BoxGeometry(1.15, 0.32, 0.08),
  cabinetMaterial,
)
drawerFront.add(drawerFace)

const faceInset = new THREE.Mesh(
  new THREE.BoxGeometry(0.88, 0.19, 0.035),
  cabinetMaterial,
)
faceInset.position.set(0, 0, -0.05)
drawerFront.add(faceInset)

const drawerHandle = new THREE.Mesh(
  new THREE.CylinderGeometry(0.035, 0.035, 0.42, 12),
  trimMaterial,
)
drawerHandle.rotation.z = Math.PI / 2
drawerHandle.position.set(0, -0.01, -0.1)
drawerFront.add(drawerHandle)
for (const x of [-0.16, 0.16]) {
  const handleMount = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.1, 10), rackMaterial)
  handleMount.rotation.x = Math.PI / 2
  handleMount.position.set(x, -0.01, -0.06)
  drawerFront.add(handleMount)
}

const labelPlate = new THREE.Mesh(
  new THREE.BoxGeometry(0.48, 0.11, 0.025),
  rubberMaterial,
)
labelPlate.position.set(0, 0.1, -0.06)
drawerFront.add(labelPlate)
const drawerLabel = new THREE.Mesh(
  new THREE.PlaneGeometry(0.42, 0.1),
  makePlaqueMaterial('D-03', 'Battery'),
)
drawerLabel.position.set(0, 0.1, -0.075)
drawerLabel.rotation.y = Math.PI
drawerFront.add(drawerLabel)

for (const x of [-0.48, 0.48]) {
  for (const y of [-0.11, 0.11]) {
    const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), trimMaterial)
    bolt.position.set(x, y, -0.058)
    drawerFront.add(bolt)
  }
}
let drawerFaceElement: THREE.Group | null = drawerFront
drawer.add(drawerFront)

const cabinetLight = new THREE.Mesh(
  new THREE.SphereGeometry(0.045, 10, 8),
  new THREE.MeshBasicMaterial({ color: 0x7de0ba }),
)
cabinetLight.position.set(0.48, 1.05, -0.42)
drawer.add(cabinetLight)
scene.add(drawer)
obstacles.push({
  x: drawerPosition.x,
  z: drawerPosition.z,
  width: 1.55,
  depth: 0.9,
})

const playerMovement = new PlayerMovement(camera, controls, obstacles)
const footstepAudio = new FootstepAudio()
const inventory = new Inventory()
const health = new HealthSystem()
const game = new GameManager()
const tracker = new PlayerBehaviorTracker()
footstepAudio.onStep = () => tracker.recordSound()
const director = new AdaptiveDirector()
const aiService = new AIService()
const puzzleManager = new PuzzleManager()
const lightingManager = new LightingManager()
const audioManager = new AudioManager()
const playerInteraction = new PlayerInteraction()
const eventManager = new EventManager()

const hidingSpot = new THREE.Vector3(-2.8, 0, -15)
let hiding = false
let inventoryVisible = false
let flashlightEnabled = true
let elapsedTime = 0
let behaviorTimer = 0
let sessionId: string | null = null
let lastProfile = 'CALIBRATING'
let batterySeconds = 0

const pickups: Array<{ item: InventoryItem; position: THREE.Vector3; collected: boolean }> = [
  { item: 'Security Card', position: new THREE.Vector3(0, 0.65, -18), collected: false },
  { item: 'Generator Fuse', position: new THREE.Vector3(-7.5, 0.78, -20), collected: false },
  { item: 'Generator Key', position: new THREE.Vector3(7.5, 0.65, -27), collected: false },
  { item: 'Medical Kit', position: new THREE.Vector3(-2.2, 0.5, 3), collected: false },
  { item: 'Battery', position: new THREE.Vector3(2.5, 0.5, -5), collected: false },
]
function isPickupAvailable(pickup: (typeof pickups)[number]): boolean {
  if (pickup.item === 'Generator Fuse') return securityDoor.isOpen
  if (pickup.item === 'Generator Key') {
    return securityDoor.isOpen && inventory.has('Generator Fuse')
  }
  return true
}

const pickupMeshes = pickups.map((pickup) => {
  const group = new THREE.Group()
  group.position.copy(pickup.position)

  const beacon = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.018, 6, 24),
    new THREE.MeshBasicMaterial({
      color: pickup.item === 'Generator Fuse'
        ? 0x61d4c1
        : pickup.item === 'Security Card' || pickup.item === 'Generator Key'
          ? 0xd9a85d
          : 0x77a9a0,
      transparent: true,
      opacity: 0.72,
    }),
  )
  beacon.rotation.x = Math.PI / 2
  beacon.position.y = pickup.item === 'Generator Key'
    ? -0.17
    : pickup.item === 'Generator Fuse'
      ? -0.27
      : -0.42
  group.add(beacon)
  group.userData.beacon = beacon

  if (pickup.item === 'Security Card') {
    const card = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.025, 0.25),
      new THREE.MeshStandardMaterial({ color: 0xc8a95b, roughness: 0.35, metalness: 0.65 }),
    )
    card.castShadow = true
    group.add(card)
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.03, 0.25),
      new THREE.MeshBasicMaterial({ color: 0x2a2924 }),
    )
    stripe.position.x = -0.13
    group.add(stripe)
  } else if (pickup.item === 'Generator Key') {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.09, 0.025, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xb7a164, roughness: 0.28, metalness: 0.9 }),
    )
    ring.rotation.y = Math.PI / 2
    ring.position.y = 0.05
    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.035, 0.035),
      new THREE.MeshStandardMaterial({ color: 0xb7a164, roughness: 0.28, metalness: 0.9 }),
    )
    shaft.position.set(0.15, 0.05, 0)
    group.add(ring, shaft)
  } else if (pickup.item === 'Generator Fuse') {
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.34, 16),
      new THREE.MeshPhysicalMaterial({
        color: 0x9ce5d8,
        emissive: 0x287a6d,
        emissiveIntensity: 0.55,
        roughness: 0.2,
        metalness: 0.1,
        transparent: true,
        opacity: 0.48,
      }),
    )
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.28, 12),
      new THREE.MeshStandardMaterial({
        color: 0x54d8c0,
        emissive: 0x34ad98,
        emissiveIntensity: 1.1,
        roughness: 0.3,
      }),
    )
    const capMaterial = new THREE.MeshStandardMaterial({
      color: 0xb9a46b,
      roughness: 0.28,
      metalness: 0.85,
    })
    const lowerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 16), capMaterial)
    lowerCap.position.y = -0.2
    const upperCap = lowerCap.clone()
    upperCap.position.y = 0.2
    const collarGeometry = new THREE.TorusGeometry(0.12, 0.018, 8, 16)
    const lowerCollar = new THREE.Mesh(collarGeometry, capMaterial)
    lowerCollar.rotation.x = Math.PI / 2
    lowerCollar.position.y = -0.15
    const upperCollar = lowerCollar.clone()
    upperCollar.position.y = 0.15
    group.add(glass, core, lowerCap, upperCap, lowerCollar, upperCollar)
  } else if (pickup.item === 'Medical Kit') {
    const kit = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.26, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xede6d5, roughness: 0.6 }),
    )
    kit.castShadow = true
    group.add(kit)
    const crossV = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.035, 0.16),
      new THREE.MeshBasicMaterial({ color: 0x9a2b2b }),
    )
    crossV.position.z = -0.125
    const crossH = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, 0.035, 0.16),
      new THREE.MeshBasicMaterial({ color: 0x9a2b2b }),
    )
    crossH.position.z = -0.125
    group.add(crossV, crossH)
  } else {
    const battery = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.34, 12),
      new THREE.MeshStandardMaterial({ color: 0x4a8e71, roughness: 0.42, metalness: 0.38 }),
    )
    battery.rotation.z = Math.PI / 2
    battery.castShadow = true
    group.add(battery)
    const terminal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.025, 10),
      new THREE.MeshStandardMaterial({ color: 0xb2aa74, roughness: 0.3, metalness: 0.8 }),
    )
    terminal.rotation.z = Math.PI / 2
    terminal.position.x = 0.18
    group.add(terminal)
  }

  scene.add(group)
  return group
})

const enemies = [
  new EnemyBase('Stalker', new THREE.Vector3(-2.8, 0, -35), obstacles),
  new EnemyBase('Hunter', new THREE.Vector3(2.8, 0, -38), obstacles),
  new EnemyBase('Mimic', new THREE.Vector3(2.8, 0, 8), obstacles),
]
playerMovement.setEnemyBlockers(enemies.map((enemy) => ({
  position: enemy.mesh.position,
  radius: enemy.type === 'Hunter' ? 0.58 : 0.42,
})))
enemies.forEach((enemy) => scene.add(enemy.mesh))

let drawerSearched = false

const interactionTargets: InteractionTarget[] = [
  {
    position: securityDoor.position,
    prompt: 'PRESS E - USE SECURITY DOOR',
    range: 2.5,
    interact: () => {
      if (
        securityDoor.isOpen &&
        Math.abs(camera.position.x - securityDoor.position.x) < 0.8 &&
        Math.abs(camera.position.z - securityDoor.position.z) < 1.5
      ) {
        return 'MOVE CLEAR OF THE DOORWAY BEFORE CLOSING IT'
      }
      const result = securityDoor.interact(inventory.has('Security Card'))
      const colliderIndex = obstacles.indexOf(securityDoorCollider)
      if (securityDoor.isOpen && colliderIndex !== -1) {
        obstacles.splice(colliderIndex, 1)
      } else if (!securityDoor.isOpen && colliderIndex === -1) {
        obstacles.push(securityDoorCollider)
      }
      if (securityDoor.isOpen) game.objective = 'Take the Generator Fuse from the Security Room'
      updateMissionTracker()
      return result
    },
  },
  {
    position: exitDoor.position,
    prompt: 'PRESS E - USE EXIT DOOR',
    range: 2.5,
    interact: () => {
      if (!puzzleManager.canExit(inventory)) {
        return 'EXIT LOCKED - RESTORE POWER AND USE THE SECURITY CARD'
      }
      exitDoor.interact(true)
      endGame(true)
      return 'EXIT PROTOCOL COMPLETE'
    },
  },
  {
    position: computerPosition,
    prompt: 'PRESS E - READ COMPUTER',
    range: 2,
    interact: () => {
      if (!inventory.has('Security Card')) return 'SECURITY LOG: AN ACCESS CARD IS REQUIRED'
      if (!securityDoor.isOpen) {
        game.objective = 'Open the Security Room door'
        return 'SECURITY LOG: SPARE GENERATOR FUSE STORED IN SECURITY ROOM'
      }
      if (!inventory.has('Generator Fuse')) {
        game.objective = 'Take the Generator Fuse from the Security Room'
        return 'SECURITY LOG: TAKE THE FUSE BEFORE COLLECTING THE STORAGE KEY'
      }
      game.objective = 'Find the Generator Key in Storage'
      return 'SECURITY LOG: GENERATOR KEY LOCATED IN STORAGE'
    },
  },
  {
    position: drawerPosition,
    prompt: 'PRESS E - SEARCH DRAWER',
    range: 1.8,
    interact: () => {
      if (drawerSearched) return 'DRAWER EMPTY'
      drawerSearched = true
      inventory.add('Battery')
      tracker.recordResourceUse()
      updateInventory()
      return 'BATTERY RECOVERED FROM DRAWER'
    },
  },
]

const clock = new THREE.Clock()

function updateInventory() {
  const items = inventory.toArray()
  inventoryItems.textContent = inventoryVisible || items.length
    ? items.map(({ item, count }) => `${item}${count > 1 ? ` x${count}` : ''}`).join('\n')
    : 'EMPTY'
  updateMissionTracker()
}

function updateMissionTracker() {
  const steps = missionTracker.querySelectorAll<HTMLElement>('[data-step]')
  let activeStep = 'card'
  if (inventory.has('Security Card') && !securityDoor.isOpen) activeStep = 'door'
  if (securityDoor.isOpen && !inventory.has('Generator Fuse')) activeStep = 'fuse'
  if (inventory.has('Generator Fuse') && !inventory.has('Generator Key')) activeStep = 'key'
  if (inventory.has('Generator Key') && !puzzleManager.generatorOn) activeStep = 'power'
  if (puzzleManager.generatorOn) activeStep = 'exit'

  steps.forEach((step) => {
    const active = step.dataset.step === activeStep
    const completed =
      (step.dataset.step === 'card' && inventory.has('Security Card')) ||
      (step.dataset.step === 'door' && securityDoor.isOpen) ||
      (step.dataset.step === 'fuse' && (inventory.has('Generator Fuse') || puzzleManager.generatorOn)) ||
      (step.dataset.step === 'key' && (inventory.has('Generator Key') || puzzleManager.generatorOn)) ||
      (step.dataset.step === 'power' && puzzleManager.generatorOn) ||
      (step.dataset.step === 'exit' && puzzleManager.canExit(inventory))
    step.classList.toggle('active', active)
    step.classList.toggle('complete', completed)
  })
}

function endGame(victory: boolean) {
  if (game.phase === 'gameover' || game.phase === 'victory') return
  game.phase = victory ? 'victory' : 'gameover'
  endEyebrow.textContent = victory ? 'FACILITY 07 - SECURED' : 'FACILITY 07 - SIGNAL LOST'
  endTitle.textContent = victory ? 'ESCAPED' : 'GAME OVER'
  endDescription.textContent = victory
    ? `Survival time: ${Math.floor(game.elapsedSeconds)} seconds`
    : 'The facility has consumed another test subject.'
  endScreen.classList.add('visible')
  controls.unlock()
  if (sessionId) void aiService.endSession(sessionId)
}

function interact() {
  if (hiding) {
    hiding = false
    camera.position.set(hidingSpot.x + 1.2, 1.7, hidingSpot.z)
    interactionMessage.textContent = 'YOU LEFT THE HIDING PLACE'
    return
  }

  const nearbyInteraction = playerInteraction.findNearest(
    camera.position,
    interactionTargets,
  )
  if (nearbyInteraction) {
    interactionMessage.textContent = nearbyInteraction.interact()
    return
  }

  pickups.forEach((pickup, index) => {
    if (isPickupAvailable(pickup) && !pickup.collected && camera.position.distanceTo(pickup.position) < 1.7) {
      pickup.collected = true
      pickupMeshes[index].visible = false
      inventory.add(pickup.item)
      tracker.recordResourceUse()
      if (pickup.item === 'Security Card') game.objective = 'Open the Security Room door'
      if (pickup.item === 'Generator Fuse') game.objective = 'Find the Generator Key in Storage'
      if (pickup.item === 'Generator Key') game.objective = 'Restore power in the Generator Room'
      updateInventory()
      interactionMessage.textContent = `${pickup.item} ACQUIRED`
    }
  })

  if (camera.position.distanceTo(hidingSpot) < 1.8) {
    hiding = true
    camera.position.set(hidingSpot.x, 1.05, hidingSpot.z)
    interactionMessage.textContent = 'HIDING - PRESS E TO LEAVE'
  }

  if (camera.position.distanceTo(generatorPosition) < 2.2) {
    if (!puzzleManager.restoreGenerator(inventory)) {
      interactionMessage.textContent = puzzleManager.generatorOn
        ? 'GENERATOR IS ONLINE'
        : !inventory.has('Generator Key') && !inventory.has('Generator Fuse')
          ? 'THE GENERATOR NEEDS A KEY AND FUSE'
          : !inventory.has('Generator Key')
            ? 'THE GENERATOR NEEDS A KEY'
            : 'THE GENERATOR NEEDS A FUSE'
    } else {
      game.generatorOn = puzzleManager.generatorOn
      game.objective = 'Unlock and reach the Exit'
      redLight.intensity = 0.8
      redLight.color.setHex(0x54d895)
      generatorStatusMaterial.color.setHex(0x54d895)
      updateInventory()
      interactionMessage.textContent = 'POWER RESTORED'
    }
  }

}

window.addEventListener('keydown', (event) => {
  playerMovement.setKey(event.code, true)
  if (event.code === 'KeyF' && !event.repeat) {
    flashlightEnabled = !flashlightEnabled
    flashlight.visible = flashlightEnabled
    flashlightStatus.textContent = `FLASHLIGHT: ${flashlightEnabled ? 'ON' : 'OFF'} [F]`
  }
  if (event.code === 'KeyI' && !event.repeat) inventoryVisible = !inventoryVisible
  if (event.code === 'KeyH' && !event.repeat) {
    if (inventory.consume('Medical Kit')) {
      health.heal(35)
      tracker.recordResourceUse()
      updateInventory()
      interactionMessage.textContent = 'MEDICAL KIT USED'
    } else {
      interactionMessage.textContent = 'NO MEDICAL KIT'
    }
  }
  if (event.code === 'KeyB' && !event.repeat) {
    if (inventory.consume('Battery')) {
      batterySeconds = 60
      flashlightEnabled = true
      flashlight.visible = true
      flashlightStatus.textContent = 'FLASHLIGHT: ON [F]'
      updateInventory()
      interactionMessage.textContent = 'BATTERY INSTALLED'
    } else {
      interactionMessage.textContent = 'NO BATTERY'
    }
  }
  if (event.code === 'KeyE' && !event.repeat) interact()
  if (event.code === 'KeyP' && !event.repeat && game.phase === 'playing') {
    game.pause()
    pauseScreen.classList.add('visible')
    controls.unlock()
  }
})
window.addEventListener('keyup', (event) => playerMovement.setKey(event.code, false))

startButton.addEventListener('click', () => {
  if (game.phase !== 'menu') return
  footstepAudio.unlock()
  audioManager.unlock()
  game.start()
  startScreen.classList.add('hidden')
  void aiService.startSession().then((id) => { sessionId = id })
  controls.lock()
})
controls.addEventListener('lock', () => startScreen.classList.add('hidden'))
controls.addEventListener('unlock', () => {
  if (game.phase === 'menu') startScreen.classList.remove('hidden')
})
renderer.domElement.addEventListener('click', () => {
  if (game.phase === 'playing' && !controls.isLocked) controls.lock()
})
let draggingToLook = false
renderer.domElement.addEventListener('pointerdown', () => {
  if (game.phase === 'playing' && !controls.isLocked) draggingToLook = true
})
window.addEventListener('pointerup', () => { draggingToLook = false })
renderer.domElement.addEventListener('pointermove', (event) => {
  if (!draggingToLook || controls.isLocked || game.phase !== 'playing') return
  camera.rotation.y -= event.movementX * controls.pointerSpeed * 0.002
  camera.rotation.x = THREE.MathUtils.clamp(
    camera.rotation.x - event.movementY * controls.pointerSpeed * 0.002,
    -Math.PI / 2 + 0.01,
    Math.PI / 2 - 0.01,
  )
})

document.querySelector<HTMLButtonElement>('#resume-button')!.addEventListener('click', () => {
  pauseScreen.classList.remove('visible')
  game.resume()
  controls.lock()
})

sensitivityInput.addEventListener('input', () => {
  const sensitivity = Number(sensitivityInput.value)
  controls.pointerSpeed = sensitivity
  localStorage.setItem('echo-sensitivity', String(sensitivity))
})

fovInput.addEventListener('input', () => {
  const fov = Number(fovInput.value)
  camera.fov = fov
  camera.updateProjectionMatrix()
  localStorage.setItem('echo-fov', String(fov))
})
document.querySelector<HTMLButtonElement>('#restart-button')!.addEventListener('click', () => location.reload())

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
})

function animate() {
  requestAnimationFrame(animate)
  const delta = Math.min(clock.getDelta(), 0.05)
  elapsedTime += delta
  pickupMeshes.forEach((pickupMesh, index) => {
    if (!pickups[index].collected) {
      const beacon = pickupMesh.userData.beacon as THREE.Mesh | undefined
      const item = pickups[index].item
      const isQuestPickup =
        item === 'Security Card' || item === 'Generator Fuse' || item === 'Generator Key'
      const isActive = isQuestPickup && isPickupAvailable(pickups[index]) && !inventory.has(item)

      if (beacon) {
        const material = beacon.material as THREE.MeshBasicMaterial
        beacon.scale.setScalar(isActive ? 1 + Math.sin(elapsedTime * 3) * 0.18 : 0.72)
        material.opacity = isActive ? 0.88 : 0.14
      }
    }
  })
  pickupMeshes.forEach((pickupMesh, index) => {
    if (!pickups[index].collected) {
      pickupMesh.rotation.y += delta * 0.9
      pickupMesh.position.y = pickups[index].position.y + Math.sin(elapsedTime * 2.2 + index) * 0.08
    }
  })
  if (drawerFaceElement) {
    const targetZ = drawerSearched ? -0.62 : -0.39
    drawerFaceElement.position.z = THREE.MathUtils.damp(
      drawerFaceElement.position.z,
      targetZ,
      8,
      delta,
    )
  }
  game.update(delta)
  if (batterySeconds > 0) {
    batterySeconds = Math.max(0, batterySeconds - delta)
    if (batterySeconds === 0 && flashlightEnabled) {
      flashlightEnabled = false
      flashlight.visible = false
      flashlightStatus.textContent = 'FLASHLIGHT: OFF [F]'
    }
  }

  const oldPosition = camera.position.clone()
  let movementState = hiding
    ? { stamina: playerMovement.stamina, crouching: true, moving: false, sprinting: false }
    : playerMovement.update(delta, game.phase === 'playing')
  tracker.recordMovement(oldPosition.distanceTo(camera.position))
  tracker.update(delta, movementState.sprinting, movementState.moving, hiding)
  footstepAudio.update(
    delta,
    movementState.moving,
    movementState.sprinting,
    movementState.crouching,
    movementState.stamina,
  )

  staminaBar.style.width = `${movementState.stamina}%`
  staminaBar.style.background = movementState.stamina <= 0 ? '#a33b3b' : '#d9a85d'
  healthBar.style.width = `${health.health}%`
  objectiveElement.textContent = `OBJECTIVE: ${game.objective.toUpperCase()}`
  updateInventory()

  const sideRoom = sideRooms.find((room) =>
    camera.position.x * room.side > 4.7 &&
    camera.position.z >= room.minZ &&
    camera.position.z <= room.maxZ,
  )
  const currentRoom = [...rooms]
    .sort((a, b) => Math.abs(a.z - camera.position.z) - Math.abs(b.z - camera.position.z))[0]
  roomName.textContent = sideRoom?.name ?? currentRoom.name

  const enemyDistances = enemies.map((enemy) => ({
    enemy,
    distance: Math.hypot(
      enemy.mesh.position.x - camera.position.x,
      enemy.mesh.position.z - camera.position.z,
    ),
  }))
  const nearestEnemyInfo = enemyDistances.reduce((nearest, current) =>
    current.distance < nearest.distance ? current : nearest,
  )
  const nearestEnemyDistance = nearestEnemyInfo.distance
  if (nearestEnemyDistance < 3) {
    threatLevel.textContent = nearestEnemyInfo.enemy.state === 'attack' ? 'CRITICAL' : 'DANGER'
    threatLevel.classList.add('high')
  } else if (nearestEnemyDistance < 9) {
    threatLevel.textContent = 'ELEVATED'
    threatLevel.classList.remove('high')
  } else {
    threatLevel.textContent = 'CLEAR'
    threatLevel.classList.remove('high')
  }

  gameElement.classList.toggle('low-health', health.health <= 25)

  let prompt = ''
  const nearbyInteraction = playerInteraction.findNearest(
    camera.position,
    interactionTargets,
  )
  const nearbyPickup = pickups.find(
    (pickup) =>
      !pickup.collected &&
      isPickupAvailable(pickup) &&
      camera.position.distanceTo(pickup.position) < 1.7,
  )
  if (nearbyInteraction) prompt = nearbyInteraction.prompt
  else if (nearbyPickup) prompt = `PRESS E - TAKE ${nearbyPickup.item.toUpperCase()}`
  else if (camera.position.distanceTo(hidingSpot) < 1.8) {
    prompt = hiding ? 'PRESS E - LEAVE HIDING PLACE' : 'PRESS E - HIDE'
  } else if (camera.position.distanceTo(generatorPosition) < 2.2) {
    prompt = puzzleManager.generatorOn ? 'GENERATOR ONLINE' : 'PRESS E - RESTORE GENERATOR'
  } else if (camera.position.distanceTo(new THREE.Vector3(0, 0, -43)) < 2.2) {
    prompt = 'PRESS E - USE EXIT'
  }
  if (!controls.isLocked && game.phase === 'playing' && !prompt) {
    prompt = 'CLICK AND DRAG TO LOOK - WASD TO MOVE'
  }
  interactionPrompt.textContent = prompt

  if (game.phase === 'playing') {
    enemies.forEach((enemy) => {
      const attacked = enemy.update(
        delta,
        camera.position,
        movementState.moving,
        movementState.sprinting,
        movementState.crouching,
        hiding,
      )
      if (attacked) {
        const damage = enemy.type === 'Hunter' ? 18 : enemy.type === 'Stalker' ? 12 : 16
        health.damage(damage)
        tracker.recordDamage(damage)
        gameElement.style.filter = 'brightness(1.8) saturate(0.7)'
        setTimeout(() => { gameElement.style.filter = '' }, 90)
        if (health.isDead) endGame(false)
      }
    })

    behaviorTimer += delta
    if (behaviorTimer >= 12) {
      behaviorTimer = 0
      const snapshot = tracker.snapshot(game.elapsedSeconds)
      const localDecision = director.classify(snapshot)
      lastProfile = localDecision.profile
      profileName.textContent = lastProfile.toUpperCase()
      enemies.forEach((enemy) => {
        enemy.setSpeedMultiplier(localDecision.enemySpeedMultiplier)
      })
      void aiService.sendBehavior(sessionId, snapshot).then((response) => {
        if (response) {
          profileName.textContent = response.profile.toUpperCase()
          const decision = response.decision as Record<string, number> | undefined
          if (decision?.enemy_speed) {
            enemies.forEach((enemy) => {
              enemy.setSpeedMultiplier(decision.enemy_speed)
            })
          }
        }
      })
      if (localDecision.profile === 'Cautious') {
        audioManager.playDeceptiveSignal(4)
      }
    }
  }

  securityDoor.update(delta)
  exitDoor.update(delta)

  const facilityEvent = eventManager.update(delta)
  if (facilityEvent === 'FALSE_FOOTSTEPS') {
    audioManager.playDeceptiveSignal(6)
  } else if (facilityEvent === 'POWER_PULSE') {
    redLight.intensity = 5
  } else if (facilityEvent === 'LIGHT_FAILURE') {
    ambientLight.intensity = 0.05
  } else if (facilityEvent === 'SIGNAL_LOST') {
    statusElement.textContent = 'SIGNAL: LOST'
    statusElement.style.color = '#ff3434'
  }

  lightingManager.update(delta, elapsedTime, ambientLight, redLight, game.generatorOn)
  if (Math.random() > 0.997) {
    statusElement.textContent = 'SIGNAL: LOST'
    statusElement.style.color = '#ff3434'
  } else if (elapsedTime % 8 < delta) {
    statusElement.textContent = 'SIGNAL: UNSTABLE'
    statusElement.style.color = '#d9a85d'
  }

  renderer.render(scene, camera)
}

animate()

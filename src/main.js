import {
  AmbientLight,
  BackSide,
  Color,
  DirectionalLight,
  Fog,
  FogExp2,
  Mesh,
  PCFShadowMap,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Timer,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import Stats from 'three/examples/jsm/libs/stats.module.js'
import { World } from './world'
import { blocks } from './blocks'
import { Player } from './entitiesNew/player'
import { loadHDR } from './utils/loader'
import { AssetManager } from './managers/assetManager'
import { processEvents } from './core/events'

await RAPIER.init()
const gravity = { x: 0, y: -50, z: 0 }
const physicsWorld = new RAPIER.World(gravity)
physicsWorld.timestep = 1 / 60

// UI Setup
const stats = new Stats()
document.body.appendChild(stats.dom)

// Renderer setup
const renderer = new WebGLRenderer()
// const renderer = new WebGPURenderer()
renderer.setPixelRatio(window.devicePixelRatio)
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setClearColor(0x80a0e0)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFShadowMap
renderer.setAnimationLoop(update)
document.body.appendChild(renderer.domElement)

// Scene setup
const scene = new Scene()

let hdrDay
let hdrSunset
let hdrNight

function loadSkies() {
  hdrDay = loadHDR('/Poke/hdr/sky_day.hdr')
  hdrSunset = loadHDR('/Poke/hdr/sky_sunset.hdr')
  hdrNight = loadHDR('/Poke/hdr/sky_night.hdr')
}
loadSkies()

const skyMaterial = new ShaderMaterial({
  side: BackSide,

  uniforms: {
    dayMap: { value: hdrDay },
    sunsetMap: { value: hdrSunset },
    nightMap: { value: hdrNight },

    blendDaySunset: { value: 0 },
    blendSunsetNight: { value: 0 },
  },

  vertexShader: `
    varying vec2 vUv;

    void main() {
      vUv = uv;

      gl_Position =
        projectionMatrix *
        modelViewMatrix *
        vec4(position,1.0);
    }
  `,

  fragmentShader: `
    uniform sampler2D dayMap;
    uniform sampler2D sunsetMap;
    uniform sampler2D nightMap;

    uniform float blendDaySunset;
    uniform float blendSunsetNight;

    varying vec2 vUv;

    void main() {

      vec4 day =
        texture2D(dayMap,vUv);

      vec4 sunset =
        texture2D(sunsetMap,vUv);

      vec4 night =
        texture2D(nightMap,vUv);

      vec4 color =
        mix(
          day,
          sunset,
          blendDaySunset
        );

      color =
        mix(
          color,
          night,
          blendSunsetNight
        );

      gl_FragColor = color;
    }
  `,
})

const skySphere = new Mesh(new SphereGeometry(500, 64, 64), skyMaterial)
scene.add(skySphere)

let ambient
let sun

const DAY_DURATION = 3600 // 1 hora
// const DAY_DURATION = 60 // 1 minuto
let worldTime = 0

const assetManager = new AssetManager()

const timer = new Timer()
const world = new World(0, RAPIER, physicsWorld, scene, assetManager)

world.generate()
scene.add(world)

// const player = new Player({
//   scene,
//   world,
//   position: new Vector3(5, 32, 5),
//   rapier: RAPIER,
//   physicsWorld,
// })

const player = new Player({
  scene,
  world,
  position: new Vector3(5, 32, 5),
  rapier: RAPIER,
  physicsWorld,
  assetManager, // Passa o assetManager único do seu jogo
  jsonConfigPath: '/Poke/models/humans/Male/config.json',
})

scene.add(player)
scene.add(player.cameraController.camera)

function setupLights() {
  sun = new DirectionalLight('#ffffff', 2)
  sun.castShadow = true

  sun.shadow.camera.left = -40
  sun.shadow.camera.right = 40
  sun.shadow.camera.top = 40
  sun.shadow.camera.bottom = -40
  sun.shadow.camera.near = 0.1
  sun.shadow.camera.far = 200
  sun.shadow.bias = -0.0001
  sun.shadow.mapSize = new Vector2(2048, 2048)

  scene.add(sun)
  scene.add(sun.target)

  ambient = new AmbientLight('#ffffff', 0.4)
  scene.add(ambient)
}

function lerp(a, b, t) {
  return a + (b - a) * t
}

function lerpColor(a, b, t) {
  return a.clone().lerp(b, t)
}

function updateDayCycle(delta) {
  worldTime += delta

  const cycle = (worldTime % DAY_DURATION) / DAY_DURATION
  skySphere.rotation.y = cycle * Math.PI * 2

  let fogColor
  let sunColor

  if (cycle < 0.3) {
    // ======================
    // DIA
    // ======================

    skyMaterial.uniforms.blendDaySunset.value = 0
    skyMaterial.uniforms.blendSunsetNight.value = 0

    fogColor = new Color('#66bdd0')
    sunColor = new Color('#fff4d6')

    ambient.intensity = 0.4
    sun.intensity = 2
  } else if (cycle < 0.5) {
    // ======================
    // DIA -> PÔR DO SOL
    // ======================

    const t = (cycle - 0.3) / 0.2

    skyMaterial.uniforms.blendDaySunset.value = t
    skyMaterial.uniforms.blendSunsetNight.value = 0

    fogColor = lerpColor(new Color('#66bdd0'), new Color('#b67b61'), t)
    sunColor = lerpColor(new Color('#fff4d6'), new Color('#ff9b61'), t)

    ambient.intensity = lerp(0.4, 0.2, t)
    sun.intensity = lerp(2, 1, t)
  } else if (cycle < 0.7) {
    // ======================
    // PÔR DO SOL -> NOITE
    // ======================

    const t = (cycle - 0.5) / 0.2

    skyMaterial.uniforms.blendDaySunset.value = 1
    skyMaterial.uniforms.blendSunsetNight.value = t

    fogColor = lerpColor(new Color('#b67b61'), new Color('#16233a'), t)
    sunColor = lerpColor(new Color('#ff9b61'), new Color('#a8c6ff'), t)

    ambient.intensity = lerp(0.4, 0.2, t)
    sun.intensity = lerp(2, 1, t)
  } else if (cycle < 0.9) {
    // ======================
    // NOITE -> AMANHECER
    // ======================

    const t = (cycle - 0.7) / 0.2

    skyMaterial.uniforms.blendDaySunset.value = 1
    skyMaterial.uniforms.blendSunsetNight.value = 1 - t

    fogColor = lerpColor(new Color('#16233a'), new Color('#b67b61'), t)
    sunColor = lerpColor(new Color('#a8c6ff'), new Color('#ff9b61'), t)

    ambient.intensity = lerp(0.4, 0.2, t)
    sun.intensity = lerp(2, 1, t)
  } else {
    // ======================
    // AMANHECER -> DIA
    // ======================

    const t = (cycle - 0.9) / 0.1

    skyMaterial.uniforms.blendDaySunset.value = 1 - t
    skyMaterial.uniforms.blendSunsetNight.value = 0

    fogColor = lerpColor(new Color('#b67b61'), new Color('#66bdd0'), t)
    sunColor = lerpColor(new Color('#ff9b61'), new Color('#fff4d6'), t)

    ambient.intensity = lerp(0.4, 0.2, t)
    sun.intensity = lerp(2, 1, t)
  }

  const angle = cycle * Math.PI * 2
  const radius = 80

  sun.position.set(
    player.position.x + Math.cos(angle) * radius,
    player.position.y + Math.sin(angle) * radius,
    player.position.z + 20,
  )
  sun.target.position.copy(player.position)
  sun.color.copy(sunColor)

  if (!world.isUnderwater) {
    const viewDistance = (world.chunkSize.width - 1) * world.drawDistance
    scene.fog = new Fog(fogColor, viewDistance, viewDistance * 1.4)
  } else {
    scene.fog = new FogExp2(0x2d6cdf, 0.05)
  }
}

// Event processing function
function handleEvent(event) {
  // For now, just log the event. In a full implementation, systems would react to events.
  console.log('Event received:', event)
}

// Render loop
const FPS = 40
const frameTime = 1000 / FPS
let lastTime = 0

function update(time) {
  if (time - lastTime < frameTime) return
  lastTime = time

  const fog = null
  timer.update(time)
  const delta = timer.getDelta()

  // Fixed tick systems (physics, logic)
  physicsWorld.step()
  player.update(delta)
  world.update(player, delta)
  updateDayCycle(delta)

  // Process events emitted during the fixed tick
  processEvents(handleEvent)

  // Update entities (NPCs, etc.)
  for (let i = world.entities.length - 1; i >= 0; i--) {
    const npc = world.entities[i]
    if (npc.body) npc.update(delta)
  }

  // Variable tick systems (visual effects, animations)
  for (let i = world.effects.length - 1; i >= 0; i--) {
    const effect = world.effects[i]
    effect.userData.life -= delta

    /*
     * MOVE
     */
    effect.position.add(
      effect.userData.velocity.clone().multiplyScalar(delta),
    )

    /*
     * GRAVITY
     */
    effect.userData.velocity.y -= effect.gravity * delta

    /*
     * SHRINK
     */
    effect.scale.multiplyScalar(effect.shrink)

    /*
     * REMOVE
     */
    if (effect.userData.life <= 0) {
      scene.remove(effect)
      world.effects.splice(i, 1)
    }
  }

  // Update grass animation shaders
  const shader = blocks.bush.material.userData.shader
  if (shader) {
    // shader.uniforms.uTime.value = performance.now() * 0.001
    shader.uniforms.uTime.value = performance.now() * 0.002
  }

  renderer.setViewport(0, 0, window.innerWidth, window.innerHeight)
  renderer.render(scene, player.cameraController.camera)

  stats.update()
  // console.log(renderer.info)
}

window.addEventListener('resize', () => {
  player.cameraController.camera.aspect = window.innerWidth / window.innerHeight
  player.cameraController.camera.updateProjectionMatrix()

  renderer.setSize(window.innerWidth, window.innerHeight)
})

setupLights()

player.onLoad = () => {
  // setupUI(scene, world, player)
}
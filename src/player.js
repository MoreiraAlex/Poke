import {
  AnimationMixer,
  BufferGeometry,
  CapsuleGeometry,
  DodecahedronGeometry,
  Line,
  LineBasicMaterial,
  LoopOnce,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  Raycaster,
  Vector2,
  Vector3,
} from 'three'

import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js'
import { MobileControls } from './mobileControls'
import { loadFBX, loadTexture } from './utils/loader'
import { RockProjectile } from './rockProjectile'

export class Player {
  constructor(scene, rapier, physicsWorld) {
    this.scene = scene
    this.rapier = rapier
    this.physicsWorld = physicsWorld

    this.cameraDistance = 6
    this.cameraDistanceTarget = 6

    this.raycaster = new Raycaster()
    this.rayLine = new Line(
      new BufferGeometry(),
      new LineBasicMaterial({
        color: 0xff0000,
        depthTest: false,
      }),
    )

    this.rayLine.renderOrder = 999
    this.scene.add(this.rayLine)

    this.crosshair = document.getElementById('crosshair')
    this.crosshairCenter = this.crosshair.querySelector('div > div:last-child')

    this.currentTarget = null

    this.projectiles = []

    this.hudSlots = {
      active: {
        image: document.getElementById('active-slot-image'),
        level: document.getElementById('active-slot-level'),

        hp: {
          bar: document.getElementById('active-slot-hp-bar'),
          text: document.getElementById('active-slot-hp-text'),
        },

        stamina: {
          bar: document.getElementById('active-slot-stamina-bar'),
          text: document.getElementById('active-slot-stamina-text'),
        },
        xpRing: document.getElementById('active-slot-xp-ring'),
      },

      party: [
        {
          root: document.getElementById('party-slot-0'),
          image: document.getElementById('party-slot-0-image'),
          level: document.getElementById('party-slot-0-level'),
          hp: document.getElementById('party-slot-0-hp'),
          stamina: document.getElementById('party-slot-0-stamina'),
          xp: document.getElementById('party-slot-0-xp'),
        },

        {
          root: document.getElementById('party-slot-1'),
          image: document.getElementById('party-slot-1-image'),
          level: document.getElementById('party-slot-1-level'),
          hp: document.getElementById('party-slot-1-hp'),
          stamina: document.getElementById('party-slot-1-stamina'),
          xp: document.getElementById('party-slot-1-xp'),
        },

        {
          root: document.getElementById('party-slot-2'),
          image: document.getElementById('party-slot-2-image'),
          level: document.getElementById('party-slot-2-level'),
          hp: document.getElementById('party-slot-2-hp'),
          stamina: document.getElementById('party-slot-2-stamina'),
          xp: document.getElementById('party-slot-2-xp'),
        },
      ],
    }

    this.staminaRegen = {
      delay: 2, // segundos até começar regenerar
      timer: 0,
    }

    this.hpRegen = {
      delay: 5, // segundos até começar regenerar
      timer: 0,
    }

    this.trainer = {
      name: 'Ash',
      level: 1,
      hp: {
        curent: 100,
        max: 100,
      },
      stamina: {
        curent: 100,
        max: 100,
      },
      xp: {
        curent: 100,
        max: 1000,
      },
      image: 'https://play.pokemonshowdown.com/sprites/trainers/ash.png',
    }

    this.party = [
      {
        name: 'bulbasaur',
        level: 5,
        hp: 16,
        maxHp: 50,
        stamina: 40,
        maxStamina: 40,
        xp: 0,
        maxXp: 100,
        image:
          'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/1.png',
      },
      {
        name: 'kakuna',
        level: 8,
        hp: 16,
        maxHp: 20,
        stamina: 40,
        maxStamina: 40,
        xp: 36,
        maxXp: 100,
        image:
          'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/14.png',
      },
    ]

    this.isMobile = 'ontouchstart' in window
    this.dashVelocity = new Vector3()

    // mobile controls
    this.mobile = this.isMobile ? new MobileControls() : null

    this.mobileStates = {
      jumpPressed: false,
      rollPressed: false,
    }
    // câmera
    this.camera = new PerspectiveCamera(
      70,
      window.innerWidth / window.innerHeight,
      0.1,
      200,
    )

    this.externalVelocity = new Vector3()

    this.controls = new PointerLockControls(this.camera, document.body)

    scene.add(this.camera)

    // input desktop
    this.input = new Vector3()

    this.walkSpeed = 2
    // this.runSpeed = 50
    this.runSpeed = 6
    this.currentSpeed = this.walkSpeed

    // dimensões
    this.radius = 0.3
    this.height = 1.3

    // ===== CAMERA SYSTEM =====

    this.mouse = {
      x: 0,
      y: 0,
    }

    this.touchLook = {
      active: false,
      lastX: 0,
      lastY: 0,
    }

    this.isDashing = false
    this.isCasting = false
    this.isPointing = false

    // ===== RIGID BODY =====

    const bodyDesc = this.rapier.RigidBodyDesc.dynamic().setTranslation(
      0,
      32,
      0,
    )

    this.body = this.physicsWorld.createRigidBody(bodyDesc)

    // ===== COLLIDER =====

    const colliderDesc = this.rapier.ColliderDesc.capsule(
      this.height / 2 - this.radius,
      this.radius,
    )

    colliderDesc.setFriction(0)
    colliderDesc.setRestitution(0)

    this.collider = this.physicsWorld.createCollider(colliderDesc, this.body)
    this.body.lockRotations(true)

    // ===== DEBUG MESH =====

    this.mesh = new Mesh(
      new CapsuleGeometry(this.radius, this.height - this.radius * 2, 4, 8),
      new MeshBasicMaterial({
        color: 0xff0000,
        wireframe: true,
      }),
    )

    // scene.add(this.mesh)

    this.model = null
    this.actions = {}
    this.activeAction = null
    this.mixer = null
    this.animationFadeDuration = 0.15

    // eventos teclado
    document.addEventListener('keydown', this.onKeyDown.bind(this))
    document.addEventListener('keyup', this.onKeyUp.bind(this))

    // eventos mouse
    document.addEventListener('mousedown', this.onMouseDown.bind(this))
    document.addEventListener('mouseup', this.onMouseUp.bind(this))
    document.addEventListener('wheel', this.onMouseWheel.bind(this))

    // mouse
    this.setupMouseLook()

    // mobile
    this.setupMobileLook()

    this.loadModel(scene)

    this.setActiveSlot(this.trainer)
    this.party.forEach((pokemon, index) => {
      this.setPartySlot(index, pokemon)
    })
  }

  setBarWidth(element, current, max) {
    const percent = (current / max) * 100
    element.style.width = `${percent}%`
  }

  setActiveSlot(entity) {
    this.hudSlots.active.image.src = entity.image
    this.hudSlots.active.level.textContent = `Lv.${entity.level}`

    this.setBarWidth(
      this.hudSlots.active.hp.bar,
      entity.hp.curent,
      entity.hp.max,
    )

    this.hudSlots.active.hp.text.textContent = `${entity.hp.curent} / ${entity.hp.max}`

    this.setBarWidth(
      this.hudSlots.active.stamina.bar,
      entity.stamina.curent,
      entity.stamina.max,
    )

    this.hudSlots.active.stamina.text.textContent = `${entity.stamina.curent} / ${entity.stamina.max}`

    const progress = entity.xp.curent / entity.xp.max

    const circumference = 289

    this.hudSlots.active.xpRing.style.strokeDashoffset =
      circumference - circumference * progress
  }

  setPartySlot(index, pokemon) {
    const slot = this.hudSlots.party[index]
    slot.root.innerHTML = `
      <div id="party-slot-${index}-xp" class="absolute bottom-0 left-0 w-[${(pokemon.xp / pokemon.maxXp) * 100}%] h-[3px] bg-blue-400"></div>
      <div id="party-slot-${index}-stamina" class="absolute bottom-[3px] left-0 w-[${(pokemon.stamina / pokemon.maxStamina) * 100}%] h-[3px] bg-cyan-400"></div>
      <div id="party-slot-${index}-hp" class="absolute bottom-[6px] left-0 w-[${(pokemon.hp / pokemon.maxHp) * 100}%] h-[4px] bg-green-400"></div>

      <img id="party-slot-${index}-image" src="${pokemon.image}" class="w-full h-full object-contain p-1"/>
      <div id="party-slot-${index}-level" class="absolute top-1 right-1 text-[9px] font-bold text-white bg-black/60 px-1 rounded">${pokemon.level}</div>
    `
  }

  async loadModel(scene) {
    const idle = await loadFBX('/Poke/models/Male/animations/Idle.fbx')
    const alphaMap = await loadTexture(
      '/Poke/models/Male/textures/chara_d_alpha.png',
    )
    const textures = {
      tr0001_00_faceSkin1: await loadTexture(
        '/Poke/models/Male/textures/tr0001_00_skin_col_99.png',
      ),
      tr0001_00_hairSkin1: await loadTexture(
        '/Poke/models/Male/textures/tr0001_00_hair_col_00_01.png',
      ),
      tr0001_00_capSkin1: await loadTexture(
        '/Poke/models/Male/textures/tr0001_00_cap_col_01.png',
      ),
      tr0001_00_skinSkin1: await loadTexture(
        '/Poke/models/Male/textures/tr0001_00_skin_col_99.png',
      ),
      tr0001_00_topsSkin1: await loadTexture(
        '/Poke/models/Male/textures/tr0001_00_tops_col_01.png',
      ),
      // tr0001_00_pupilSkin: await loadTexture(
      //   '/Poke/models/Male/textures/tr0001_00_eye_col_00_01.png',
      // ),
      tr0001_00_bottomsSkin1: await loadTexture(
        '/Poke/models/Male/textures/tr0001_00_bottoms_col_01.png',
      ),
      tr0001_00_shoesSkin1: await loadTexture(
        '/Poke/models/Male/textures/tr0001_00_shoes_col_01.png',
      ),
      tr0001_00_bagSkin1: await loadTexture(
        '/Poke/models/Male/textures/tr0001_00_bag_col_01.png',
      ),
    }

    this.model = idle
    this.model.scale.setScalar(0.01)

    this.model.traverse((obj) => {
      obj.userData.entity = this
      if (!obj.isMesh) return

      obj.castShadow = true
      obj.receiveShadow = true
      const texture = textures[obj.name]

      if (!texture) return

      if (obj.name === 'tr0001_00_pupilSkin') {
        texture.flipY = false
        texture.repeat.set(1, 1 / 3)
        texture.offset.set(0, 2 / 3)
      }

      obj.material = new MeshStandardMaterial({
        map: texture,
        alphaMap,
        // transparent: true,

        roughness: 1,
        metalness: 0,
      })
    })

    scene.add(this.model)

    /*
     * MIXER
     */
    this.mixer = new AnimationMixer(this.model)

    /*
     * ANIMATIONS
     */
    this.actions.idle = this.mixer.clipAction(idle.animations[0])

    const walk = await loadFBX('/Poke/models/Male/animations/Walking.fbx')
    this.actions.walk = this.mixer.clipAction(walk.animations[0])

    const run = await loadFBX('/Poke/models/Male/animations/Run.fbx')
    this.actions.run = this.mixer.clipAction(run.animations[0])

    const falling = await loadFBX('/Poke/models/Male/animations/Falling.fbx')
    this.actions.falling = this.mixer.clipAction(falling.animations[0])

    const roll = await loadFBX('/Poke/models/Male/animations/Roll.fbx')
    this.actions.roll = this.mixer.clipAction(roll.animations[0])
    this.actions.roll.setLoop(LoopOnce, 1)
    this.actions.roll.clampWhenFinished = true

    const cast = await loadFBX('/Poke/models/Male/animations/Throw.fbx')
    this.actions.cast = this.mixer.clipAction(cast.animations[0])
    this.actions.cast.setLoop(LoopOnce, 1)
    this.actions.cast.clampWhenFinished = true
    this.actions.cast.timeScale = 1.3

    const point = await loadFBX('/Poke/models/Male/animations/Pointing.fbx')
    this.actions.point = this.mixer.clipAction(point.animations[0])
    this.actions.point.setLoop(LoopOnce, 1)
    this.actions.point.clampWhenFinished = true
    this.actions.point.timeScale = 2

    /*
     * DEFAULT
     */
    this.playAnimation('idle')
  }

  isAnimationFinished(action) {
    if (!action) return true

    return action.time >= action.getClip().duration
  }

  playAnimation(name) {
    const action = this.actions[name]
    if (!action || this.activeAction === action) return

    if (
      this.activeAction &&
      this.activeAction.repetitions === 1 &&
      !this.isAnimationFinished(this.activeAction)
    ) {
      return
    }

    if (this.activeAction) {
      this.activeAction.fadeOut(this.animationFadeDuration)
    }

    action.reset().fadeIn(this.animationFadeDuration).play()
    this.activeAction = action
  }

  setupMouseLook() {
    if (this.isMobile) return

    document.body.addEventListener('click', () => {
      this.controls.lock()
    })

    document.addEventListener('mousemove', (e) => {
      if (!this.controls.isLocked) return

      this.mouse.x -= e.movementX * 0.002
      this.mouse.y -= e.movementY * 0.002

      // this.mouse.y = Math.max(-0.5, Math.min(0.5, this.mouse.y))
      this.mouse.y = Math.max(-0.15, Math.min(0.15, this.mouse.y))
    })
  }

  setupMobileLook() {
    if (!this.isMobile) return

    this.touchLook = {
      active: false,
      id: null,
      lastX: 0,
      lastY: 0,
    }

    document.addEventListener(
      'touchstart',
      (e) => {
        for (const touch of e.changedTouches) {
          // apenas lado direito da tela
          if (touch.clientX < window.innerWidth * 0.4) continue

          // já existe câmera ativa
          if (this.touchLook.active) continue

          this.touchLook.active = true
          this.touchLook.id = touch.identifier

          this.touchLook.lastX = touch.clientX
          this.touchLook.lastY = touch.clientY
        }
      },
      { passive: false },
    )

    document.addEventListener(
      'touchmove',
      (e) => {
        if (!this.touchLook.active) return

        let activeTouch = null

        for (const touch of e.changedTouches) {
          if (touch.identifier === this.touchLook.id) {
            activeTouch = touch
            break
          }
        }

        if (!activeTouch) return

        const deltaX = activeTouch.clientX - this.touchLook.lastX

        const deltaY = activeTouch.clientY - this.touchLook.lastY

        this.touchLook.lastX = activeTouch.clientX
        this.touchLook.lastY = activeTouch.clientY

        this.mouse.x -= deltaX * 0.005
        this.mouse.y -= deltaY * 0.005

        this.mouse.y = Math.max(-0.5, Math.min(0.5, this.mouse.y))
      },
      { passive: false },
    )

    document.addEventListener('touchend', (e) => {
      for (const touch of e.changedTouches) {
        if (touch.identifier === this.touchLook.id) {
          this.touchLook.active = false
          this.touchLook.id = null
        }
      }
    })
  }

  get position() {
    if (this.model) return this.model.position

    return this.mesh.position
  }

  update(delta) {
    if (this.mixer) {
      this.mixer.update(delta)
    }

    this.updateStatus()

    if (!this.isMobile && !this.controls.isLocked) return

    // ===== DIREÇÃO DA CÂMERA =====
    const yaw = this.mouse.x
    const pitch = this.mouse.y

    // ===== INPUT =====
    let moveX = this.input.x
    let moveZ = this.input.z

    // mobile joystick
    if (this.mobile) {
      moveX += -this.mobile.input.moveX
      moveZ += -this.mobile.input.moveY

      // ROLL
      if (this.mobile.input.roll && !this.mobileStates.rollPressed) {
        this.mobileStates.rollPressed = true
        this.dash()
      }

      if (!this.mobile.input.roll) {
        this.mobileStates.rollPressed = false
      }
    }

    // ===== MOVIMENTO RELATIVO À CÂMERA =====
    const inputVector = new Vector3(moveX, 0, moveZ)

    // intensidade original
    let strength = inputVector.length()
    // limita diagonal
    strength = Math.min(strength, 1)

    // normaliza apenas direção
    if (inputVector.length() > 0) {
      inputVector.normalize()
    }

    // ===== DIREÇÃO RELATIVA À CÂMERA =====

    const direction = new Vector3(
      Math.sin(yaw) * inputVector.z + Math.cos(yaw) * inputVector.x,
      0,
      Math.cos(yaw) * inputVector.z - Math.sin(yaw) * inputVector.x,
    )

    // ===== VELOCIDADE ANALÓGICA =====
    const move = new Vector3()

    this.currentSpeed = this.mobile
      ? this.runSpeed * strength
      : this.currentSpeed

    if (this.isDashing) {
      move.copy(this.dashVelocity).multiplyScalar(8)
    } else {
      move.copy(direction).multiplyScalar(this.currentSpeed)
    }

    const vel = this.body.linvel()

    if (!this.isCasting && !this.isPointing) {
      this.body.setLinvel(
        {
          x: move.x,
          y: vel.y,
          z: move.z,
        },
        true,
      )
    }

    if (this.model) {
      // CAST / POINT = direção da câmera
      if (this.isCasting || this.isPointing) {
        this.model.rotation.y = yaw
      }

      // MOVIMENTO NORMAL
      else if (!this.isDashing && direction.lengthSq() > 0.0001) {
        const targetRotation = Math.atan2(direction.x, direction.z)

        this.model.rotation.y = targetRotation
      }
    }

    // ===== SYNC =====
    const pos = this.body.translation()
    this.mesh.position.set(pos.x, pos.y, pos.z)
    if (this.model) {
      this.model.position.set(pos.x, pos.y - this.height / 2, pos.z)
    }

    // // ===== CAMERA SYSTEM =====
    // const distance = 2.2
    // const height = 1.55
    // const shoulderOffset = 0

    // const target = new Vector3(
    //   this.position.x,
    //   this.position.y + height,
    //   this.position.z,
    // )

    // const dir = new Vector3(
    //   Math.sin(yaw) * Math.cos(pitch),
    //   Math.sin(pitch),
    //   Math.cos(yaw) * Math.cos(pitch),
    // )

    // // posição atrás do player
    // const cameraPos = target.clone().sub(dir.clone().multiplyScalar(distance))

    // // offset ombro
    // const up = new Vector3(0, 1, 0)
    // const right = new Vector3().crossVectors(dir, up).normalize()
    // cameraPos.add(right.multiplyScalar(shoulderOffset))

    // // suavização
    // this.camera.position.lerp(cameraPos, 0.5)

    // // look target
    // const lookTarget = target.clone().add(dir.clone().multiplyScalar(10))
    // this.camera.lookAt(lookTarget)

    /*
     * CAMERA STYLE
     * MMORPG / FOREVER
     */

    /*
     * CAMERA STYLE
     * MMORPG / FOREVER
     */

    /*
     * smooth zoom
     */
    this.cameraDistance +=
      (this.cameraDistanceTarget - this.cameraDistance) * 0.08

    const zoomAlpha = (this.cameraDistance - 2) / (12 - 2)

    const distance = this.cameraDistance

    const height = 0.6 + zoomAlpha * 2.5
    const cameraTilt = 0 - zoomAlpha * 0.55

    this.camera.fov = 55 + zoomAlpha * 20
    this.camera.updateProjectionMatrix()

    /*
     * player focus
     */
    const target = new Vector3(
      this.position.x,
      this.position.y + height,
      this.position.z,
    )

    /*
     * apenas rotação horizontal
     */
    const cameraRotation = yaw

    const dir = new Vector3(
      Math.sin(cameraRotation),
      cameraTilt,
      Math.cos(cameraRotation),
    ).normalize()

    /*
     * posição da câmera
     */
    const cameraPos = target.clone().sub(dir.clone().multiplyScalar(distance))

    /*
     * suavização
     */
    this.camera.position.lerp(cameraPos, 0.12)

    /*
     * olha pro player
     */
    const lookTarget = target.clone()
    lookTarget.y += zoomAlpha * 1.5

    this.camera.lookAt(lookTarget)

    // ===== DEBUG =====
    document.getElementById('player-position').innerHTML = this.toString()

    const horizontalSpeed = Math.sqrt(vel.x * vel.x + vel.z * vel.z)
    // console.log(`SPEED: ${horizontalSpeed.toFixed(2)}`)

    const grounded = this.isOnGround()
    const hasMovementInput = Math.abs(moveX) > 0.01 || Math.abs(moveZ) > 0.01

    if (this.isDashing || this.isCasting || this.isPointing) {
      // roll controla sozinho
    } else if (!grounded) {
      this.playAnimation('falling')
    } else if (!hasMovementInput) {
      this.playAnimation('idle')
    } else if (this.currentSpeed > this.walkSpeed * 1.5) {
      this.playAnimation('run')
    } else {
      this.playAnimation('walk')
    }

    this.updateHp(delta)
    this.updateStamina(delta)

    // ===== CROSSHAIR RAYCAST =====

    // this.raycaster.setFromCamera(new Vector2(0, 0), this.camera)
    // this.raycaster.near = 0
    // this.raycaster.far = 30

    // const origin = this.raycaster.ray.origin
    // const directionRay = this.raycaster.ray.direction

    const origin = this.position.clone()
    origin.y += 1.3

    const directionRay = new Vector3(
      Math.sin(this.mouse.x),
      0,
      Math.cos(this.mouse.x),
    ).normalize()

    this.raycaster.set(origin, directionRay)

    this.raycaster.near = 0
    this.raycaster.far = 15

    const end = origin
      .clone()
      .add(directionRay.clone().multiplyScalar(this.raycaster.far))

    this.rayLine.geometry.setFromPoints([origin, end])

    const intersects = this.raycaster.intersectObjects(
      this.scene.children,
      true,
    )

    const hit = intersects.find(
      (i) =>
        i.object !== this.mesh &&
        i.object !== this.model &&
        i.object.name !== 'ground' &&
        i.object.name !== 'grass',
    )

    if (hit) {
      this.currentTargetPoint = hit.point.clone()
      if (this.currentTarget !== hit.object) {
        this.currentTarget = hit.object
        // console.log(hit.object.name)
      }

      Array.from(this.crosshairCenter.children).forEach((ch) => {
        ch.classList.add('bg-red-500')
      })
    } else {
      this.currentTarget = null
      this.currentTargetPoint = null

      Array.from(this.crosshairCenter.children).forEach((ch) => {
        ch.classList.remove('bg-red-500')
      })
    }

    // this.scene.traverse((obj) => {
    //   if (!obj.userData.velocity) return

    //   obj.position.add(
    //     obj.userData.velocity.clone().multiplyScalar(obj.userData.speed),
    //   )
    // })

    this.projectiles.forEach((p) => p.update(delta))
  }

  isOnGround() {
    const origin = this.body.translation()

    const rayOrigin = {
      x: origin.x,
      y: origin.y - (this.height / 2 - this.radius),
      z: origin.z,
    }

    const ray = new this.rapier.Ray(rayOrigin, { x: 0, y: -3, z: 0 })

    const hit = this.physicsWorld.castRay(
      ray,
      0.2,
      true,
      undefined,
      undefined,
      this.collider,
    )

    return hit !== null
  }

  jump() {
    if (!this.isOnGround()) return

    this.playAnimation('jump')

    const vel = this.body.linvel()
    this.body.setLinvel(
      {
        x: vel.x,
        y: 10,
        z: vel.z,
      },
      true,
    )
  }

  onAnimationFinished = (event, action, control) => {
    if (event.action !== this.actions[action]) return
    this[control] = false
    this.mixer.removeEventListener('finished', this.onAnimationFinished)
  }

  updateHp(delta) {
    const hp = this.trainer.hp
    if (hp.curent >= hp.max) return

    this.hpRegen.timer += delta

    if (this.hpRegen.timer < this.hpRegen.delay) return

    // 0.15% da hp máxima por segundo
    // const regenSpeed = hp.max * 0.0015
    const regenSpeed = hp.max * 0.1

    hp.curent += regenSpeed * delta
    hp.curent = Math.min(hp.curent, hp.max)

    this.hudSlots.active.hp.text.textContent = `${Math.floor(hp.curent)} / ${hp.max}`
    this.setBarWidth(this.hudSlots.active.hp.bar, hp.curent, hp.max)
  }

  updateStamina(delta) {
    const stamina = this.trainer.stamina
    if (stamina.curent >= stamina.max) return

    this.staminaRegen.timer += delta

    if (this.staminaRegen.timer < this.staminaRegen.delay) return

    // 45% da stamina máxima por segundo
    const regenSpeed = stamina.max * 0.45

    stamina.curent += regenSpeed * delta
    stamina.curent = Math.min(stamina.curent, stamina.max)

    this.hudSlots.active.stamina.text.textContent = `${Math.floor(stamina.curent)} / ${stamina.max}`
    this.setBarWidth(
      this.hudSlots.active.stamina.bar,
      stamina.curent,
      stamina.max,
    )
  }

  updateStatus() {
    this.updateActiveStatus('hp', this.trainer.hp.curent)
    this.updateActiveStatus('stamina', this.trainer.stamina.curent)
  }

  updateActiveStatus(status, value) {
    this.trainer[status].curent = value

    this.hudSlots.active[status].text.textContent =
      `${Math.floor(this.trainer[status].curent)} / ${this.trainer[status].max}`

    this.setBarWidth(
      this.hudSlots.active[status].bar,
      this.trainer[status].curent,
      this.trainer[status].max,
    )
  }

  dash() {
    if (
      this.isDashing ||
      this.isCasting ||
      this.isPointing ||
      this.trainer.stamina.curent < 20
    )
      return
    this.isDashing = true

    // impede negativo
    this.trainer.stamina.curent = Math.max(0, this.trainer.stamina.curent - 20)
    this.staminaRegen.timer = 0

    this.playAnimation('roll')

    // pega direção atual do personagem
    const forward = new Vector3(0, 0, 1)
    forward.applyAxisAngle(new Vector3(0, 1, 0), this.model.rotation.y)

    this.dashVelocity.copy(forward).normalize()

    // this.mixer.addEventListener('finished', this.onDashFinished)
    this.mixer.addEventListener('finished', (e) =>
      this.onAnimationFinished(e, 'roll', 'isDashing'),
    )
  }

  cast() {
    if (
      this.isDashing ||
      this.isCasting ||
      this.isPointing ||
      // !this.currentTarget ||
      this.trainer.stamina.curent < 5
    )
      return
    this.isCasting = true

    // impede negativo
    this.trainer.stamina.curent = Math.max(0, this.trainer.stamina.curent - 5)
    this.staminaRegen.timer = 0

    this.playAnimation('cast')

    this.mixer.addEventListener('finished', (e) =>
      this.onAnimationFinished(e, 'cast', 'isCasting'),
    )

    // setTimeout(() => {
    //   const direction = new Vector3()
    //   this.camera.getWorldDirection(direction)

    //   const start = this.position.clone()
    //   start.y += 1.2
    //   start.add(direction.clone().multiplyScalar(0.8))

    //   // const direction = this.currentTargetPoint.clone().sub(start).normalize()

    //   const rock = new RockProjectile({
    //     scene: this.scene,
    //     start,
    //     direction,
    //   })

    //   this.projectiles.push(rock)
    // }, 250)

    setTimeout(() => {
      /*
       * START
       */
      const start = this.position.clone()
      start.y += 1.2

      /*
       * TARGET
       */
      let target

      if (this.currentTargetPoint) {
        target = this.currentTargetPoint.clone()
      } else {
        /*
         * fallback = fim do raycast
         */
        const directionRay = this.raycaster.ray.direction

        target = this.raycaster.ray.origin
          .clone()
          .add(directionRay.clone().multiplyScalar(30))
      }

      /*
       * DIREÇÃO REAL
       */
      const direction = target.clone().sub(start).normalize()

      /*
       * offset inicial
       */
      start.add(direction.clone().multiplyScalar(0.8))

      const rock = new RockProjectile({
        scene: this.scene,
        start,
        direction,
      })

      this.projectiles.push(rock)
    }, 250)
  }

  point() {
    if (this.isDashing || this.isCasting || this.isPointing) return

    this.isPointing = true

    this.playAnimation('point')

    this.mixer.addEventListener('finished', (e) =>
      this.onAnimationFinished(e, 'point', 'isPointing'),
    )
  }

  onKeyDown(event) {
    if (!this.isMobile && !this.controls.isLocked) {
      this.controls.lock()
    }

    switch (event.code) {
      case 'KeyW':
        this.input.z = 1
        break

      case 'KeyS':
        this.input.z = -1
        break

      case 'KeyA':
        this.input.x = 1
        break

      case 'KeyD':
        this.input.x = -1
        break

      case 'Space':
        this.dash()
        break

      case 'ShiftLeft':
        this.currentSpeed = this.runSpeed
        break

      case 'KeyQ':
      case 'KeyE':
      case 'KeyR':
        this.point()
        break
    }
  }

  onKeyUp(event) {
    switch (event.code) {
      case 'KeyW':
      case 'KeyS':
        this.input.z = 0
        break

      case 'KeyA':
      case 'KeyD':
        this.input.x = 0
        break

      case 'ShiftLeft':
        this.currentSpeed = this.walkSpeed
        break
    }
  }

  onMouseDown(event) {
    switch (event.button) {
      case 0:
        this.cast()
        break

      case 1:
        this.cameraDistance -= 1
        break

      case 2:
        break
    }
  }

  onMouseUp(event) {}

  onMouseWheel(event) {
    this.cameraDistanceTarget += event.deltaY * 0.01
    this.cameraDistanceTarget = Math.max(
      4,
      Math.min(12, this.cameraDistanceTarget),
    )
  }

  takeDamage(value) {
    this.trainer.hp.curent -= value
    this.trainer.hp.curent = Math.max(0, this.trainer.hp.curent)

    console.log('apanhou')
    this.hpRegen.timer = 0

    /*
     * DEAD
     */
    if (this.trainer.hp.curent <= 0) {
      // this.destroy()
      console.log('morreu')
    }
  }

  toString() {
    let str = ''

    str += `X: ${this.position.x.toFixed(3)} `
    str += `Y: ${this.position.y.toFixed(3)} `
    str += `Z: ${this.position.z.toFixed(3)} `

    return str
  }
}

import {
  AnimationMixer,
  BufferGeometry,
  CapsuleGeometry,
  DodecahedronGeometry,
  DoubleSide,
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

export class Player {
  constructor(scene, rapier, physicsWorld) {
    this.scene = scene
    this.rapier = rapier
    this.physicsWorld = physicsWorld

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

    this.hudSlots = {
      active: {
        image: document.getElementById('active-slot-image'),
        level: document.getElementById('active-slot-level'),

        hpBar: document.getElementById('active-slot-hp-bar'),
        hpText: document.getElementById('active-slot-hp-text'),

        staminaBar: document.getElementById('active-slot-stamina-bar'),
        staminaText: document.getElementById('active-slot-stamina-text'),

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

    this.trainer = {
      name: 'Ash',
      level: 1,
      hp: 100,
      maxHp: 100,
      stamina: 100,
      maxStamina: 100,
      xp: 0,
      maxXp: 1000,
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

    this.setBarWidth(this.hudSlots.active.hpBar, entity.hp, entity.maxHp)

    this.hudSlots.active.hpText.textContent = `${entity.hp} / ${entity.maxHp}`

    this.setBarWidth(
      this.hudSlots.active.staminaBar,
      entity.stamina,
      entity.maxStamina,
    )

    this.hudSlots.active.staminaText.textContent = `${entity.stamina} / ${entity.maxStamina}`

    const progress = entity.xp / entity.maxXp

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

      this.mouse.y = Math.max(-0.5, Math.min(0.5, this.mouse.y))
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

    // ===== CAMERA SYSTEM =====
    const distance = 2.2
    const height = 1.55
    const shoulderOffset = 0

    const target = new Vector3(
      this.position.x,
      this.position.y + height,
      this.position.z,
    )

    const dir = new Vector3(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch),
    )

    // posição atrás do player
    const cameraPos = target.clone().sub(dir.clone().multiplyScalar(distance))

    // offset ombro
    const up = new Vector3(0, 1, 0)
    const right = new Vector3().crossVectors(dir, up).normalize()
    cameraPos.add(right.multiplyScalar(shoulderOffset))

    // suavização
    this.camera.position.lerp(cameraPos, 0.5)

    // look target
    const lookTarget = target.clone().add(dir.clone().multiplyScalar(10))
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

    // ===== CROSSHAIR RAYCAST =====

    this.raycaster.setFromCamera(new Vector2(0, 0), this.camera)
    this.raycaster.near = 0
    this.raycaster.far = 30

    const origin = this.raycaster.ray.origin
    const directionRay = this.raycaster.ray.direction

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
        console.log(hit.object.name)
      }

      Array.from(this.crosshairCenter.children).forEach((ch) => {
        ch.classList.add('bg-red-500')
      })
    } else {
      this.currentTarget = null
      Array.from(this.crosshairCenter.children).forEach((ch) => {
        ch.classList.remove('bg-red-500')
      })
    }

    this.scene.traverse((obj) => {
      if (!obj.userData.velocity) return

      obj.position.add(
        obj.userData.velocity.clone().multiplyScalar(obj.userData.speed),
      )
    })
  }

  spawnRock() {
    const rock = new Mesh(
      new DodecahedronGeometry(0.07, 0),
      new MeshStandardMaterial({
        color: 0x777777,
      }),
    )
    rock.castShadow = true
    rock.receiveShadow = true

    /*
     * POSIÇÃO INICIAL
     */

    const direction = new Vector3()
    this.camera.getWorldDirection(direction)

    const start = this.position.clone()
    start.y += 1.2
    start.add(direction.clone().multiplyScalar(0.8))

    rock.position.copy(start)

    /*
     * ALVO
     */
    const targetPosition = this.currentTargetPoint.clone()

    /*
     * DIREÇÃO FINAL
     */
    const velocity = targetPosition.clone().sub(start)
    rock.userData.velocity = velocity
    rock.userData.speed = 0.06

    this.scene.add(rock)
    setTimeout(() => {
      this.scene.remove(rock)
      rock.geometry.dispose()

      if (Array.isArray(rock.material)) {
        rock.material.forEach((m) => m.dispose())
      } else {
        rock.material.dispose()
      }
    }, 1500)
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

  dash() {
    if (this.isDashing || this.isCasting || this.isPointing) return
    this.isDashing = true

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
      !this.currentTarget
    )
      return

    this.isCasting = true

    this.playAnimation('cast')

    this.mixer.addEventListener('finished', (e) =>
      this.onAnimationFinished(e, 'cast', 'isCasting'),
    )

    setTimeout(() => {
      this.spawnRock()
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
    // console.log(event.button)

    switch (event.button) {
      case 0:
        console.log('botão esquerdo')
        this.cast()
        break

      case 1:
        console.log('scroll')
        break

      case 2:
        console.log('botão direito')
        break
    }
  }

  onMouseUp(event) {
    // console.log(event.button)
  }

  toString() {
    let str = ''

    str += `X: ${this.position.x.toFixed(3)} `
    str += `Y: ${this.position.y.toFixed(3)} `
    str += `Z: ${this.position.z.toFixed(3)} `

    return str
  }
}

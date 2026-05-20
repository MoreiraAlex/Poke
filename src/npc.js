import {
  AnimationMixer,
  CapsuleGeometry,
  LoopOnce,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Vector3,
} from 'three'

import { loadFBX, loadTexture } from './utils/loader'
import { RockProjectile } from './rockProjectile'

export class NPC {
  constructor(
    scene,
    rapier,
    physicsWorld,
    position = new Vector3(),
    target = null,
  ) {
    this.scene = scene
    this.rapier = rapier
    this.physicsWorld = physicsWorld

    this.target = target

    this.projectiles = []

    /*
     * CONFIG
     */
    this.walkSpeed = 2

    this.radius = 0.3
    this.height = 1.3

    this.followRange = 10
    this.attackRange = 6
    this.stopDistance = 3

    this.wanderRadius = 6
    this.wanderInterval = 4

    /*
     * STATES
     */
    this.state = 'idle'

    this.isCasting = false

    this.wanderTimer = 0
    this.wanderTarget = null

    /*
     * TRAINER
     */
    this.trainer = {
      name: 'Ash',
      level: 5,

      hp: {
        curent: 100,
        max: 100,
      },

      stamina: {
        curent: 100,
        max: 100,
      },

      xp: {
        curent: 0,
        max: 1000,
      },

      image: 'https://play.pokemonshowdown.com/sprites/trainers/ash.png',
    }

    /*
     * BODY
     */
    const bodyDesc = this.rapier.RigidBodyDesc.dynamic().setTranslation(
      position.x,
      position.y,
      position.z,
    )

    this.body = this.physicsWorld.createRigidBody(bodyDesc)

    const colliderDesc = this.rapier.ColliderDesc.capsule(
      this.height / 2 - this.radius,
      this.radius,
    )

    colliderDesc.setFriction(0)
    colliderDesc.setRestitution(0)

    this.collider = this.physicsWorld.createCollider(colliderDesc, this.body)

    this.body.lockRotations(true)

    /*
     * DEBUG
     */
    this.mesh = new Mesh(
      new CapsuleGeometry(this.radius, this.height - this.radius * 2),
      new MeshBasicMaterial({
        color: 0x00ff00,
        wireframe: true,
      }),
    )

    // scene.add(this.mesh)

    /*
     * MODEL
     */
    this.model = null

    this.mixer = null

    this.actions = {}
    this.activeAction = null

    this.animationFadeDuration = 0.15

    /*
     * INIT
     */
    this.loadModel()

    this.createNameplate()
  }

  /*
   * GET POSITION
   */
  get position() {
    if (this.model) return this.model.position

    return this.mesh.position
  }

  /*
   * NAMEPLATE
   */
  createNameplate() {
    this.nameplate = document.createElement('div')

    this.nameplate.className = `
      absolute
      top-0
      left-0
      pointer-events-none
      z-50
      flex
      flex-col
      items-center
    `

    this.nameplate.innerHTML = `
      <div class="flex flex-col items-center gap-1">

        <div
          class="
            bg-black/70
            px-2
            py-[2px]
            rounded
            text-white
            text-[10px]
            font-bold
            border
            border-black/40
            whitespace-nowrap
          "
        >
          ${this.trainer.name}
          <span class="text-yellow-300">
            Lv.${this.trainer.level}
          </span>
        </div>

        <div
          class="
            w-24
            h-2
            bg-black/70
            rounded
            overflow-hidden
            border
            border-black/50
          "
        >
          <div
            class="
              npc-hp
              h-full
              w-full
              bg-gradient-to-r
              from-green-400
              to-green-600
              transition-all
              duration-200
            "
          ></div>
        </div>

      </div>
    `

    document.body.appendChild(this.nameplate)

    this.hpBar = this.nameplate.querySelector('.npc-hp')
  }

  updateNameplate(camera) {
    if (!this.model) return

    const pos = this.position.clone()

    pos.y += 2.2

    pos.project(camera)

    /*
     * ATRÁS DA CÂMERA
     */
    if (pos.z > 1) {
      this.nameplate.style.display = 'none'
      return
    }

    this.nameplate.style.display = 'flex'

    const x = (pos.x * 0.5 + 0.5) * window.innerWidth

    const y = (-pos.y * 0.5 + 0.5) * window.innerHeight

    this.nameplate.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`

    /*
     * HP
     */
    const hpPercent = (this.trainer.hp.curent / this.trainer.hp.max) * 100

    this.hpBar.style.width = `${hpPercent}%`
  }

  /*
   * MODEL
   */
  async loadModel() {
    const idle = await loadFBX('/Poke/models/Male/animations/Idle.fbx')

    const alphaMap = await loadTexture(
      '/Poke/models/Male/textures/chara_d_alpha.png',
    )

    const textures = {
      tr0001_00_faceSkin1: await loadTexture(
        '/Poke/models/Male/textures/tr0001_00_skin_col_00_01.png',
      ),

      tr0001_00_hairSkin1: await loadTexture(
        '/Poke/models/Male/textures/tr0001_00_hair_col_00_02.png',
      ),

      tr0001_00_capSkin1: await loadTexture(
        '/Poke/models/Male/textures/tr0001_00_cap_col_02.png',
      ),

      tr0001_00_skinSkin1: await loadTexture(
        '/Poke/models/Male/textures/tr0001_00_skin_col_00_01.png',
      ),

      tr0001_00_topsSkin1: await loadTexture(
        '/Poke/models/Male/textures/tr0001_00_tops_col_02.png',
      ),

      tr0001_00_bottomsSkin1: await loadTexture(
        '/Poke/models/Male/textures/tr0001_00_bottoms_col_02.png',
      ),

      tr0001_00_shoesSkin1: await loadTexture(
        '/Poke/models/Male/textures/tr0001_00_shoes_col_02.png',
      ),

      tr0001_00_bagSkin1: await loadTexture(
        '/Poke/models/Male/textures/tr0001_00_bag_col_02.png',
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

      obj.material = new MeshStandardMaterial({
        map: texture,
        alphaMap,
        roughness: 1,
        metalness: 0,
      })
    })

    this.scene.add(this.model)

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

    const cast = await loadFBX('/Poke/models/Male/animations/Throw.fbx')

    this.actions.cast = this.mixer.clipAction(cast.animations[0])

    this.actions.cast.setLoop(LoopOnce, 1)
    this.actions.cast.clampWhenFinished = true

    /*
     * DEFAULT
     */
    this.playAnimation('idle')
  }

  /*
   * ANIMATION
   */
  playAnimation(name) {
    const action = this.actions[name]

    if (!action || this.activeAction === action) return

    if (this.activeAction) {
      this.activeAction.fadeOut(this.animationFadeDuration)
    }

    action.reset().fadeIn(this.animationFadeDuration).play()

    this.activeAction = action
  }

  /*
   * UPDATE
   */
  update(delta, camera) {
    if (this.dead) return
    /*
     * MIXER
     */
    if (this.mixer) {
      this.mixer.update(delta)
    }

    /*
     * SYNC BODY
     */
    const pos = this.body.translation()
    this.mesh.position.set(pos.x, pos.y, pos.z)

    if (this.model) {
      this.model.position.set(pos.x, pos.y - this.height / 2, pos.z)
    }

    /*
     * TARGET
     */
    let distanceToTarget = Infinity
    const directionToTarget = new Vector3()

    if (this.target) {
      directionToTarget.copy(this.target.position).sub(this.position)
      distanceToTarget = directionToTarget.length()
      directionToTarget.normalize()
    }

    /*
     * STATE MACHINE
     */
    if (distanceToTarget <= this.followRange) {
      this.state = 'follow'
    } else {
      this.state = 'wander'
    }

    /*
     * FOLLOW
     */
    if (this.state === 'follow') {
      /*
       * LOOK
       */
      if (this.model) {
        const rotation = Math.atan2(directionToTarget.x, directionToTarget.z)

        this.model.rotation.y = rotation
      }

      /*
       * MOVE
       */
      if (distanceToTarget > this.stopDistance) {
        this.playAnimation('walk')

        this.body.setLinvel(
          {
            x: directionToTarget.x * this.walkSpeed,
            y: this.body.linvel().y,
            z: directionToTarget.z * this.walkSpeed,
          },
          true,
        )
      } else {
        this.playAnimation('idle')

        this.body.setLinvel(
          {
            x: 0,
            y: this.body.linvel().y,
            z: 0,
          },
          true,
        )
      }

      /*
       * ATTACK
       */
      if (distanceToTarget <= this.attackRange) {
        this.cast(this.target.position.clone())
      }
    }

    /*
     * WANDER
     */
    if (this.state === 'wander') {
      this.wanderTimer += delta

      /*
       * NEW TARGET
       */
      if (!this.wanderTarget || this.wanderTimer >= this.wanderInterval) {
        this.wanderTimer = 0

        const angle = Math.random() * Math.PI * 2

        const distance = Math.random() * this.wanderRadius

        this.wanderTarget = this.position.clone()

        this.wanderTarget.x += Math.cos(angle) * distance

        this.wanderTarget.z += Math.sin(angle) * distance
      }

      const direction = this.wanderTarget.clone().sub(this.position)

      const distance = direction.length()

      direction.normalize()

      /*
       * MOVE
       */
      if (distance > 0.5) {
        this.playAnimation('walk')

        this.body.setLinvel(
          {
            x: direction.x * this.walkSpeed * 0.5,
            y: this.body.linvel().y,
            z: direction.z * this.walkSpeed * 0.5,
          },
          true,
        )

        /*
         * LOOK
         */
        if (this.model) {
          const rotation = Math.atan2(direction.x, direction.z)

          this.model.rotation.y = rotation
        }
      } else {
        this.playAnimation('idle')

        this.body.setLinvel(
          {
            x: 0,
            y: this.body.linvel().y,
            z: 0,
          },
          true,
        )
      }
    }

    /*
     * PROJECTILES
     */
    this.projectiles.forEach((p) => p.update(delta))

    /*
     * NAMEPLATE
     */
    this.updateNameplate(camera)
  }

  /*
   * CAST
   */
  cast(targetPosition) {
    if (this.isCasting) return

    this.isCasting = true

    this.playAnimation('cast')

    /*
     * ROCK
     */
    setTimeout(() => {
      if (this.dead) return
      const start = this.position.clone()

      start.y += 1.2

      const direction = targetPosition.clone().sub(start).normalize()

      const rock = new RockProjectile({
        scene: this.scene,
        start,
        direction,
      })

      this.projectiles.push(rock)
    }, 250)

    /*
     * RESET
     */
    setTimeout(() => {
      if (this.dead) return
      this.isCasting = false
    }, 1200)
  }

  /*
   * DAMAGE
   */
  takeDamage(value) {
    this.trainer.hp.curent -= value

    this.trainer.hp.curent = Math.max(0, this.trainer.hp.curent)

    /*
     * DEAD
     */
    if (this.trainer.hp.curent <= 0) {
      this.destroy()
    }
  }

  /*
   * DESTROY
   */
  destroy() {
    this.dead = true

    /*
     * REMOVE BODY
     */
    if (this.body) {
      this.physicsWorld.removeRigidBody(this.body, true)
      this.body = null
    }

    /*
     * REMOVE MODEL
     */
    if (this.model) {
      this.scene.remove(this.model)

      this.model.traverse((obj) => {
        if (!obj.isMesh) return

        obj.geometry?.dispose()

        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose())
        } else {
          obj.material?.dispose()
        }
      })

      this.model = null
    }

    /*
     * REMOVE DEBUG
     */
    if (this.mesh) {
      this.scene.remove(this.mesh)
    }

    /*
     * REMOVE UI
     */
    if (this.nameplate) {
      this.nameplate.remove()
    }

    /*
     * REMOVE PROJECTILES
     */
    this.projectiles.forEach((p) => {
      if (p.destroy) {
        p.destroy()
      }
    })

    this.projectiles = []
  }
}

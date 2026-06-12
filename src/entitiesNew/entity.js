import { CapsuleGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import { CharacterModel } from '../components/CharacterModel'
import { CharacterStats } from '../components/characterStats'
import { emitDamageDealt, emitEntityDied } from '../core/events'

export class Entity extends Group {
  constructor(position = new Vector3(), rapier, physicsWorld) {
    super()
    if (this.constructor === Entity) {
      throw new Error(
        "Classe abstrata 'Entity' não pode ser instanciada diretamente.",
      )
    }

    this.position.set(position.x, position.y, position.z)
    this.rapier = rapier
    this.physicsWorld = physicsWorld

    this.stats = null
    this.model = null
    this.body = null
    this.collider = null

    this.velocity = new Vector3()
    this.stats = new CharacterStats({
      image: 'https://play.pokemonshowdown.com/sprites/trainers/red.png',
    })

    this.inputAbilities = {
      active: false,
      timer: 0,
      main: {
        duration: 0,
        cooldown: 0,
        ability: {},
      },
      first: {
        duration: 0,
        cooldown: 0,
        ability: {},
      },
      second: {
        duration: 0,
        cooldown: 0,
        ability: {},
      },
      third: {
        duration: 0,
        cooldown: 0,
        ability: {},
      },
    }

    this.dash = {
      active: false,
      velocity: new Vector3(),
      speed: 0,
      duration: 0.5,
      timer: 0,
    }

    this.debug = {
      body: null,
      attackArrow: null,
    }
  }

  async initializeModel(assetManager, jsonConfigPath, characterName) {
    const assets = await assetManager.loadCharacterConfig(jsonConfigPath)

    this.dash.speed = assets.params.dashSpeed

    const bodyDesc = this.rapier.RigidBodyDesc.dynamic().setTranslation(
      this.position.x,
      this.position.y,
      this.position.z,
    )
    this.body = this.physicsWorld.createRigidBody(bodyDesc)
    this.body.lockRotations(true)

    const radius = assets?.params?.radius || 0.3
    const height = assets?.params?.height || 1.5

    this.radius = radius
    this.height = height

    const colliderDesc = this.rapier.ColliderDesc.capsule(
      height / 2 - radius,
      radius,
    )

    colliderDesc.setFriction(0)
    colliderDesc.setRestitution(0)

    this.collider = this.physicsWorld.createCollider(colliderDesc, this.body)

    this.model = new CharacterModel()
    this.model.compile(characterName, assets)
    this.model.mesh.position.set(0, 0, 0)
    this.add(this.model.mesh)

    this.model.animator.play('idle')
    this.model.mesh.userData.entity = this
  }

  update(delta) {
    if (this.stats) {
      this.stats.update(delta)
    }

    if (this.body) {
      const pos = this.body.translation()
      this.position.set(pos.x, pos.y - this.height / 2, pos.z)
    }

    if (this.model) {
      this.model?.animator?.update(delta)
    }

    // this.updateDebug()
  }

  updateMovement(delta, direction, speed, dash = false) {
    if (dash && !this.dash.active && this.stats.stamina.current >= 20) {
      this.startDash(direction)
    }

    if (this.dash.active) {
      this.dash.timer += delta
      this.velocity.copy(this.dash.velocity).multiplyScalar(this.dash.speed)

      if (this.dash.timer >= this.dash.duration) {
        dash = false
        this.dash.active = false
        this.dash.timer = 0
        this.dash.velocity.set(0, 0, 0)
      }
    } else {
      this.velocity.copy(direction).multiplyScalar(speed)
    }

    const vel = this.body.linvel()
    this.body.setLinvel(
      {
        x: this.velocity.x,
        y: vel.y,
        z: this.velocity.z,
      },
      true,
    )

    if (direction.lengthSq() > 0.0001 && !this.dash.active) {
      this.model.rotation.y = Math.atan2(direction.x, direction.z)
    }

    if (this.dash.active) {
      this.model.animator.play('roll')
    } else if (direction.lengthSq() > 0.0001) {
      this.model.animator.play(speed > 3 ? 'run' : 'walk')
    } else {
      this.model.animator.play('idle')
    }
  }

  startDash(direction) {
    this.stats.takeStat('stamina', 20)

    this.dash.active = true
    this.dash.timer = 0

    if (direction.lengthSq() > 0.0001) {
      this.dash.velocity.copy(direction)
    } else {
      this.dash.velocity.set(0, 0, 1)

      this.dash.velocity.applyAxisAngle(
        new Vector3(0, 1, 0),
        this.model.rotation.y,
      )
    }

    this.dash.velocity.normalize()
  }

  updateDebug() {
    // const enabled = this.input.system.debug

    // if (enabled) {
    if (true) {
      /*
       * BODY
       */
      if (!this.debug.body) {
        this.debug.body = new Mesh(
          new CapsuleGeometry(this.radius, this.height - this.radius * 2, 4, 8),

          new MeshBasicMaterial({
            color: 0x00ff00,
            wireframe: true,
          }),
        )

        this.add(this.debug.body)
      }

      /*
       * VISIBILITY
       */
      this.debug.body.visible = true

      /*
       * POSITION
       */
      // const pos = this.body.translation()
      // // this.debug.body.position.set(pos.x, pos.y, pos.z)
      // this.debug.body.position.y = this.height / 2

      // if (!this.debug.attackArrow) {
      //   this.debug.attackArrow = new ArrowHelper(
      //     new Vector3(0, 0, 1),
      //     new Vector3(),
      //     1,
      //     0x00ff00,
      //   )

      //   this.debug.attackArrow.renderOrder = 999
      //   // this.debug.attackArrow.userData.ignoreRaycast = true

      //   // this.debug.attackArrow.children.forEach((c) => {
      //   //   c.userData.ignoreRaycast = true
      //   //   c.renderOrder = 999
      //   // })

      //   // this.scene.add(this.debug.attackArrow)
      // }

      /*
       * STATS
       */
      // const vel = this.body.linvel()
      // const horizontalSpeed = Math.sqrt(vel.x * vel.x + vel.z * vel.z)

      // let str = ''

      // str += `SPEED: ${horizontalSpeed.toFixed(2)}`
      // str += `<br>`

      // str += `DASH: ${this.dash.active}`
      // str += `<br>`

      // str += `X: ${this.position.x.toFixed(3)} `
      // str += `Y: ${this.position.y.toFixed(3)} `
      // str += `Z: ${this.position.z.toFixed(3)}`

      // document.getElementById('player-info').innerHTML = str
    } else {
      /*
       * BODY
       */
      if (this.debug.body) {
        this.debug.body.visible = false
      }

      if (this.debug.attackArrow) {
        this.debug.attackArrow.visible = false
      }

      /*
       * STATS
       */
      // document.getElementById('player-info').innerHTML = ''
    }
  }

  takeDamage(value, criticalChance, criticalMultiplier) {
    const { damage, isCritical } = this.stats.takeDamage(
      value,
      criticalChance,
      criticalMultiplier,
    )

    // Emitimos evento de dano causado
    emitDamageDealt(this, damage, isCritical)

    if (this.stats.hp.current <= 0) {
      // Emitimos evento de entidade morta
      emitEntityDied(this)
      this.destroy()
    }

    return {
      damage,
      isCritical,
    }
  }

  destroy() {
    if (this.body) {
      this.physicsWorld.removeRigidBody(this.body, true)
      this.body = null
    }
    // Remove do Three.js
    if (this.parent) {
      this.parent.remove(this)
    }
  }
}
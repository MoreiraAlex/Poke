import {
  ArrowHelper,
  CapsuleGeometry,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from 'three'
import { InputSystem } from '../system/inputSystem'
import { CameraSystem } from '../system/cameraSystem'
import { TargetSystem } from '../system/targetSystem'
import { Trainer } from './trainer'
import { RockProjectile } from '../projectiles/rockProjectile'
import { HudSystem } from '../system/hudSystem'
import { items } from '../items'
import { MenuSystem } from '../system/menuSystem'
import { FruitProjectile } from '../projectiles/fruitProjectile'

export class Player extends Trainer {
  constructor({
    scene,
    world,
    position = new Vector3(),
    rapier,
    physicsWorld,
  }) {
    super(position, 'Male', '01', rapier, physicsWorld)

    this.scene = scene
    this.world = world

    /*
     * INPUT
     */
    this.input = new InputSystem()

    /*
     * HUD
     */
    this.hud = new HudSystem(this)
    this.hud.setActiveSlot(this.stats)

    /*
     * CAMERA
     */
    this.cameraController = new CameraSystem({
      input: this.input,
      followTarget: this,
    })

    /*
     * TARGET SYSTEM
     */
    this.targetSystem = new TargetSystem({
      player: this,
      world,
      scene,
      input: this.input,
      cameraController: this.cameraController,
    })

    /*
     * MOVEMENT
     */
    this.walkSpeed = 3
    this.runSpeed = 12

    this.speed = this.walkSpeed
    this.velocity = new Vector3()

    /*
     * DASH
     */
    this.dash = {
      active: false,
      velocity: new Vector3(),
      speed: 15,
      duration: 0.5,
      timer: 0,
    }

    /*
     * ATTACK
     */
    this.attack = {
      active: false,
      damage: 5,
      duration: 0.4,
      timer: 0,
    }

    /*
     * PICK
     */
    this.pick = {
      active: false,
      duration: 1,
      timer: 0,
    }

    /*
     * SKILL
     */
    this.skills = {
      active: false,
      duration: 0.6,
      cooldown: 2,
      timer: 0,
      main: { ...items.rock, amount: 50 },
      first: {
        pokemon: 'bulbasaur',
        color: 0x00ff00,
        free: false,
      },
      second: {},
      third: {},
    }

    /*
     * DEBUG
     */
    this.debug = {
      body: null,
      attackArrow: null,
    }

    /*
     * MENU
     */
    this.menu = new MenuSystem(this.hud, this.inventory, this.skills)
  }

  get currentTarget() {
    return this.targetSystem.currentTarget
  }

  get currentResouce() {
    return this.targetSystem.currentResouce
  }

  update(delta) {
    if (!this.model) return
    super.update(delta)

    this.model.animator.update(delta)
    this.cameraController.update(delta)
    this.targetSystem.update(delta)
    this.hud.update(this, this.targetSystem.possibleTargets.slice(0, 5))
    this.menu.update(this.input.system.menu)

    if (!this.attack.active && !this.skills.active && !this.pick.active) {
      this.updateMovement(delta)
    }

    /*
     * ATTACK INPUT
     */
    if (this.input.actions.attack && !this.attack.active && !this.dash.active) {
      this.mainSkill()
    }

    if (this.attack.active) {
      this.attack.timer += delta

      if (this.attack.timer >= this.attack.duration) {
        this.input.actions.attack = false
        this.attack.active = false
        this.attack.timer = 0
      }
    }

    /*
     * PICK INPUT
     */
    if (
      this.input.actions.pick &&
      !this.pick.active &&
      !this.attack.active &&
      !this.dash.active
    ) {
      this.startPick()
    }

    if (this.pick.active) {
      this.pick.timer += delta

      if (this.pick.timer >= this.pick.duration) {
        this.input.actions.pick = false
        this.pick.active = false
        this.pick.timer = 0
      }
    }

    /*
     * SKILL INPUT
     */
    let skillKey = null

    if (!this.skills.active) {
      if (this.input.skills.first) {
        skillKey = 'first'
      }

      if (this.input.skills.second) {
        skillKey = 'second'
      }

      if (this.input.skills.third) {
        skillKey = 'third'
      }
    }
    /*
     * USE SKILL
     */
    if (
      skillKey &&
      !this.attack.active &&
      !this.dash.active &&
      !this.skills.active
    ) {
      this.skills.active = true
      this.skills.timer = 0

      const skill = this.skills[skillKey]

      if (!skill.free) {
        this.spawnPokemon(skill.pokemon, skill.color)
      } else {
        this.unspawnPokemon(skill.pokemon)
      }

      skill.free = !skill.free
    }

    if (this.skills.active) {
      this.skills.timer += delta

      if (this.skills.timer >= this.skills.duration) {
        this.input.skills.first = false
        this.input.skills.second = false
        this.input.skills.third = false

        this.skills.active = false
        this.skills.timer = 0
      }
    }

    if (this.input.system.debug) {
      this.updateAttackDebug({
        distance: 10,
      })
    }

    this.updateDebug()
  }

  spawnPokemon(name, color) {
    this.model.animator.play('spawn')

    const alreadySpawned = this.world.entities.find(
      (entity) =>
        entity.isPokemon &&
        entity.owner === this &&
        entity.pokemonName === name,
    )

    if (alreadySpawned) return

    const offset = this.cameraController.getForwardVector().multiplyScalar(2)

    const yaw = this.cameraController.getCameraRotation()
    const direction = new Vector3(Math.sin(yaw), 0, Math.cos(yaw)).normalize()

    this.model.rotation.y = Math.atan2(direction.x, direction.z)

    setTimeout(() => {
      // const pokemon = new Pokemon({
      //   scene: this.scene,
      //   world: this.world,
      //   owner: this,
      //   pokemon: name,
      //   position: this.position.clone(),
      // })

      const pokemon = new Mesh(
        new CapsuleGeometry(0.2, 0.6 - 0.2 * 2),
        new MeshBasicMaterial({
          color,
          // wireframe: true,
        }),
      )

      pokemon.isPokemon = true
      pokemon.owner = this
      pokemon.pokemonName = name

      pokemon.position.add(offset)
      pokemon.position.y += 0.3

      this.world.entities.push(pokemon)
      this.add(pokemon)
    }, 700)
  }

  unspawnPokemon(name) {
    this.model.animator.play('unspawn')

    const pokemon = this.world.entities.find(
      (entity) =>
        entity.isPokemon &&
        entity.owner === this &&
        entity.pokemonName === name,
    )

    if (!pokemon) return

    const pokemonWorldPos = new Vector3()
    pokemon.getWorldPosition(pokemonWorldPos)

    const direction = pokemonWorldPos.clone().sub(this.position)
    direction.y = 0
    direction.normalize()

    this.model.rotation.y = Math.atan2(direction.x, direction.z)

    setTimeout(() => {
      pokemon.destroy?.()
      this.remove(pokemon)

      this.world.entities = this.world.entities.filter(
        (entity) => entity !== pokemon,
      )
    }, 700)
  }

  updateMovement(delta) {
    const moveX = this.input.move.x
    const moveZ = this.input.move.z

    const yaw = this.cameraController.getCameraRotation()
    const input = new Vector3(moveX, 0, moveZ)

    if (input.lengthSq() > 0) {
      input.normalize()
    }

    const direction = new Vector3(
      Math.sin(yaw) * input.z + Math.cos(yaw) * input.x,
      0,
      Math.cos(yaw) * input.z - Math.sin(yaw) * input.x,
    )

    /*
     * DASH INPUT
     */
    if (
      this.input.actions.dash &&
      !this.dash.active &&
      this.stats.stamina.curent >= 20
    ) {
      this.startDash(direction)
    }

    /*
     * SPEED
     */
    this.speed = this.input.actions.run ? this.runSpeed : this.walkSpeed

    /*
     * DASH
     */
    if (this.dash.active) {
      this.dash.timer += delta
      this.velocity.copy(this.dash.velocity).multiplyScalar(this.dash.speed)

      if (this.dash.timer >= this.dash.duration) {
        this.input.actions.dash = false
        this.dash.active = false
        this.dash.timer = 0
        this.dash.velocity.set(0, 0, 0)
      }
    } else {
      this.velocity.copy(direction)
      this.velocity.multiplyScalar(this.speed)
    }

    /*
     * APPLY VELOCITY
     */
    const vel = this.body.linvel()
    this.body.setLinvel(
      {
        x: this.velocity.x,
        y: vel.y,
        z: this.velocity.z,
      },
      true,
    )

    /*
     * POSITION
     */
    const pos = this.body.translation()
    this.position.set(pos.x, pos.y - this.height / 2, pos.z)

    /*
     * ROTATION
     */
    if (
      direction.lengthSq() > 0.0001 &&
      !this.dash.active &&
      !this.skills.active
      // (!this.dash.active || this.lockedTarget)
    ) {
      this.model.rotation.y = Math.atan2(direction.x, direction.z)
    }

    /*
     * ANIMATION
     */
    if (this.dash.active) {
      this.model.animator.play('roll')
    } else if (direction.lengthSq() > 0.0001) {
      this.model.animator.play(this.input.actions.run ? 'run' : 'walk')
    } else {
      this.model.animator.play('idle')
    }
  }

  startDash(direction) {
    this.takeStat('stamina', 20)
    this.takeDamage(20)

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

  startPick() {
    const lockedResouce = this.currentResouce
    if (!lockedResouce || !lockedResouce.type) return

    this.model.animator.play('pick')

    this.pick.active = true
    this.pick.timer = 0

    const direction = lockedResouce.position.clone().sub(this.position)
    direction.y = 0
    direction.normalize()

    this.model.rotation.y = Math.atan2(direction.x, direction.z)

    setTimeout(() => {
      const item = items[lockedResouce.type]
      this.menu.addItemInventory(item, 1)
    }, this.pick.duration * 1000)
  }

  mainSkill() {
    const item = this.skills.main
    if (!item) return

    switch (item.use.type) {
      case 'throw':
        this.throwObject(item)
        break
    }
  }

  throwObject(item) {
    if (
      item.amount <= 0 ||
      !item.amount ||
      this.stats.stamina.curent < item.effect.cost
    )
      return
    this.menu.removeItemSkill('main', 1)

    this.model.animator.play('cast')
    this.takeStat('stamina', item.effect.cost)

    this.attack.active = true
    this.attack.timer = 0

    const { start, finalDirection, cameraDirection } =
      this.getDirectionThrowObject()

    this.model.rotation.y = Math.atan2(cameraDirection.x, cameraDirection.z)

    setTimeout(() => {
      start.add(finalDirection.clone().multiplyScalar(0.8))

      let projectile
      switch (item.effect.type) {
        case 'damage':
          projectile = new RockProjectile({
            scene: this.scene,
            start,
            direction: finalDirection,
            world: this.world,
            item,
          })
          break
        case 'heal':
          projectile = new FruitProjectile({
            scene: this.scene,
            start,
            direction: finalDirection,
            world: this.world,
            item,
          })
          break
      }

      this.projectiles.push(projectile)
    }, 250)
  }

  getDirectionThrowObject() {
    const lockedTarget = this.currentTarget?.alive ? this.currentTarget : null

    const cameraDirection = new Vector3()
    this.cameraController.camera.getWorldDirection(cameraDirection)
    cameraDirection.normalize()

    const start = this.position.clone()
    start.y += 1.2

    let finalDirection = cameraDirection.clone()

    if (lockedTarget) {
      const targetPos = lockedTarget.position.clone()
      const targetDirection = targetPos.clone().sub(start).normalize()

      const dot = cameraDirection.dot(targetDirection)
      if (dot > 0.95) {
        const assist = ((dot - 0.5) / 0.5) * 1

        finalDirection = cameraDirection
          .clone()
          .lerp(targetDirection, assist)
          .normalize()
      }
    }

    start.add(finalDirection.clone().multiplyScalar(0.8))

    return { start, finalDirection, cameraDirection }
  }

  updateAttackDebug({ distance = 10 }) {
    const { start, finalDirection } = this.getDirectionThrowObject()
    const arrow = this.debug.attackArrow

    if (arrow) {
      arrow.visible = true
      arrow.position.copy(start)

      arrow.setDirection(finalDirection)
      arrow.setLength(distance, 10, 0.2)
    }
  }

  updateDebug() {
    const enabled = this.input.system.debug

    if (enabled) {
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
      // this.debug.body.position.set(pos.x, pos.y, pos.z)
      this.debug.body.position.y = this.height / 2

      if (!this.debug.attackArrow) {
        this.debug.attackArrow = new ArrowHelper(
          new Vector3(0, 0, 1),
          new Vector3(),
          1,
          0x00ff00,
        )

        this.debug.attackArrow.renderOrder = 999
        this.debug.attackArrow.userData.ignoreRaycast = true

        this.debug.attackArrow.children.forEach((c) => {
          c.userData.ignoreRaycast = true
          c.renderOrder = 999
        })

        this.scene.add(this.debug.attackArrow)
      }

      /*
       * STATS
       */
      const vel = this.body.linvel()
      const horizontalSpeed = Math.sqrt(vel.x * vel.x + vel.z * vel.z)

      let str = ''

      str += `SPEED: ${horizontalSpeed.toFixed(2)}`
      str += `<br>`

      str += `DASH: ${this.dash.active}`
      str += `<br>`

      str += `X: ${this.position.x.toFixed(3)} `
      str += `Y: ${this.position.y.toFixed(3)} `
      str += `Z: ${this.position.z.toFixed(3)}`

      document.getElementById('player-info').innerHTML = str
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
      document.getElementById('player-info').innerHTML = ''
    }
  }
}

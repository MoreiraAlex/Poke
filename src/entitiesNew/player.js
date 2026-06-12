import { Vector3 } from 'three'
import { CameraSystem } from '../system/cameraSystem'
import { InputSystem } from '../system/inputSystem'
import { Human } from './human'
import { MenuSystem } from '../system/menuSystem'
import { HudSystem } from '../system/hudSystem'
import { items } from '../items'
import { RockProjectile } from '../projectiles/rockProjectile'
import { FruitProjectile } from '../projectiles/fruitProjectile'

export class Player extends Human {
  constructor({
    scene,
    world,
    position,
    rapier,
    physicsWorld,
    assetManager,
    jsonConfigPath,
  }) {
    super({ position, rapier, physicsWorld, assetManager, jsonConfigPath })

    this.scene = scene
    this.world = world

    this.inputAbilities.main.duration = 0.6
    this.inputAbilities.main.ability = { ...items.rock, amount: 50 }

    this.bag.push({ ...items.fruit, amount: 50 })

    this.input = new InputSystem()

    this.hud = new HudSystem(this)
    this.hud.setActiveSlot(this.stats)

    this.menu = new MenuSystem(this.hud, this.bag, this.inputAbilities)

    this.cameraController = new CameraSystem({
      input: this.input,
      followTarget: this,
    })
  }

  update(delta) {
    if (!this.model) return
    super.update(delta)

    this.cameraController.update(delta)
    this.hud.update(this)
    this.menu.update(this.input.system.menu)

    if (!this.inputAbilities.active) {
      this.move(delta)
    }

    if (
      this.input.actions.attack &&
      !this.inputAbilities.active &&
      !this.dash.active
    ) {
      this.mainSkill()
    }

    if (this.inputAbilities.active) {
      this.inputAbilities.timer += delta

      if (this.inputAbilities.timer >= this.inputAbilities.main.duration) {
        this.input.actions.attack = false
        this.inputAbilities.active = false
        this.inputAbilities.timer = 0
      }
    }
  }

  move(delta) {
    const yaw = this.cameraController.getCameraRotation()

    const moveX = this.input.move.x
    const moveZ = this.input.move.z
    const input = new Vector3(moveX, 0, moveZ)

    const speed = this.input.actions.run ? this.runSpeed : this.walkSpeed

    if (input.lengthSq() > 0) {
      input.normalize()
    }

    const direction = new Vector3(
      Math.sin(yaw) * input.z + Math.cos(yaw) * input.x,
      0,
      Math.cos(yaw) * input.z - Math.sin(yaw) * input.x,
    )

    this.updateMovement(delta, direction, speed, this.input.actions.dash)
  }

  mainSkill() {
    const main = this.inputAbilities.main
    if (!main) return

    const vel = this.body.linvel()
    this.body.setLinvel({ x: 0, y: vel.y, z: 0 }, true)

    switch (main.ability?.use?.type) {
      case 'throw':
        this.throwObject(main.ability)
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
    this.menu.removeItemAbility('main', 1)

    this.model.animator.play('cast')
    this.stats.takeStat('stamina', item.effect.cost)

    this.inputAbilities.active = true
    this.inputAbilities.timer = 0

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
}

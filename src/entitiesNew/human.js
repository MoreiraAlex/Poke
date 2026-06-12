import { Entity } from './entity'

export class Human extends Entity {
  constructor({
    position,
    rapier,
    physicsWorld,
    assetManager,
    jsonConfigPath,
    characterName = 'Alex',
  }) {
    super(position, rapier, physicsWorld)

    this.walkSpeed = 3
    this.runSpeed = 12

    this.bag = []
    this.projectiles = []

    this.initializeModel(assetManager, jsonConfigPath, characterName)
  }

  update(delta) {
    super.update(delta)

    this.projectiles = this.projectiles.filter((p) => p.alive)
    this.projectiles.forEach((p) => p.update(delta))
  }
}

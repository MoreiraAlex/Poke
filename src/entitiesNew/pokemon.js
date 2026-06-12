import { Vector3 } from 'three'
import { Entity } from './entity'

export class Pokemon extends Entity {
  constructor({
    position,
    rapier,
    physicsWorld,
    assetManager,
    jsonConfigPath,
    characterName = 'Teste',
  }) {
    super(position, rapier, physicsWorld)

    this.walkSpeed = 3
    this.runSpeed = 6

    this.wanderRadius = 6
    this.wanderInterval = 4

    /*
     * WANDER
     */
    this.wanderTimer = 0
    this.wanderTarget = null

    this.initializeModel(assetManager, jsonConfigPath, characterName)
  }

  update(delta) {
    if (!this.model) return
    super.update(delta)

    this.wanderTimer += delta

    /*
     * NEW TARGET
     */
    // if (!this.wanderTarget || this.wanderTimer >= this.wanderInterval) {
    if (!this.wanderTarget && this.wanderTimer >= this.wanderInterval) {
      this.wanderTimer = 0

      const angle = Math.random() * Math.PI * 2
      const distance = Math.random() * this.wanderRadius

      this.wanderTarget = this.position.clone()
      this.wanderTarget.x += Math.cos(angle) * distance
      this.wanderTarget.z += Math.sin(angle) * distance
    }

    const direction = new Vector3()
    let distance = 0

    if (this.wanderTarget) {
      direction.copy(this.wanderTarget).sub(this.position)
      distance = direction.length()

      if (distance > 0.5) {
        direction.normalize()
      } else {
        direction.set(0, 0, 0)
        this.wanderTarget = null
      }
    }

    direction.y = 0

    this.updateMovement(
      delta,
      direction,
      distance < 3 ? this.walkSpeed : this.runSpeed,
    )
  }
}

import { CapsuleGeometry, Mesh, MeshBasicMaterial, Vector3 } from 'three'

import { CharacterModel } from './components/CharacterModel'

export class NPC {
  constructor(
    entities,
    scene,
    rapier,
    physicsWorld,
    position = new Vector3(),
    stats,
    skin = '01',
  ) {
    this.entities = entities
    this.scene = scene
    this.rapier = rapier
    this.physicsWorld = physicsWorld

    this.alive = true

    this.stats = stats

    /*
     * CONFIG
     */
    this.walkSpeed = 1.5

    this.radius = 0.2
    this.height = 0.6

    this.wanderRadius = 6
    this.wanderInterval = 4

    /*
     * WANDER
     */
    this.wanderTimer = 0
    this.wanderTarget = null

    /*
     * BODY
     */
    const bodyDesc = this.rapier.RigidBodyDesc.dynamic().setTranslation(
      position.x,
      position.y,
      position.z,
    )

    this.body = this.physicsWorld.createRigidBody(bodyDesc)

    this.body.lockRotations(true)

    const colliderDesc = this.rapier.ColliderDesc.capsule(
      this.height / 2 - this.radius,
      this.radius,
    )

    colliderDesc.setFriction(0)
    colliderDesc.setRestitution(0)

    this.collider = this.physicsWorld.createCollider(colliderDesc, this.body)

    /*
     * DEBUG
     */
    this.model = new Mesh(
      new CapsuleGeometry(this.radius, this.height - this.radius * 2),

      new MeshBasicMaterial({
        color: Math.random() * 0xffffff,
        // wireframe: true,
      }),
    )

    // this.scene.add(this.mesh)
    this.model.userData.entity = this
    this.scene.add(this.model)

    /*
     * MODEL
     */
    // this.model = null

    // const model = new CharacterModel()

    // model.load('Male', position, skin).then(() => {
    //   this.model = model
    //   this.scene.add(this.model.mesh)

    //   this.model.animator.play('idle')

    //   if (this.onLoad) {
    //     this.onLoad()
    //   }
    // })
  }

  /*
   * POSITION
   */
  get position() {
    if (this.model) {
      // return this.model.mesh.position
      return this.model.position
    }

    return this.mesh.position
  }

  /*
   * UPDATE
   */
  update(delta) {
    if (!this.model) return

    // this.model.animator.update(delta)

    /*
     * BODY POSITION
     */
    const pos = this.body.translation()

    // this.mesh.position.set(pos.x, pos.y, pos.z)
    this.position.set(pos.x, pos.y, pos.z)

    // this.model.mesh.position.set(pos.x, pos.y - this.height / 2, pos.z)

    /*
     * WANDER TIMER
     */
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

    /*
     * DIRECTION
     */
    const direction = this.wanderTarget.clone().sub(this.position)

    const distance = direction.length()

    direction.normalize()

    /*
     * MOVE
     */
    if (distance > 0.5) {
      this.body.setLinvel(
        {
          x: direction.x * this.walkSpeed,
          y: this.body.linvel().y,
          z: direction.z * this.walkSpeed,
        },
        true,
      )

      /*
       * ROTATION
       */
      this.model.rotation.y = Math.atan2(direction.x, direction.z)

      /*
       * ANIMATION
       */
      // this.model.animator.play('walk')
    } else {
      /*
       * STOP
       */
      this.body.setLinvel(
        {
          x: 0,
          y: this.body.linvel().y,
          z: 0,
        },
        true,
      )

      // this.model.animator.play('idle')
    }
  }

  takeDamage(value, criticalChance = 0.05, criticalMultiplier = 1.5) {
    const isCritical = Math.random() < criticalChance

    let damage = Math.max(1, value - this.stats.defense)

    if (isCritical) {
      damage = Math.floor(damage * criticalMultiplier)
    }

    this.stats.hp.curent = Math.max(0, this.stats.hp.curent - damage)

    /*
     * DEAD
     */
    if (this.stats.hp.curent <= 0) {
      this.destroy()
    }

    return {
      damage,
      isCritical,
    }
  }

  /*
   * DESTROY
   */
  destroy() {
    this.alive = false

    /*
     * BODY
     */
    if (this.body) {
      this.physicsWorld.removeRigidBody(this.body, true)

      this.body = null
    }

    /*
     * MODEL
     */
    if (this.model) {
      this.scene.remove(this.model)

      this.model = null
    }

    /*
     * DEBUG
     */
    if (this.mesh) {
      this.scene.remove(this.mesh)
    }
  }
}

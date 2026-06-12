import {
  CanvasTexture,
  Raycaster,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three'

export class Projectile {
  constructor({
    scene,
    world,
    mesh,
    start,
    direction,
    speed = 20,
    maxDistance = 10,
  }) {
    this.scene = scene
    this.world = world
    this.mesh = mesh

    /*
     * MOVEMENT
     */
    this.speed = speed
    this.maxDistance = maxDistance
    this.traveledDistance = 0

    /*
     * DIRECTION
     */
    this.direction = direction.clone().normalize()

    /*
     * POSITION
     */
    this.mesh.position.copy(start)

    /*
     * RAYCAST
     */
    this.raycaster = new Raycaster()

    /*
     * STATE
     */
    this.alive = true

    /*
     * ADD
     */
    this.scene.add(this.mesh)
  }

  update(delta) {
    if (!this.alive) return

    /*
     * MOVEMENT
     */
    const moveDistance = this.speed * delta

    const nextPosition = this.mesh.position
      .clone()
      .add(this.direction.clone().multiplyScalar(moveDistance))

    /*
     * DISTANCE LIMIT
     */
    this.traveledDistance += moveDistance

    if (this.traveledDistance >= this.maxDistance) {
      this.destroy()
      return
    }

    /*
     * RAYCAST
     */
    this.raycaster.set(this.mesh.position, this.direction)

    const raycastTargets = []

    this.scene.traverse((obj) => {
      if (obj !== this.mesh && !obj.userData.ignoreRaycast && !obj.isSprite) {
        raycastTargets.push(obj)
      }
    })

    const hits = this.raycaster.intersectObjects(raycastTargets, false)
    const hit = hits.find((i) => i.distance <= moveDistance)

    /*
     * HIT
     */
    if (hit) {
      this.onHit(hit)
      return
    }

    /*
     * APPLY POSITION
     */
    this.mesh.position.copy(nextPosition)
  }

  onHit(hit) {
    // console.log('colidiu em', hit.object)
    this.destroy()
  }

  destroy() {
    if (!this.alive) return

    this.alive = false

    /*
     * REMOVE
     */
    this.scene.remove(this.mesh)

    /*
     * DISPOSE
     */
    this.mesh.geometry?.dispose()

    if (Array.isArray(this.mesh.material)) {
      this.mesh.material.forEach((m) => m.dispose())
    } else {
      this.mesh.material?.dispose()
    }
  }

  createUIText(position, damage, color, isBuff, colorBuffer) {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')

    canvas.width = 256
    canvas.height = 128

    context.font = 'bold 48px Arial'
    context.fillStyle = isBuff ? colorBuffer : color
    context.textAlign = 'center'

    context.fillText(damage, 128, 64)

    const texture = new CanvasTexture(canvas)

    const material = new SpriteMaterial({
      map: texture,
      transparent: true,
    })

    const sprite = new Sprite(material)

    sprite.scale.set(2, 1, 1)
    sprite.position.copy(position)
    sprite.position.y += 0.5

    sprite.userData.velocity = new Vector3(
      (Math.random() - 0.5) * 1,
      2,
      (Math.random() - 0.5) * 1,
    )

    sprite.userData.life = 0.5
    sprite.userData.ignoreRaycast = true

    sprite.gravity = 2
    sprite.shrink = 0.98

    this.scene.add(sprite)
    this.world.effects.push(sprite)
  }
}

import { Raycaster } from 'three'

export class Projectile {
  constructor({ scene, mesh, start, direction, speed = 20, lifeTime = 3000 }) {
    this.scene = scene
    this.mesh = mesh

    this.speed = speed
    this.lifeTime = lifeTime

    /*
     * DIREÇÃO
     */
    // this.direction = direction.clone().normalize()
    this.direction = direction

    /*
     * POSIÇÃO
     */
    this.mesh.position.copy(start)

    /*
     * RAYCAST
     */
    this.raycaster = new Raycaster()

    this.alive = true

    /*
     * ADD
     */
    scene.add(this.mesh)

    /*
     * AUTO DESTROY
     */
    this.timeout = setTimeout(() => {
      this.destroy()
    }, this.lifeTime)
  }

  update(delta) {
    if (!this.alive) return

    /*
     * MOVIMENTO
     */
    const moveDistance = this.speed * delta

    const nextPosition = this.mesh.position
      .clone()
      .add(this.direction.clone().multiplyScalar(moveDistance))

    /*
     * RAYCAST
     */
    this.raycaster.set(this.mesh.position, this.direction)

    const hits = this.raycaster.intersectObjects(this.scene.children, true)

    const hit = hits.find((i) => {
      return i.object !== this.mesh && i.distance <= moveDistance
    })

    /*
     * HIT
     */
    if (hit) {
      this.onHit(hit)
    }

    /*
     * APPLY POSITION
     */
    this.mesh.position.copy(nextPosition)
  }

  onHit(hit) {
    console.log('colidiu em', hit.object.name)

    this.destroy()
  }

  destroy() {
    if (!this.alive) return

    this.alive = false

    clearTimeout(this.timeout)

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
}

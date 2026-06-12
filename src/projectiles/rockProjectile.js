import { Mesh, Vector3, CanvasTexture, SpriteMaterial, Sprite } from 'three'
import { Projectile } from './projectile'

export class RockProjectile extends Projectile {
  constructor(options) {
    const mesh = new Mesh(options.item.geometry, options.item.material)
    mesh.castShadow = true
    mesh.receiveShadow = true

    super({
      ...options,
      mesh,
      speed: 30,
      maxDistance: 10,
    })

    this.world = options.world
    this.item = options.item
  }

  onHit(hit) {
    // dano
    // partículas
    // som

    const target = this.findEntity(hit.object)

    if (target) {
      const { damage, isCritical } = target.takeDamage(this.item.effect.value)
      this.createDamageText(hit.point, damage, isCritical)
    }

    this.createHitParticles(hit.point)
    super.onHit(hit)
  }

  findEntity(object) {
    let current = object

    while (current) {
      if (current.userData?.entity) {
        return current.userData.entity
      }

      current = current.parent
    }

    return null
  }

  createHitParticles(position) {
    for (let i = 0; i < 20; i++) {
      const particle = new Mesh(
        this.item.particle.geometry,
        this.item.particle.material,
      )

      particle.position.copy(position)

      particle.userData.velocity = new Vector3(
        (Math.random() - 0.5) * 6,
        Math.random() * 4,
        (Math.random() - 0.5) * 6,
      )

      particle.userData.life = 0.4
      particle.userData.ignoreRaycast = true

      particle.gravity = 12
      particle.shrink = 0.92

      this.scene.add(particle)

      /*
       * AUTO REMOVE
       */
      this.world.effects.push(particle)
    }
  }

  createDamageText(position, damage, isCritical) {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')

    canvas.width = 256
    canvas.height = 128

    context.font = 'bold 48px Arial'
    context.fillStyle = isCritical ? '#ff0000' : '#ffffff'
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

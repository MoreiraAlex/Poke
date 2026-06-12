import {
  Mesh,
  DodecahedronGeometry,
  MeshStandardMaterial,
  Vector3,
  CanvasTexture,
  SpriteMaterial,
  Sprite,
} from 'three'
import { Projectile } from './projectile'

export class FruitProjectile extends Projectile {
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
    if (hit.object.userData?.entity) {
      const target = hit.object.userData.entity

      const isBuff = Math.random() < 0.1 // 10%

      this.createUIText(
        hit.point,
        this.item.effect.value,
        '#96ff96',
        isBuff,
        '#00ff0f',
      )
    }

    this.createHealExplosion(hit.point)
    super.onHit(hit)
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

  createHealExplosion(position) {
    for (let i = 0; i < 50; i++) {
      const particle = new Mesh(
        this.item.particle.geometry,
        this.item.particle.material.clone(),
      )

      particle.position.copy(position)

      const direction = new Vector3(
        Math.random() - 0.5,
        Math.random() - 0.2,
        Math.random() - 0.5,
      ).normalize()

      const speed = 2 + Math.random() * 4

      particle.userData.velocity = direction.multiplyScalar(speed)
      particle.userData.life = 0.8 + Math.random() * 0.4

      particle.gravity = -2
      particle.shrink = 0.97

      const scale = 0.5 + Math.random()
      particle.scale.setScalar(scale)

      this.scene.add(particle)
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

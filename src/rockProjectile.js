import { DodecahedronGeometry, Mesh, MeshStandardMaterial } from 'three'

import { Projectile } from './projectile'

export class RockProjectile extends Projectile {
  constructor(options) {
    const mesh = new Mesh(
      new DodecahedronGeometry(0.07, 0),
      new MeshStandardMaterial({
        color: 0x777777,
      }),
    )

    mesh.castShadow = true
    mesh.receiveShadow = true

    console.log('options', { ...options })

    super({
      ...options,
      mesh,
      speed: 18,
      lifeTime: 1500,
    })
  }

  onHit(hit) {
    // console.log('pedra bateu em', hit.object.name)

    // dano
    // partículas
    // som

    if (hit.object.userData?.entity) {
      const target = hit.object.userData.entity
      target.takeDamage(45)
    }

    super.onHit(hit)
  }
}

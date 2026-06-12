import { Euler, MeshStandardMaterial } from 'three'
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js'
import { Animator } from './Animator'

export class CharacterModel {
  constructor() {
    this.mesh = null
    this.animator = null
    this.emptyRotation = new Euler()
    this.eyeTextureOffsetY = -1.25
  }

  // Em vez de "load", agora ele recebe os dados brutos e "compila" o personagem
  compile(characterName, assets) {
    // 1. Clona o modelo bruto para termos uma cópia única para esta entidade
    this.mesh = SkeletonUtils.clone(assets.bodyMesh)
    this.mesh.name = characterName
    this.mesh.scale.setScalar(assets?.params?.scale || 0.0115)
    this.mesh.rotation.y = 10

    // 2. Aplica as texturas e materiais varrendo o esqueleto clonado
    this.mesh.traverse((obj) => {
      if (!obj.isMesh) return

      obj.castShadow = true
      obj.receiveShadow = true

      const texture = assets.textures[obj.name]
      if (!texture) return
      texture.needsUpdate = true

      if (Array.isArray(texture)) {
        texture[0].repeat.set(0.4, 0.45)
        texture[0].offset.set(0, this.eyeTextureOffsetY)

        obj.material = texture.map((t) => {
          return new MeshStandardMaterial({
            map: t,
            alphaMap: assets.alphaMap,
            roughness: 1,
            metalness: 0,
          })
        })

        return
      }

      // Lógica específica do olho que estava no seu código antigo
      if (obj.name.endsWith('_pupilSkin')) {
        texture.repeat.set(0.5, 0.25)
        texture.offset.set(0, this.eyeTextureOffsetY)
      }

      obj.material = new MeshStandardMaterial({
        map: texture,
        alphaMap: assets.alphaMap,
        roughness: 1,
        metalness: 0,
      })
    })

    // 3. Passa as animações prontas para o Animator fazer o papel dele
    this.animator = new Animator(this.mesh)
    this.animator.setupActions(assets.animClips)
  }

  get rotation() {
    return this.mesh ? this.mesh.rotation : this.emptyRotation
  }
}

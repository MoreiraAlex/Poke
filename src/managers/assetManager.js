import { TextureLoader } from 'three'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'

export class AssetManager {
  constructor() {
    this.fbxLoader = new FBXLoader()
    this.textureLoader = new TextureLoader()

    this.cache = {}
  }

  async loadCharacterConfig(jsonPath) {
    const response = await fetch(jsonPath)
    const config = await response.json()

    const bodyMesh = await this.getFBX(config.model)
    // const alphaMap = await this.getTexture(config.alphaMap)
    const alphaMap = null

    const animClips = {}
    for (const [animName, animPath] of Object.entries(config.animations)) {
      const clip = await this.getAnimationClip(animName, animPath)
      if (clip) animClips[animName] = clip
    }

    const loadedTextures = {}
    for (const [textureKey, texturePath] of Object.entries(config.textures)) {
      if (Array.isArray(texturePath)) {
        for (const tPath of texturePath) {
          const texture = await this.getTexture(tPath)

          if (!loadedTextures[textureKey]) {
            loadedTextures[textureKey] = [texture]
            continue
          }

          loadedTextures[textureKey].push(texture)
        }
        continue
      }
      loadedTextures[textureKey] = await this.getTexture(texturePath)
    }

    const params = config.params

    return {
      bodyMesh,
      animClips,
      textures: loadedTextures,
      alphaMap,
      params,
    }
  }

  async getFBX(path) {
    if (this.cache[path]) return this.cache[path]
    const fbx = await this.fbxLoader.loadAsync(path)
    this.cache[path] = fbx
    return fbx
  }

  async getAnimationClip(name, path) {
    if (this.cache[path]) return this.cache[path]
    try {
      const animFbx = await this.fbxLoader.loadAsync(path)
      if (animFbx.animations.length > 0) {
        const clip = animFbx.animations[0]
        clip.name = name
        this.cache[path] = clip
        return clip
      }
    } catch (e) {
      console.error(`Erro ao carregar animação ${name}:`, e)
    }
    return null
  }

  async getTexture(path) {
    if (this.cache[path]) return this.cache[path]
    const texture = await this.textureLoader.loadAsync(path)
    this.cache[path] = texture
    return texture
  }
}

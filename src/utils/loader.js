import { FBXLoader } from 'three/addons/loaders/FBXLoader.js'
import { SRGBColorSpace, TextureLoader } from 'three'

const loader = new FBXLoader()
const textureLoader = new TextureLoader()

export function loadFBX(path) {
  return new Promise((resolve, reject) => {
    loader.load(path, resolve, undefined, reject)
  })
}

export function loadTexture(path) {
  return new Promise((resolve, reject) => {
    textureLoader.load(
      path,
      (texture) => {
        texture.colorSpace = SRGBColorSpace
        resolve(texture)
      },
      undefined,
      reject,
    )
  })
}

import { FBXLoader } from 'three/addons/loaders/FBXLoader.js'
import {
  EquirectangularReflectionMapping,
  SRGBColorSpace,
  TextureLoader,
} from 'three'
import { HDRLoader } from 'three/examples/jsm/Addons.js'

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

export function loadHDR(path) {
  return new HDRLoader().load(path, (texture) => {
    texture.mapping = EquirectangularReflectionMapping
    return texture
  })
}

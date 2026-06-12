import { Group } from 'three'
import { WorldChunk } from './worldChunk'

export class World extends Group {
  constructor(seed = 0, rapier, physicsWorld, scene, assetManager) {
    super()
    this.rapier = rapier
    this.physicsWorld = physicsWorld
    this.scene = scene
    this.assetManager = assetManager

    this.chunkId = 0

    this.terrainMap = []
    this.resources = []
    this.entities = []
    this.effects = []

    this.asyncLoading = true
    this.drawDistance = 1
    this.chunkSize = { width: 32, height: 64 }
    this.params = {
      seed,
      terrain: {
        scale: 100,
        magnitude: 4,
        waterOffset: 24,
      },
      biomes: {
        scale: 1000,
        variation: {
          amplitude: 0.1,
          scale: 100,
        },
        transitions: {
          oceanToJungle: 0.26,
          jungleToForest: 0.32,
          forestToDesert: 0.68,
          desertToMountain: 0.74,
          mountainToSnow: 0.8,
          snowToOcean: 1,
        },
        biomeSettings: {
          Ocean: {
            offset: 12,
            rocks: {
              frequency: 0.005,
              maxCount: 4000,
              minSize: 0.4,
              maxSize: 1.2,
            },
          },
          Forest: {
            offset: 26,
            trees: {
              trunk: {
                minHeight: 5,
                maxHeight: 8,
              },
              canopy: {
                minRadius: 3,
                maxRadius: 3,
                density: 0.7,
              },
              frequency: 0.005,
            },
            grass: {
              density: 1,
              minHeight: 0.2,
              maxHeight: 0.8,
              patchCount: 40,
              minPatchSize: 3,
              maxPatchSize: 7,
              minPatchDistance: 0.5,
            },
            rocks: {
              frequency: 0.005,
              maxCount: 2000,
              minSize: 0.5,
              maxSize: 5.5,
            },
          },
          Jungle: {
            offset: 26,
            trees: {
              trunk: {
                minHeight: 8,
                maxHeight: 15,
              },
              canopy: {
                minRadius: 3,
                maxRadius: 3,
                density: 0.7,
              },
              frequency: 0.05,
            },
            grass: {
              density: 1,
              minHeight: 1.5,
              maxHeight: 2,
              patchCount: 40,
              minPatchSize: 3,
              maxPatchSize: 7,
              minPatchDistance: 2,
            },
            rocks: {
              frequency: 0.005,
              maxCount: 2000,
              minSize: 0.4,
              maxSize: 1.2,
            },
          },
          Desert: {
            offset: 28,
            trees: {
              trunk: {
                minHeight: 2,
                maxHeight: 4,
              },
              frequency: 0.002,
            },
            rocks: {
              frequency: 0.002,
              maxCount: 2000,
              minSize: 1,
              maxSize: 2,
            },
          },
          Mountain: {
            offset: 32,
            rocks: {
              frequency: 0.005,
              maxCount: 2000,
              minSize: 0.4,
              maxSize: 1.2,
            },
          },
          Snow: {
            offset: 34,
            rocks: {
              frequency: 0.005,
              maxCount: 2000,
              minSize: 0.4,
              maxSize: 1.2,
            },
          },
        },
      },
      clouds: {
        scale: 20,
        density: 0.3,
      },
    }
  }

  update(player, delta) {
    this.isUnderwater =
      player.cameraController.camera.position.y <
      this.params.terrain.waterOffset

    const visibleChunks = this.getVisibleChunks(player)
    const chunksToAdd = this.getChunksToAdd(visibleChunks)
    this.removeUnusedChunks(visibleChunks)

    for (const chunk of chunksToAdd) {
      this.generateChunk(chunk.x, chunk.z)
    }

    // this.entities = this.entities.filter((p) => p.alive)

    for (const effect of this.effects) {
      effect.userData.life -= delta

      /*
       * MOVE
       */
      effect.position.add(
        effect.userData.velocity.clone().multiplyScalar(delta),
      )

      /*
       * GRAVITY
       */
      effect.userData.velocity.y -= effect.gravity * delta

      /*
       * SHRINK
       */
      effect.scale.multiplyScalar(effect.shrink)

      /*
       * REMOVE
       */
      if (effect.userData.life <= 0) {
        this.scene.remove(effect)
      }
    }
  }

  getVisibleChunks(player) {
    const visibleChunks = []

    const coords = this.worldToChunkCoords(
      player.position.x,
      player.position.y,
      player.position.z,
    )

    const chunkX = coords.chunk.x
    const chunkZ = coords.chunk.z

    for (
      let x = chunkX - this.drawDistance;
      x <= chunkX + this.drawDistance;
      x++
    ) {
      for (
        let z = chunkZ - this.drawDistance;
        z <= chunkZ + this.drawDistance;
        z++
      ) {
        visibleChunks.push({ x, z })
      }
    }

    return visibleChunks
  }

  getChunksToAdd(visibleChunks) {
    return visibleChunks.filter((chunk) => {
      const chunkExists = this.children
        .map((obj) => obj.userData)
        .find(({ x, z }) => chunk.x === x && chunk.z === z)

      return !chunkExists
    })
  }

  removeUnusedChunks(visibleChunks) {
    const chunkToRemove = this.children.filter((chunk) => {
      const { x, z } = chunk.userData
      const chunkExists = visibleChunks.find(
        (visibleChunk) => visibleChunk.x === x && visibleChunk.z === z,
      )

      return !chunkExists
    })

    for (const chunk of chunkToRemove) {
      chunk.disposeInstances()
      this.remove(chunk)
    }
  }

  animateWater(delta) {
    if (this.water) this.chunk.animateWater(delta)
  }

  generateChunk(x, z) {
    this.chunkId++

    const chunk = new WorldChunk(
      this.chunkSize,
      this.params,
      this.rapier,
      this.physicsWorld,
      this.terrainMap,
      this.resources,
      this.chunkId,
      this.scene,
      this.assetManager,
    )
    chunk.position.set(x * this.chunkSize.width, 0, z * this.chunkSize.width)
    chunk.userData = { x, z }

    // if (this.asyncLoading) {
    //   // eslint-disable-next-line no-undef
    //   requestIdleCallback(chunk.generate.bind(chunk), { timeout: 1000 })
    // } else {
    //   chunk.generate()
    // }

    if (this.asyncLoading) {
      // eslint-disable-next-line no-undef
      requestIdleCallback(
        () => {
          chunk.generate()
          this.entities.push(...chunk.entities)
        },
        { timeout: 1000 },
      )
    } else {
      chunk.generate()
      this.entities.push(...chunk.entities)
    }

    this.add(chunk)
  }

  generate() {
    this.disposeChunks()

    for (let x = -this.drawDistance; x <= this.drawDistance; x++) {
      for (let z = -this.drawDistance; z <= this.drawDistance; z++) {
        const chunk = new WorldChunk(
          this.chunkSize,
          this.params,
          this.rapier,
          this.physicsWorld,
          this.terrainMap,
          this.resources,
          this.chunkId,
          this.scene,
          this.assetManager,
        )
        chunk.position.set(
          x * this.chunkSize.width,
          0,
          z * this.chunkSize.width,
        )
        chunk.generate()
        chunk.userData = { x, z }
        this.entities.push(...chunk.entities)
        this.add(chunk)
      }
    }
  }

  worldToChunkCoords(x, y, z) {
    const chunkCoords = {
      x: Math.floor(x / this.chunkSize.width),
      z: Math.floor(z / this.chunkSize.width),
    }

    const blockCoords = {
      x: x - this.chunkSize.width * chunkCoords.x,
      y,
      z: z - this.chunkSize.width * chunkCoords.z,
    }

    return { chunk: chunkCoords, block: blockCoords }
  }

  getChunk(chunkX, chunkZ) {
    return this.children.find(
      (chunk) => chunk.userData.x === chunkX && chunk.userData.z === chunkZ,
    )
  }

  getBlock(x, y, z) {
    const coords = this.worldToChunkCoords(x, y, z)
    const chunk = this.getChunk(coords.chunk.x, coords.chunk.z)

    if (chunk && chunk.loaded) {
      return chunk.getBlock(coords.block.x, coords.block.y, coords.block.z)
    }

    return null
  }

  disposeChunks() {
    this.entities = []
    this.traverse((chunk) => {
      if (chunk.disposeInstances) chunk.disposeInstances()
    })

    this.clear()
  }
}

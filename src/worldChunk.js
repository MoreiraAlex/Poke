import {
  BufferGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  Euler,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three'

import { SimplexNoise } from 'three/examples/jsm/math/SimplexNoise.js'

import { RNG } from './rng'
import { blocks, textures } from './blocks'
import { Water } from 'three/examples/jsm/Addons.js'
import { NPC } from './npc'
import { items } from './items'
import { Pokemon } from './entitiesNew/pokemon'

export class WorldChunk extends Group {
  constructor(
    size,
    params,
    rapier,
    physicsWorld,
    terrainMap,
    resources,
    chunkId,
    scene,
    assetManager,
  ) {
    super()

    this.rapier = rapier
    this.physicsWorld = physicsWorld
    this.scene = scene
    this.assetManager = assetManager

    this.physicsBodies = []
    this.physicsColliders = []

    this.entities = []

    this.chunkId = chunkId

    this.size = size
    this.params = params

    this.terrainMap = terrainMap
    this.resources = resources
    this.loaded = false
  }

  generate() {
    const rng = new RNG(this.params.seed)
    this.setupGrassAnimation()

    this.initializeTerrain()
    this.generateTerrain(rng)

    this.generateSurfaceMesh(rng)
    // this.generateCloudsMeshes(rng)

    this.generateNPCs(rng)

    this.loaded = true
  }

  /*
   * =========================================================
   * TERRAIN
   * =========================================================
   */

  initializeTerrain() {
    for (let x = 0; x < this.size.width; x++) {
      this.terrainMap[x] = []

      for (let z = 0; z < this.size.width; z++) {
        this.terrainMap[x][z] = {
          height: 0,
          biome: null,
          obj: null,
        }
      }
    }
  }

  generateTerrain(rng) {
    const simplex = new SimplexNoise(rng)

    const biomeSettings = this.params.biomes.biomeSettings
    const transitions = this.params.biomes.transitions

    for (let x = 0; x < this.size.width; x++) {
      for (let z = 0; z < this.size.width; z++) {
        const biomeInfo = this.getBiome(simplex, x, z)
        const biomeNoise = biomeInfo.noise

        const oceanData = biomeSettings.Ocean
        const jungleData = biomeSettings.Jungle
        const forestData = biomeSettings.Forest
        const desertData = biomeSettings.Desert
        const mountainData = biomeSettings.Mountain
        const snowData = biomeSettings.Snow

        let biomeA = oceanData
        let biomeB = jungleData

        let biomeNameA = 'Ocean'
        let biomeNameB = 'Jungle'

        let start = 0.14
        let end = 0.28

        if (biomeNoise < transitions.oceanToJungle) {
          biomeA = oceanData
          biomeB = jungleData

          biomeNameA = 'Ocean'
          biomeNameB = 'Jungle'

          start = 0.0
          end = transitions.oceanToJungle
        } else if (biomeNoise < transitions.jungleToForest) {
          biomeA = jungleData
          biomeB = forestData

          biomeNameA = 'Jungle'
          biomeNameB = 'Forest'

          start = transitions.oceanToJungle
          end = transitions.jungleToForest
        } else if (biomeNoise < transitions.forestToDesert) {
          biomeA = forestData
          biomeB = desertData

          biomeNameA = 'Forest'
          biomeNameB = 'Desert'

          start = transitions.jungleToForest
          end = transitions.forestToDesert
        } else if (biomeNoise < transitions.desertToMountain) {
          biomeA = desertData
          biomeB = mountainData

          biomeNameA = 'Desert'
          biomeNameB = 'Mountain'

          start = transitions.forestToDesert
          end = transitions.desertToMountain
        } else if (biomeNoise < transitions.mountainToSnow) {
          biomeA = mountainData
          biomeB = snowData

          biomeNameA = 'Mountain'
          biomeNameB = 'Snow'

          start = transitions.desertToMountain
          end = transitions.mountainToSnow
        } else {
          biomeA = snowData
          biomeB = oceanData

          biomeNameA = 'Snow'
          biomeNameB = 'Ocean'

          start = transitions.mountainToSnow
          end = 1
        }

        let blend = (biomeNoise - start) / (end - start)
        blend = Math.max(0, Math.min(1, blend))
        blend = blend * blend * (3 - 2 * blend)

        blend = Math.pow(blend, 5)

        const offset = biomeA.offset * (1 - blend) + biomeB.offset * blend
        const magnitude = this.params.terrain.magnitude

        const noise = simplex.noise(
          (this.position.x + x) / this.params.terrain.scale,
          (this.position.z + z) / this.params.terrain.scale,
        )

        const height = offset + magnitude * noise
        const biome = blend < 0.5 ? biomeNameA : biomeNameB

        this.terrainMap[x][z].height = Math.max(
          0,
          Math.min(height, this.size.height - 1),
        )
        // this.terrainMap[x][z].height = 30
        this.terrainMap[x][z].biome = biome
      }
    }
  }

  getBiome(simplex, x, z) {
    let noise =
      simplex.noise(
        (this.position.x + x) / this.params.biomes.scale,

        (this.position.z + z) / this.params.biomes.scale,
      ) *
        0.5 +
      0.5

    noise +=
      this.params.biomes.variation.amplitude *
      simplex.noise(
        (this.position.x + x) / this.params.biomes.variation.scale,

        (this.position.z + z) / this.params.biomes.variation.scale,
      )
    noise = Math.max(0, Math.min(1, noise))

    if (noise < this.params.biomes.oceanToJungle) {
      return {
        type: 'Ocean',
        noise,
      }
    } else if (noise < this.params.biomes.jungleToForest) {
      return {
        type: 'Jungle',
        noise,
      }
    } else if (noise < this.params.biomes.forestToDesert) {
      return {
        type: 'Forest',
        noise,
      }
    } else if (noise < this.params.biomes.desertToMountain) {
      return {
        type: 'Desert',
        noise,
      }
    } else if (noise < this.params.biomes.mountainToSnow) {
      return {
        type: 'Mountain',
        noise,
      }
    } else if (noise < this.params.biomes.snowToOcean) {
      return {
        type: 'Snow',
        noise,
      }
    }

    return {
      type: 'Ocean',
      noise,
    }
  }

  /*
   * =========================================================
   * SURFACE
   * =========================================================
   */

  generateSurfaceMeshOld(rng) {
    this.clear()

    // this.generateWater()
    let hasWater = false

    for (let x = 0; x < this.size.width; x++) {
      for (let z = 0; z < this.size.width; z++) {
        if (this.getTerrainHeight(x, z) <= this.params.terrain.waterOffset) {
          hasWater = true
          break
        }
      }

      if (hasWater) {
        break
      }
    }

    if (hasWater) {
      // this.generateWater()
      this.generateWaterOld()
    }

    const width = this.size.width
    const depth = this.size.width

    const biomeGeometries = {}

    const biomeMaterials = {
      Forest: blocks.grass.material[2],
      Jungle: blocks.grass.material[2],
      Desert: blocks.sand.material,
      Snow: blocks.snow.material[2],
      Ocean: blocks.sand.material,
      Mountain: blocks.ground.material,
      Special: blocks.ground.material,
    }

    for (const biome in this.params.biomes.biomeSettings) {
      biomeGeometries[biome] = {
        vertices: [],
        indices: [],
        uvs: [],
        indexOffset: 0,
      }
    }

    const uvScale = 4

    /*
     * GEOMETRY
     */

    for (let x = 0; x < width; x++) {
      for (let z = 0; z < depth; z++) {
        const biome = this.getTerrainBiome(x, z)
        const data = biomeGeometries[biome]

        const h00 = this.getTerrainHeight(x, z)
        const h10 = this.getTerrainHeight(x + 1, z)
        const h11 = this.getTerrainHeight(x + 1, z + 1)
        const h01 = this.getTerrainHeight(x, z + 1)

        const worldX = this.position.x + x
        const worldZ = this.position.z + z

        data.vertices.push(
          x,
          h00,
          z,

          x + 1,
          h10,
          z,

          x + 1,
          h11,
          z + 1,

          x,
          h01,
          z + 1,
        )

        data.uvs.push(
          worldX / uvScale,
          worldZ / uvScale,

          (worldX + 1) / uvScale,
          worldZ / uvScale,

          (worldX + 1) / uvScale,
          (worldZ + 1) / uvScale,

          worldX / uvScale,
          (worldZ + 1) / uvScale,
        )

        const i = data.indexOffset

        data.indices.push(
          i,
          i + 3,
          i + 1,

          i + 1,
          i + 3,
          i + 2,
        )

        data.indexOffset += 4
      }
    }

    /*
     * CREATE MESHES
     */

    for (const biome in biomeGeometries) {
      const data = biomeGeometries[biome]

      if (data.vertices.length === 0) {
        continue
      }

      const geometry = new BufferGeometry()
      geometry.setAttribute(
        'position',
        new Float32BufferAttribute(data.vertices, 3),
      )
      geometry.setAttribute('uv', new Float32BufferAttribute(data.uvs, 2))
      geometry.setIndex(data.indices)
      geometry.computeVertexNormals()

      const mesh = new Mesh(geometry, biomeMaterials[biome])

      mesh.castShadow = true
      mesh.receiveShadow = true

      this.add(mesh)

      /*
       * PHYSICS
       */

      const colliderDesc = this.rapier.ColliderDesc.trimesh(
        geometry.attributes.position.array,
        geometry.index.array,
      )

      const body = this.physicsWorld.createRigidBody(
        this.rapier.RigidBodyDesc.fixed().setTranslation(
          this.position.x,
          this.position.y,
          this.position.z,
        ),
      )

      this.physicsWorld.createCollider(colliderDesc, body)

      this.physicsBodies.push(body)
      this.physicsColliders.push(colliderDesc)

      /*
       * RESOURCES
       */

      this.generateResources(rng, biome)
    }
  }

  generateSurfaceMesh(rng) {
    this.clear()

    /*
     * WATER CHECK
     */

    let hasWater = false

    for (let x = 0; x < this.size.width; x++) {
      for (let z = 0; z < this.size.width; z++) {
        if (this.getTerrainHeight(x, z) <= this.params.terrain.waterOffset) {
          hasWater = true
          break
        }
      }

      if (hasWater) {
        break
      }
    }

    if (hasWater) {
      this.generateWaterOld()
    }

    /*
     * SIZE
     */

    const width = this.size.width
    const depth = this.size.width

    /*
     * BIOME TEXTURES
     */

    const biomeTextures = {
      Forest: blocks.grass.material[2].map,
      Jungle: blocks.grass.material[2].map,
      Desert: blocks.sand.material.map,
      Snow: blocks.snow.material[2].map,
      Ocean: blocks.sand.material.map,
      Mountain: blocks.ground.material.map,
      Special: blocks.ground.material.map,
    }

    /*
     * TRANSITION TEXTURES
     */

    const transitionTextures = {
      'Desert-Forest': textures.grass_sand,
      'Forest-Snow': textures.forest_snow,
      'Desert-Jungle': textures.grass_sand,
      'Mountain-Snow': textures.snow_rock,
    }

    /*
     * GEOMETRY STORAGE
     */

    const biomeGeometries = {}
    const transitionGeometries = {}

    for (const biome in this.params.biomes.biomeSettings) {
      biomeGeometries[biome] = {
        vertices: [],
        indices: [],
        uvs: [],
        indexOffset: 0,
      }
    }

    const uvScale = 4

    /*
     * HELPERS
     */

    const getTransitionKey = (a, b) => {
      return [a, b].sort().join('-')
    }

    const addQuad = ({
      geometry,
      x,
      z,
      h00,
      h10,
      h11,
      h01,
      uv,
      yOffset = 0,
    }) => {
      geometry.vertices.push(
        x,
        h00 + yOffset,
        z,

        x + 1,
        h10 + yOffset,
        z,

        x + 1,
        h11 + yOffset,
        z + 1,

        x,
        h01 + yOffset,
        z + 1,
      )

      geometry.uvs.push(...uv)

      const i = geometry.indexOffset

      geometry.indices.push(
        i,
        i + 3,
        i + 1,

        i + 1,
        i + 3,
        i + 2,
      )

      geometry.indexOffset += 4
    }

    /*
     * BUILD GEOMETRY
     */

    for (let x = 0; x < width; x++) {
      for (let z = 0; z < depth; z++) {
        const biome = this.getTerrainBiome(x, z)

        const h00 = this.getTerrainHeight(x, z)
        const h10 = this.getTerrainHeight(x + 1, z)
        const h11 = this.getTerrainHeight(x + 1, z + 1)
        const h01 = this.getTerrainHeight(x, z + 1)

        const worldX = this.position.x + x
        const worldZ = this.position.z + z

        /*
         * BASE TERRAIN
         */

        addQuad({
          geometry: biomeGeometries[biome],

          x,
          z,

          h00,
          h10,
          h11,
          h01,

          uv: [
            worldX / uvScale,
            worldZ / uvScale,

            (worldX + 1) / uvScale,
            worldZ / uvScale,

            (worldX + 1) / uvScale,
            (worldZ + 1) / uvScale,

            worldX / uvScale,
            (worldZ + 1) / uvScale,
          ],
        })

        /*
         * TRANSITIONS
         */

        const neighbors = {
          right: this.getTerrainBiome(x + 1, z),
          left: this.getTerrainBiome(x - 1, z),
          top: this.getTerrainBiome(x, z - 1),
          bottom: this.getTerrainBiome(x, z + 1),
        }

        for (const direction in neighbors) {
          const neighborBiome = neighbors[direction]

          if (!neighborBiome || neighborBiome === biome) {
            continue
          }

          const transitionKey = getTransitionKey(biome, neighborBiome)

          const transitionTexture = transitionTextures[transitionKey]

          if (!transitionTexture) {
            continue
          }

          if (!transitionGeometries[transitionKey]) {
            transitionGeometries[transitionKey] = {
              vertices: [],
              indices: [],
              uvs: [],
              indexOffset: 0,
            }
          }

          /*
           * UV ORIENTATION
           */

          let uv = []

          switch (direction) {
            /*
             * TRANSIÇÃO PRA DIREITA
             */
            case 'right':
              uv = [0, 1, 1, 1, 1, 0, 0, 0]
              break

            /*
             * TRANSIÇÃO PRA ESQUERDA
             */
            case 'left':
              uv = [1, 0, 0, 0, 0, 1, 1, 1]
              break

            /*
             * TRANSIÇÃO PRA CIMA
             */
            case 'top':
              uv = [0, 0, 0, 1, 1, 1, 1, 0]
              break

            /*
             * TRANSIÇÃO PRA BAIXO
             */
            case 'bottom':
              uv = [1, 1, 1, 0, 0, 0, 0, 1]
              break
          }

          addQuad({
            geometry: transitionGeometries[transitionKey],

            x,
            z,

            h00,
            h10,
            h11,
            h01,

            uv,

            /*
             * evita z-fighting
             */
            yOffset: 0.03,
          })
        }
      }
    }

    /*
     * CREATE BIOME MESHES
     */

    for (const biome in biomeGeometries) {
      const data = biomeGeometries[biome]

      if (data.vertices.length === 0) {
        continue
      }

      const geometry = new BufferGeometry()

      geometry.setAttribute(
        'position',
        new Float32BufferAttribute(data.vertices, 3),
      )

      geometry.setAttribute('uv', new Float32BufferAttribute(data.uvs, 2))

      geometry.setIndex(data.indices)

      geometry.computeVertexNormals()

      const material = new MeshStandardMaterial({
        map: biomeTextures[biome],
      })

      const mesh = new Mesh(geometry, material)

      mesh.castShadow = true
      mesh.receiveShadow = true
      mesh.name = 'ground'

      this.add(mesh)

      /*
       * PHYSICS
       */

      const colliderDesc = this.rapier.ColliderDesc.trimesh(
        geometry.attributes.position.array,
        geometry.index.array,
      )
      colliderDesc.setFriction(1)

      const body = this.physicsWorld.createRigidBody(
        this.rapier.RigidBodyDesc.fixed().setTranslation(
          this.position.x,
          this.position.y,
          this.position.z,
        ),
      )

      this.physicsWorld.createCollider(colliderDesc, body)

      this.physicsBodies.push(body)
      this.physicsColliders.push(colliderDesc)

      /*
       * RESOURCES
       */

      this.generateResources(rng, biome)
    }

    /*
     * CREATE TRANSITION MESHES
     */

    for (const key in transitionGeometries) {
      const data = transitionGeometries[key]

      if (data.vertices.length === 0) {
        continue
      }

      const geometry = new BufferGeometry()

      geometry.setAttribute(
        'position',
        new Float32BufferAttribute(data.vertices, 3),
      )

      geometry.setAttribute('uv', new Float32BufferAttribute(data.uvs, 2))

      geometry.setIndex(data.indices)

      geometry.computeVertexNormals()

      const material = new MeshStandardMaterial({
        map: transitionTextures[key],

        transparent: true,
        alphaTest: 0.1,

        depthWrite: false,
      })

      const mesh = new Mesh(geometry, material)

      mesh.renderOrder = 1
      mesh.receiveShadow = true
      mesh.name = 'ground'

      this.add(mesh)
    }
  }

  getBlendFactor(x, z) {
    const biome = this.getTerrainBiome(x, z)

    let blend = 0

    const neighbors = [
      this.getTerrainBiome(x + 1, z),
      this.getTerrainBiome(x - 1, z),
      this.getTerrainBiome(x, z + 1),
      this.getTerrainBiome(x, z - 1),
    ]

    let different = 0

    for (const n of neighbors) {
      if (n !== biome) {
        different++
      }
    }

    blend = different / 4

    return blend
  }

  /*
   * =========================================================
   * RESOURCES
   * =========================================================
   */

  generateResources(rng, biome) {
    if (biome === 'Forest' || biome === 'Jungle') {
      this.generateGrassMeshes(rng, biome)
      this.generateTreeMeshes(rng, biome)
    }

    if (biome === 'Desert') {
      this.generateTreeMeshes(rng, biome)
    }

    this.generateRockMeshes(rng, biome)
    this.generateRockThrowMeshes(rng, biome)
    this.generateFruitMeshes(rng, biome)
    // this.generateMontainMeshes(rng, biome)
  }

  generateNPCs(rng) {
    const validPositions = []

    for (let x = 0; x < this.size.width; x++) {
      for (let z = 0; z < this.size.width; z++) {
        const biome = this.getTerrainBiome(x, z)

        /*
         * biomes válidos
         */
        if (biome !== 'Forest' && biome !== 'Jungle') {
          continue
        }

        const obj = this.getObj(x, z)

        /*
         * evita árvores/pedras/etc
         */
        if (obj) {
          continue
        }

        const groundHeight = this.getSurfaceHeight(x, z)

        /*
         * evita água
         */
        if (groundHeight <= this.params.terrain.waterOffset) {
          continue
        }

        validPositions.push({
          x,
          z,
          groundHeight,
        })
      }
    }

    if (validPositions.length === 0) {
      return
    }

    // const npcCount = Math.min(5, validPositions.length)
    const npcCount = Math.min(
      Math.floor(Math.random() * (validPositions.length + 1)),
      1,
    )

    const pokemons = [
      '/Poke/models/pokemons/Charmander/config.json',
      // '/Poke/models/pokemons/Bulbasaur/config.json',
      // '/Poke/models/pokemons/Squirtle/config.json',
      // '/Poke/models/pokemons/Pikachu/config.json',
      // '/Poke/models/pokemons/Caterpie/config.json',
      // '/Poke/models/pokemons/Pidgey/config.json',
    ]

    for (let i = 0; i < npcCount; i++) {
      const randomPosition =
        validPositions[Math.floor(rng.random() * validPositions.length)]

      const pokemonConfig = pokemons[Math.floor(rng.random() * pokemons.length)]

      const npc = new Pokemon({
        position: new Vector3(
          randomPosition.x + this.position.x,
          randomPosition.groundHeight + 1,
          randomPosition.z + this.position.z,
        ),
        rapier: this.rapier,
        physicsWorld: this.physicsWorld,
        assetManager: this.assetManager, // Passa o assetManager único do seu jogo
        jsonConfigPath: pokemonConfig,
      })

      npc.entityId = crypto.randomUUID()
      this.entities.push(npc)
      this.add(npc)
    }
  }
  /*
   * =========================================================
   * GRASS
   * =========================================================
   */

  generateGrassMeshes(rng, biome) {
    const biomeData = this.getBiomeData(biome)
    const validPositions = this.getBiomePositions(biome)

    if (validPositions.length === 0) {
      return
    }

    const geometry = new PlaneGeometry(0.5, 1)
    geometry.translate(0, 0.5, 0)

    const maxBlades = 50000

    const grassMesh = new InstancedMesh(
      geometry,
      blocks.bush.material,
      maxBlades,
    )
    grassMesh.castShadow = true
    grassMesh.receiveShadow = true
    grassMesh.name = 'grass'

    const matrix = new Matrix4()
    let bladeIndex = 0

    const patchCount = biomeData.grass.patchCount || 40
    const minDistance = biomeData.grass.minPatchDistance || 6

    const createdPatches = []

    for (let i = 0; i < patchCount; i++) {
      let tries = 0
      let validPosition = false

      let centerX = 0
      let centerZ = 0

      while (!validPosition && tries < 100) {
        const randomPosition =
          validPositions[Math.floor(rng.random() * validPositions.length)]

        centerX = randomPosition.x
        centerZ = randomPosition.z

        validPosition = true

        for (const patch of createdPatches) {
          const dx = patch.x - centerX
          const dz = patch.z - centerZ

          const dist = Math.sqrt(dx * dx + dz * dz)

          if (dist < minDistance) {
            validPosition = false
            break
          }
        }

        tries++
      }

      if (!validPosition) {
        continue
      }

      createdPatches.push({
        x: centerX,
        z: centerZ,
      })

      const radius =
        biomeData.grass.minPatchSize +
        Math.floor(
          rng.random() *
            (biomeData.grass.maxPatchSize - biomeData.grass.minPatchSize),
        )

      const bladeTotal = radius * radius * 15

      const baseHeight =
        biomeData.grass.minHeight +
        rng.random() * (biomeData.grass.maxHeight - biomeData.grass.minHeight)

      for (let j = 0; j < bladeTotal; j++) {
        if (bladeIndex >= maxBlades) {
          break
        }

        const angle = rng.random() * Math.PI * 2
        const distance = Math.sqrt(rng.random()) * radius

        const x = centerX + Math.cos(angle) * distance
        const z = centerZ + Math.sin(angle) * distance

        if (x < 0 || z < 0 || x >= this.size.width || z >= this.size.width) {
          continue
        }

        const groundHeight = this.getSurfaceHeight(x, z)

        if (groundHeight <= this.params.terrain.waterOffset + 1) {
          continue
        }

        const tiltX = (rng.random() - 0.5) * 0.15
        const tiltZ = (rng.random() - 0.5) * 0.15

        const height = baseHeight * (0.7 + rng.random() * 0.4)

        const width = 0.7 + rng.random() * 0.5

        const position = new Vector3(x, groundHeight - height / 4, z)

        const quaternion = new Quaternion().setFromEuler(
          new Euler(tiltX, 0, tiltZ),
        )

        const scale = new Vector3(width, height, 1)

        matrix.compose(position, quaternion, scale)

        grassMesh.setMatrixAt(bladeIndex, matrix)

        bladeIndex++
      }
    }

    grassMesh.count = bladeIndex
    grassMesh.instanceMatrix.needsUpdate = true
    grassMesh.userData.ignoreRaycast = true

    this.add(grassMesh)
  }

  /*
   * =========================================================
   * TREES
   * =========================================================
   */

  generateTreeMeshes(rng, biome) {
    const biomeData = this.getBiomeData(biome)
    const validPositions = this.getBiomePositions(biome, true)

    if (validPositions.length === 0) {
      return
    }

    const trunkGeometry = new CylinderGeometry(0.3, 0.5, 4, 6)
    const leavesGeometry = new IcosahedronGeometry(0.7, 0)

    const trunksMesh = new InstancedMesh(
      trunkGeometry,
      biome === 'Jungle'
        ? blocks.jungleTree.material
        : biome === 'Forest'
          ? blocks.tree.material
          : blocks.cactus.material[0],
      1000,
    )

    const leavesMesh = new InstancedMesh(
      leavesGeometry,
      biome === 'Jungle'
        ? blocks.jungleLeaves.material
        : blocks.leaves.material,
      20000,
    )

    trunksMesh.castShadow = true
    trunksMesh.receiveShadow = true
    trunksMesh.name = 'trunks'

    leavesMesh.castShadow = true
    leavesMesh.receiveShadow = true
    leavesMesh.name = 'leaves'

    const matrix = new Matrix4()

    let trunkCount = 0
    let leavesCount = 0

    const treeCount = Math.min(
      Math.floor(validPositions.length * biomeData.trees.frequency),
      1000,
    )

    for (let i = 0; i < treeCount; i++) {
      const randomPosition =
        validPositions[Math.floor(rng.random() * validPositions.length)]

      const { x, z, groundHeight } = randomPosition

      const minH = biomeData.trees.trunk.minHeight
      const maxH = biomeData.trees.trunk.maxHeight

      const trunkHeight = Math.round(minH + (maxH - minH) * rng.random())

      matrix.identity()
      matrix.makeScale(1, trunkHeight / 4, 1)
      matrix.setPosition(x, groundHeight - 1 + trunkHeight / 2, z)

      trunksMesh.setMatrixAt(trunkCount, matrix)

      this.setObj(x, z, {
        name: 'tree',
        instanceId: trunkCount,
        mesh: trunksMesh,
        position: new Vector3(
          x + this.position.x,
          groundHeight,
          z + this.position.z,
        ),
      })

      trunkCount++

      if (biome !== 'Desert') {
        leavesCount = this.generateTreeCanopy(
          biomeData,
          matrix,
          leavesMesh,
          leavesCount,
          x,
          groundHeight + trunkHeight,
          z,
          rng,
          20000,
        )
      }

      const collider = this.rapier.ColliderDesc.cylinder(trunkHeight / 2, 0.4)
      collider.setFriction(0)
      collider.setRestitution(0)

      const body = this.physicsWorld.createRigidBody(
        this.rapier.RigidBodyDesc.fixed().setTranslation(
          x + this.position.x,
          groundHeight + trunkHeight / 2 + this.position.y,
          z + this.position.z,
        ),
      )

      this.physicsWorld.createCollider(collider, body)

      this.physicsBodies.push(body)
      this.physicsColliders.push(collider)
    }

    trunksMesh.count = trunkCount
    trunksMesh.instanceMatrix.needsUpdate = true

    leavesMesh.count = leavesCount
    leavesMesh.instanceMatrix.needsUpdate = true

    this.add(trunksMesh)

    if (biome !== 'Desert') {
      this.add(leavesMesh)
    }
  }

  generateTreeCanopy(
    biomeData,
    matrix,
    leavesMesh,
    leavesCount,
    centerX,
    centerY,
    centerZ,
    rng,
    maxLeaves,
  ) {
    const minR = biomeData.trees.canopy.minRadius
    const maxR = biomeData.trees.canopy.maxRadius

    const radius = Math.round(minR + (maxR - minR) * rng.random())

    for (let x = -radius; x <= radius; x++) {
      for (let y = -radius; y <= radius; y++) {
        for (let z = -radius; z <= radius; z++) {
          if (x * x + y * y + z * z > radius * radius) {
            continue
          }

          if (
            rng.random() < biomeData.trees.canopy.density &&
            leavesCount < maxLeaves
          ) {
            matrix.identity()

            matrix.setPosition(centerX + x, centerY + y, centerZ + z)

            leavesMesh.setMatrixAt(leavesCount, matrix)

            leavesCount++
          }
        }
      }
    }

    return leavesCount
  }

  /*
   * =========================================================
   * ROCKS
   * =========================================================
   */

  generateRockMeshes(rng, biome) {
    const biomeData = this.getBiomeData(biome)

    const validPositions = this.getBiomePositions(biome)

    if (validPositions.length === 0) {
      return
    }

    /*
     * BASE GEOMETRY
     */
    const geometry = new DodecahedronGeometry(1, 0)

    /*
     * ROCK MESH
     */
    const mesh = new InstancedMesh(
      geometry,
      blocks.stone.material,
      // new MeshBasicMaterial({
      //   color: 0xff0000,
      //   wireframe: true,
      // }),
      biomeData.rocks.maxCount,
    )

    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.name = 'rock'

    /*
     * DEBUG COLLIDER
     */
    const debugMesh = new InstancedMesh(
      geometry,
      new MeshBasicMaterial({
        color: 0x00ff00,
        wireframe: true,
      }),
      biomeData.rocks.maxCount,
    )

    /*
     * HELPERS
     */
    const matrix = new Matrix4()

    const quaternion = new Quaternion()
    const euler = new Euler()

    const visualScale = new Vector3()
    const colliderScale = new Vector3()

    let count = 0

    const totalRocks = Math.min(
      Math.floor(validPositions.length * biomeData.rocks.frequency),
      biomeData.rocks.maxCount,
    )

    /*
     * BASE VERTICES
     */
    const baseVertices = geometry.attributes.position.array

    for (let i = 0; i < totalRocks; i++) {
      const randomPosition =
        validPositions[Math.floor(rng.random() * validPositions.length)]

      const { x, z, groundHeight } = randomPosition

      /*
       * SIZE
       */
      const size =
        biomeData.rocks.minSize +
        rng.random() * (biomeData.rocks.maxSize - biomeData.rocks.minSize)

      /*
       * ROTATION
       */
      euler.set(
        rng.random() * Math.PI,
        rng.random() * Math.PI,
        rng.random() * Math.PI,
      )

      quaternion.setFromEuler(euler)

      /*
       * VISUAL SCALE
       */
      visualScale.set(
        size * (0.8 + rng.random() * 0.4),
        size * (0.6 + rng.random() * 0.8),
        size * (0.8 + rng.random() * 0.4),
      )

      /*
       * COLLIDER SCALE
       */
      // colliderScale.copy(visualScale).multiplyScalar(0.95)
      colliderScale.copy(visualScale)

      /*
       * VISUAL ROCK
       */
      matrix.compose(new Vector3(x, groundHeight, z), quaternion, visualScale)

      mesh.setMatrixAt(count, matrix)

      /*
       * DEBUG COLLIDER
       */
      matrix.compose(new Vector3(x, groundHeight, z), quaternion, colliderScale)

      debugMesh.setMatrixAt(count, matrix)

      /*
       * COLLIDER VERTICES ESCALADOS
       */
      const scaledVertices = new Float32Array(baseVertices.length)

      for (let v = 0; v < baseVertices.length; v += 3) {
        scaledVertices[v] = baseVertices[v] * colliderScale.x
        scaledVertices[v + 1] = baseVertices[v + 1] * colliderScale.y
        scaledVertices[v + 2] = baseVertices[v + 2] * colliderScale.z
      }

      /*
       * CONVEX HULL COLLIDER
       */
      const colliderDesc = this.rapier.ColliderDesc.convexHull(scaledVertices)

      if (!colliderDesc) {
        continue
      }

      colliderDesc.setFriction(1).setRestitution(0).setTranslation(0, 0, 0)

      /*
       * BODY
       */
      const body = this.physicsWorld.createRigidBody(
        this.rapier.RigidBodyDesc.fixed().setTranslation(
          x + this.position.x,
          groundHeight + this.position.y,
          z + this.position.z,
        ),
      )

      /*
       * APPLY ROTATION
       */
      body.setRotation(quaternion, true)

      this.physicsWorld.createCollider(colliderDesc, body)

      this.physicsBodies.push(body)
      this.physicsColliders.push(colliderDesc)

      /*
       * MAP DATA
       */
      this.setObj(x, z, {
        name: 'rock',
        instanceId: count,
        mesh,
        position: new Vector3(
          x + this.position.x,
          groundHeight,
          z + this.position.z,
        ),
      })

      count++
    }

    /*
     * FINALIZE
     */
    mesh.count = count
    mesh.instanceMatrix.needsUpdate = true

    debugMesh.count = count
    debugMesh.instanceMatrix.needsUpdate = true

    this.add(mesh)

    /*
     * DEBUG
     */
    // this.add(debugMesh)
  }

  generateRockThrowMeshes(rng, biome) {
    const biomeData = this.getBiomeData(biome)
    const validPositions = this.getBiomePositions(biome)

    if (validPositions.length === 0) {
      return
    }

    const geometry = items.rock.geometry

    const mesh = new InstancedMesh(
      geometry,
      items.rock.material,
      biomeData.rocks.maxCount,
    )

    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.name = 'rockThrow'

    // mesh.userData.resource

    if (!mesh.userData.resources) {
      mesh.userData.resources = []
    }

    /*
     * HELPERS
     */
    const matrix = new Matrix4()

    const quaternion = new Quaternion()
    const euler = new Euler()

    const visualScale = new Vector3()

    let count = 0

    const totalRocks = Math.min(
      Math.floor(validPositions.length * (biomeData.rocks.frequency * 3)),
      biomeData.rocks.maxCount,
    )

    for (let i = 0; i < totalRocks; i++) {
      const randomPosition =
        validPositions[Math.floor(rng.random() * validPositions.length)]

      const { x, z, groundHeight } = randomPosition
      const size = 1

      /*
       * ROTATION
       */
      euler.set(
        rng.random() * Math.PI,
        rng.random() * Math.PI,
        rng.random() * Math.PI,
      )

      quaternion.setFromEuler(euler)

      /*
       * VISUAL SCALE
       */
      visualScale.set(size * 1.2, size * 0.8, size * 1.1)

      /*
       * VISUAL ROCK
       */
      matrix.compose(new Vector3(x, groundHeight, z), quaternion, visualScale)
      mesh.setMatrixAt(count, matrix)

      const obj = {
        name: 'rockThrow',
        type: 'rock',
        chunkId: this.chunkId,
        instanceId: count,
        mesh,
        position: new Vector3(
          x + this.position.x,
          groundHeight,
          z + this.position.z,
        ),
      }

      mesh.userData.resources.push(obj)

      /*
       * MAP DATA
       */
      this.setObj(x, z, obj)

      this.resources.push(obj)

      count++
    }

    /*
     * FINALIZE
     */
    mesh.count = count
    mesh.instanceMatrix.needsUpdate = true

    this.add(mesh)
  }

  generateFruitMeshes(rng, biome) {
    const biomeData = this.getBiomeData(biome)
    const validPositions = this.getBiomePositions(biome)

    if (validPositions.length === 0) {
      return
    }

    const geometry = items.fruit.geometry

    const mesh = new InstancedMesh(
      geometry,
      items.fruit.material,
      biomeData.rocks.maxCount,
    )

    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.name = 'rockThrow'

    // mesh.userData.resource

    if (!mesh.userData.resources) {
      mesh.userData.resources = []
    }

    /*
     * HELPERS
     */
    const matrix = new Matrix4()

    const quaternion = new Quaternion()
    const euler = new Euler()

    const visualScale = new Vector3()

    let count = 0

    const totalRocks = Math.min(
      Math.floor(validPositions.length * (biomeData.rocks.frequency * 3)),
      biomeData.rocks.maxCount,
    )

    for (let i = 0; i < totalRocks; i++) {
      const randomPosition =
        validPositions[Math.floor(rng.random() * validPositions.length)]

      const { x, z, groundHeight } = randomPosition
      const size = 1

      /*
       * ROTATION
       */
      euler.set(
        rng.random() * Math.PI,
        rng.random() * Math.PI,
        rng.random() * Math.PI,
      )

      quaternion.setFromEuler(euler)

      /*
       * VISUAL SCALE
       */
      visualScale.set(size * 1.2, size * 0.8, size * 1.1)

      /*
       * VISUAL ROCK
       */
      matrix.compose(new Vector3(x, groundHeight, z), quaternion, visualScale)
      mesh.setMatrixAt(count, matrix)

      const obj = {
        name: 'fruit',
        type: 'fruit',
        chunkId: this.chunkId,
        instanceId: count,
        mesh,
        position: new Vector3(
          x + this.position.x,
          groundHeight,
          z + this.position.z,
        ),
      }

      mesh.userData.resources.push(obj)

      /*
       * MAP DATA
       */
      this.setObj(x, z, obj)

      this.resources.push(obj)

      count++
    }

    /*
     * FINALIZE
     */
    mesh.count = count
    mesh.instanceMatrix.needsUpdate = true

    this.add(mesh)
  }

  generateMontainMeshes(rng, biome) {
    const biomeData = this.getBiomeData(biome)

    const validPositions = this.getBiomePositions(biome)

    if (validPositions.length === 0) {
      return
    }

    const geometry = new DodecahedronGeometry(1, 0)

    const mesh = new InstancedMesh(
      geometry,
      blocks.stone.material,
      biomeData.rocks.maxCount,
    )

    mesh.castShadow = true
    mesh.receiveShadow = true

    const matrix = new Matrix4()

    const quaternion = new Quaternion()
    const euler = new Euler()
    const scale = new Vector3()

    let count = 0

    const totalRocks = 1
    // const totalRocks = Math.min(
    //   Math.floor(validPositions.length * biomeData.rocks.frequency),
    //   biomeData.rocks.maxCount,
    // )

    for (let i = 0; i < totalRocks; i++) {
      const randomPosition =
        validPositions[Math.floor(rng.random() * validPositions.length)]

      const { x, z, groundHeight } = randomPosition

      const size = 10
      // const size =
      // biomeData.rocks.minSize +
      // rng.random() * (biomeData.rocks.maxSize - biomeData.rocks.minSize)

      euler.set(
        rng.random() * Math.PI,
        rng.random() * Math.PI,
        rng.random() * Math.PI,
      )

      quaternion.setFromEuler(euler)

      scale.set(
        size * (0.8 + rng.random() * 0.4),
        size * (0.6 + rng.random() * 0.8),
        size * (0.8 + rng.random() * 0.4),
      )

      matrix.compose(new Vector3(x, groundHeight, z), quaternion, scale)

      mesh.setMatrixAt(count, matrix)

      count++
      this.setObj(x, z, 'montain')

      const collider = this.rapier.ColliderDesc.ball(size)

      const body = this.physicsWorld.createRigidBody(
        this.rapier.RigidBodyDesc.fixed().setTranslation(
          x + this.position.x,
          groundHeight + this.position.y,
          z + this.position.z,
        ),
      )

      this.physicsWorld.createCollider(collider, body)

      this.physicsBodies.push(body)
      this.physicsColliders.push(collider)
    }

    mesh.count = count
    mesh.instanceMatrix.needsUpdate = true

    this.add(mesh)
  }

  /*
   * =========================================================
   * CLOUDS
   * =========================================================
   */

  generateCloudsMeshes(rng) {
    const simplex = new SimplexNoise(rng)

    const geometry = new IcosahedronGeometry(0.7, 0)

    const mesh = new InstancedMesh(
      geometry,
      blocks.cloud.material,
      this.size.width * this.size.width,
    )

    const matrix = new Matrix4()

    let count = 0

    for (let x = 0; x < this.size.width; x++) {
      for (let z = 0; z < this.size.width; z++) {
        const value =
          (simplex.noise(
            (this.position.x + x) / this.params.clouds.scale,
            (this.position.z + z) / this.params.clouds.scale,
          ) +
            1) *
          0.5

        if (value < this.params.clouds.density) {
          matrix.makeRotationX(-Math.PI / 2)

          matrix.setPosition(x, this.size.height - 1, z)

          mesh.setMatrixAt(count, matrix)

          count++
        }
      }
    }

    mesh.count = count

    this.add(mesh)
  }

  /*
   * =========================================================
   * WATER
   * =========================================================
   */

  generateWaterOld() {
    const material = new MeshLambertMaterial({
      color: 0x2d6cdf,
      transparent: true,
      opacity: 0.8,
      side: DoubleSide,
    })

    const mesh = new Mesh(new PlaneGeometry(), material)
    mesh.name = 'water'

    mesh.rotateX(-Math.PI / 2)

    mesh.position.set(
      this.size.width / 2,
      this.params.terrain.waterOffset - 0.05,
      this.size.width / 2,
    )

    mesh.scale.set(this.size.width, this.size.width, 1)

    this.add(mesh)
  }

  animateWater(delta) {
    this.water.material.uniforms.time.value += delta
  }

  generateWater() {
    this.generateWaterOld()
    const waterGeometry = new PlaneGeometry(this.size.width, this.size.width)

    const waterNormals = blocks.water.texture

    const water = new Water(waterGeometry, {
      textureWidth: 512,
      textureHeight: 512,
      waterNormals,
      sunDirection: new Vector3(),
      sunColor: 0xffffff,
      waterColor: 0x2d6cdf,
      distortionScale: 1.5,
      fog: false,
    })

    // water.material.uniforms.sunDirection.value = new Vector3(0, 1, 0)
    // water.material.side = DoubleSide
    // water.material.transparent = true
    // water.material.depthWrite = false

    water.rotation.x = -Math.PI / 2

    water.position.set(
      this.size.width / 2,
      this.params.terrain.waterOffset + 0.05,
      this.size.width / 2,
    )

    this.water = water
    this.add(water)
  }

  /*
   * =========================================================
   * HELPERS
   * =========================================================
   */

  setupGrassAnimation() {
    const material = blocks.bush.material

    if (material.userData.hasWind) {
      return
    }

    material.userData.hasWind = true

    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 }

      material.userData.shader = shader

      shader.vertexShader =
        `
    uniform float uTime;
  ` + shader.vertexShader

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    vec3 transformed = position;

    /*
     * WIND
     */

    float waveX =
      sin((instanceMatrix[3].x * 0.35) + uTime * 1.5);

    float waveZ =
      cos((instanceMatrix[3].z * 0.35) + uTime * 1.2);

    float wind = (waveX + waveZ) * 0.08;

    transformed.x += wind * uv.y;
    transformed.z += wind * 0.5 * uv.y;

    /*
     * BILLBOARD
     */

    vec3 instancePosition = vec3(
      instanceMatrix[3].x,
      instanceMatrix[3].y,
      instanceMatrix[3].z
    );

    vec3 cameraRight = vec3(
      modelViewMatrix[0][0],
      modelViewMatrix[1][0],
      modelViewMatrix[2][0]
    );

    vec3 cameraUp = vec3(0.0, 1.0, 0.0);

    transformed =
      cameraRight * transformed.x +
      cameraUp * transformed.y;
    `,
      )
    }
  }

  setupGrassAnimationA() {
    const material = blocks.bush.material

    if (material.userData.hasWind) {
      return
    }

    material.userData.hasWind = true

    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 }

      shader.vertexShader =
        `
        uniform float uTime;
      ` + shader.vertexShader

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>

        float waveX =
          sin((instanceMatrix[3].x * 0.35) + uTime * 1.5);

        float waveZ =
          cos((instanceMatrix[3].z * 0.35) + uTime * 1.2);

        float wind = (waveX + waveZ) * 0.08;

        transformed.x += wind * uv.y;
        transformed.z += wind * 0.5 * uv.y;
      `,
      )

      material.userData.shader = shader
    }
  }

  getBiomePositions(biome, ignoreWater = false) {
    const positions = []

    for (let x = 0; x < this.size.width; x++) {
      for (let z = 0; z < this.size.width; z++) {
        const terrainBiome = this.getTerrainBiome(x, z)

        if (terrainBiome !== biome) {
          continue
        }

        const groundHeight = this.getSurfaceHeight(x, z)
        const obj = this.getObj(x, z)

        if (
          (ignoreWater && groundHeight <= this.params.terrain.waterOffset) ||
          obj
        ) {
          continue
        }

        positions.push({
          x,
          z,
          groundHeight,
        })
      }
    }

    return positions
  }

  getSurfaceHeight(x, z) {
    const x0 = Math.floor(x)
    const z0 = Math.floor(z)

    const x1 = Math.min(x0 + 1, this.size.width - 1)
    const z1 = Math.min(z0 + 1, this.size.width - 1)

    const h00 = this.getTerrainHeight(x0, z0)
    const h10 = this.getTerrainHeight(x1, z0)
    const h01 = this.getTerrainHeight(x0, z1)
    const h11 = this.getTerrainHeight(x1, z1)

    const tx = x - x0
    const tz = z - z0

    const h0 = h00 * (1 - tx) + h10 * tx
    const h1 = h01 * (1 - tx) + h11 * tx

    return h0 * (1 - tz) + h1 * tz
  }

  getTerrainHeight(x, z) {
    x = Math.max(0, Math.min(this.size.width - 1, x))
    z = Math.max(0, Math.min(this.size.width - 1, z))

    return this.terrainMap[x][z].height ?? 0
  }

  getTerrainBiome(x, z) {
    x = Math.max(0, Math.min(this.size.width - 1, x))
    z = Math.max(0, Math.min(this.size.width - 1, z))

    return this.terrainMap[x][z].biome ?? null
  }

  setObj(x, z, obj) {
    x = Math.max(0, Math.min(this.size.width - 1, x))
    z = Math.max(0, Math.min(this.size.width - 1, z))

    this.terrainMap[x][z].obj = obj
  }

  getObj(x, z) {
    x = Math.max(0, Math.min(this.size.width - 1, x))
    z = Math.max(0, Math.min(this.size.width - 1, z))

    return this.terrainMap[x][z].obj ?? null
  }

  getBiomeData(biome) {
    return this.params.biomes.biomeSettings[biome] ?? null
  }

  disposeInstances() {
    /*
     * NPCS
     */
    this.entities.forEach((entity) => {
      entity.destroy()
    })

    this.entities = []

    /*
     * REMOVE PHYSICS
     */
    this.physicsColliders.forEach((collider) => {
      this.physicsWorld.removeCollider(collider, true)
    })

    this.physicsBodies.forEach((body) => {
      this.physicsWorld.removeRigidBody(body)
    })

    this.physicsColliders = []
    this.physicsBodies = []

    /*
     * DISPOSE THREE
     */
    this.traverse((obj) => {
      if (obj.geometry) {
        obj.geometry.dispose()
      }

      if (obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose())
        } else {
          obj.material.dispose()
        }
      }
    })

    this.clear()
  }
}

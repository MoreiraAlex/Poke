/**
 * Configurações ajustáveis do jogo.
 * Este arquivo contém todas as constantes que podem ser ajustadas para equilibrar o jogo.
 */
export const GAME_CONFIG = {
  WORLD: {
    SEED: 0,
  },
  TERRAIN: {
    SCALE: 100,
    MAGNITUDE: 4,
    WATER_OFFSET: 24,
    CHUNK_SIZE: { width: 32, height: 64 },
    DRAW_DISTANCE: 1,
  },
  BIOMES: {
    SCALE: 1000,
    VARIATION: {
      AMPLITUDE: 0.1,
      SCALE: 100,
    },
    TRANSITIONS: {
      OCEAN_TO_JUNGLE: 0.26,
      JUNGLE_TO_FOREST: 0.32,
      FOREST_TO_DESERT: 0.68,
      DESERT_TO_MOUNTAIN: 0.74,
      MOUNTAIN_TO_SNOW: 0.8,
      SNOW_TO_OCEAN: 1,
    },
    BIOME_SETTINGS: {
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
  CLOUDS: {
    SCALE: 20,
    DENSITY: 0.3,
  },
  CHARACTER: {
    WALK_SPEED: 3,
    RUN_SPEED: 12,
    DASH_SPEED: 0, // Will be set from asset config
    DASH_STAMINA_COST: 20,
    DASH_DURATION: 0.5,
  },
  COMBAT: {
    ROCK_DAMAGE: 45,
    ROCK_STAMINA_COST: 2,
    FRUIT_HEAL_VALUE: 0.75, // 75% of max HP
    FRUIT_STAMINA_COST: 2,
  },
};
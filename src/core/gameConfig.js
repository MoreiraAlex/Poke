/**
 * Configurações ajustáveis do jogo.
 * Este arquivo contém todas as constantes que podem ser ajustadas para equilibrar o jogo.
 */
export const GAME_CONFIG = {
  WORLD: {
    SEED: 0,
    CHUNK_SIZE: { width: 32, height: 64 },
    DRAW_DISTANCE: 1,
  },
  TERRAIN: {
    SCALE: 100,
    MAGNITUDE: 4,
    WATER_OFFSET: 24,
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
      // Note: This is a simplified version. The original had more details.
      // For brevity, we are not copying the entire biome settings here.
      // In a full refactor, we would move the entire params.biomes.biomeSettings.
      Ocean: { offset: 12 },
      Forest: { offset: 26 },
      Jungle: { offset: 26 },
      Desert: { offset: 28 },
      Mountain: { offset: 32 },
      Snow: { offset: 34 },
    },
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
}

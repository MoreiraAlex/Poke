import {
  DodecahedronGeometry,
  MeshStandardMaterial,
  SphereGeometry,
} from 'three'

export const items = {
  rock: {
    id: 0,
    name: 'rock',
    use: {
      type: 'throw',
      target: 'enemy',
    },
    effect: {
      type: 'damage',
      value: 45,
      cost: 2,
    },
    sprite: '/Poke/sprites/rock.png',
    geometry: new DodecahedronGeometry(0.1, 0),
    material: new MeshStandardMaterial({ color: 0x777777 }),
    particle: {
      geometry: new DodecahedronGeometry(0.1, 0),
      material: new MeshStandardMaterial({ color: 0x777777 }),
    },
  },
  fruit: {
    id: 1,
    name: 'fruit',
    use: {
      type: 'throw',
      target: ['trainer', 'pokemon'],
    },

    effect: {
      type: 'heal',
      value: 0.75,
      cost: 2,
    },
    sprite: '/Poke/sprites/fruit.png',
    geometry: new SphereGeometry(0.08),
    material: new MeshStandardMaterial({ color: 0xff0000 }),
    particle: {
      geometry: new SphereGeometry(0.12, 8, 8),
      material: new MeshStandardMaterial({
        color: 0x66ff66,
        emissive: 0x00ff66,
        emissiveIntensity: 3,
      }),
    },
  },

  // pokeball: {
  //   id: 2,
  //   name: 'pokeball',

  //   use: {
  //     type: 'throw',
  //     target: 'wildPokemon',
  //   },

  //   effect: {
  //     type: 'capture',
  //     rate: 1,
  //   },

  //   potion: {
  //     id: 3,
  //     name: 'potion',

  //     use: {
  //       type: 'consume',
  //       target: ['trainer', 'pokemon'],
  //     },

  //     effect: {
  //       type: 'heal',
  //       value: 50,
  //     },
  //   },

  //   tmFlamethrower: {
  //     id: 4,

  //     use: {
  //       type: 'apply',
  //       target: 'pokemon',
  //     },

  //     effect: {
  //       type: 'learnMove',
  //       move: 'flamethrower',
  //     },
  //   },
  //   fireStone: {
  //     id: 5,

  //     use: {
  //       type: 'apply',
  //       target: 'pokemon',
  //     },

  //     effect: {
  //       type: 'evolve',
  //       pokemon: ['growlithe', 'vulpix'],
  //     },
  //   },
  // },
}

import { trait } from 'koota';

export const InputState = trait({
  move: { x: 0, z: 0 },
  actions: {
    dash: false,
    run: false,
    attack: false,
  },
});
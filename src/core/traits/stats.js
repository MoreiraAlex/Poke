import { trait } from 'koota';

export const Stats = trait({
  hp: { current: 100, max: 100 },
  stamina: { current: 100, max: 100 },
  // We can add more stats as needed
});
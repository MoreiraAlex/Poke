import { Stats } from '../traits/stats.js';

/**
 * Aplica dano a uma entidade.
 * Esta ação é pura e recebe o mundo, a entidade e o valor do dano.
 * Ela modifica diretamente o trait Stats da entidade.
 * @param {Object} world - O mundo Koota
 * @param {Object} entity - A entidade alvo (deve ter o trait Stats)
 * @param {number> damage - O valor do dano a ser aplicado
 */
export function applyDamage(world, entity, damage) {
  const stats = entity.get(Stats);
  if (!stats) {
    console.warn('Entity does not have Stats trait');
    return;
  }

  // Calculate new HP, not going below 0
  const newHp = Math.max(0, stats.hp.current - damage);
  // We are going to set the trait. Note: in Koota, we use entity.set to modify a trait.
  entity.set(Stats, { ...stats, hp: { ...stats.hp, current: newHp } });
}
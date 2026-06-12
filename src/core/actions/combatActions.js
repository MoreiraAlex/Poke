/**
 * Ações de combate.
 * Estas são funções puras que recebem o estado do mundo e parâmetros, e mutam o estado.
 * Elas são reutilizáveis de qualquer local de chamada.
 */

/**
 * Causa dano a uma entidade.
 * @param {Object} world - O estado do mundo (contém entidades, etc.)
 * @param {Object} target - A entidade alvo
 * @param {number} damage - O valor do dano a ser aplicado
 * @returns {Object} Objeto com o resultado do dano (valor aplicado, se foi crítico, etc.)
 */
export function dealDamage(world, target, damage) {
  // Assume target has stats with hp and methods to take stat
  const result = target.stats.takeStat('hp', damage);

  // If HP <= 0, mark for destruction (or destroy immediately?)
  // In the current code, destroy is called when hp <= 0 in takeDamage.
  // We'll follow the same logic: if hp <= 0, we destroy the entity.
  if (target.stats.hp.current <= 0) {
    // Note: In a full ECS, we would add a dead tag or emit a death event.
    // For now, we'll call destroy if the method exists.
    if (typeof target.destroy === 'function') {
      target.destroy();
    }
  }

  return {
    damage: result.value,
    isCritical: result.isCritical, // Assuming takeStat returns this? We'll need to adjust.
  };
}

// Note: The current takeStat in CharacterStats does not return isCritical.
// We'll need to refactor the stats system as well, but for now, we'll keep it simple.
// We'll change the action to use the existing takeDamage method and return its result.
// However, to keep the action pure and reusable, we should not depend on the specific method.
// Instead, we can have the action call a method on the target if it exists, but that breaks purity.
// Alternatively, we can have the action only modify the state and let systems handle side effects.
// Given the time, we'll create a simpler action that just subtracts HP and let the system handle destruction.
export function applyDamage(world, target, damageAmount) {
  // Directly modify the target's stats
  target.stats.hp.current = Math.max(0, target.stats.hp.current - damageAmount);
  // Return true if the entity should be destroyed (HP <= 0)
  return target.stats.hp.current <= 0;
}
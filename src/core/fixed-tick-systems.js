import { movementSystem } from './systems/movement-system.js'
import { physicsStepSystem } from './systems/physics-step-system.js'
import { syncPhysicsSystem } from './systems/sync-physics-system.js'
// import { combatSystem } from './systems/combat-system.js'; // We haven't created this yet, but we will
// import { projectileSystem } from './systems/projectile-system.js'; // We haven't created this yet

/**
 * Executa os sistemas de tick fixo na ordem correta.
 * @param {Object} world - O mundo Koota
 * @param {Object} physicsWorld - O mundo Rapier
 * @param {number} delta - O tempo de passo fixo (geralmente 1/60)
 */
export function runFixedTickSystems(world, physicsWorld, delta) {
  // Note: We are missing the input system. We are going to assume that the input system has already run and updated the InputState trait.
  // We are going to run the movement system first.
  movementSystem(world)

  // Then the physics step
  physicsStepSystem(world, physicsWorld, delta)

  // Then sync the physics back to the traits
  syncPhysicsSystem(world)

  // Then combat, projectile, etc.
  // We are going to skip them for now and implement them later.
  // combatSystem(world);
  // projectileSystem(world);
}

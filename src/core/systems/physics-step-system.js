import RAPIER from '@dimforge/rapier3d-compat';

/**
 * Sistema de passo de física.
 * Avança o mundo Rapier e aplica a velocidade desejada aos corpos rígidos.
 * @param {Object} world - O mundo Koota
 * @param {Object} physicsWorld - O mundo Rapier
 * @param {number} delta - O tempo de passo fixo (geralmente 1/60)
 */
export function physicsStepSystem(world, physicsWorld, delta) {
  // Aplicar a velocidade desejada aos corpos rígidos
  world.query('Velocity', 'RapierBodyRef').forEach(([velocity, bodyRef]) => {
    const body = bodyRef.body;
    // Definir a velocidade linear do corpo rígido
    body.setLinvel({ x: velocity.vx, y: velocity.vy, z: velocity.vz }, true);
  });

  // Avançar o mundo Rapier
  physicsWorld.step(delta);
}
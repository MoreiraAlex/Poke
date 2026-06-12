/**
 * Sistema de sincronização de física.
 * Copia a posição do corpo rígido Rapier de volta para o trait Position.
 * @param {Object} world - O mundo Koota
 */
export function syncPhysicsSystem(world) {
  world.query('Position', 'RapierBodyRef').forEach(([position, bodyRef]) => {
    const body = bodyRef.body;
    const pos = body.translation();
    position.x = pos.x;
    position.y = pos.y;
    position.z = pos.z;
  });
}
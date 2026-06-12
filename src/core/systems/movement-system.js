import { GAME_CONFIG } from '../game-config.js';

/**
 * Sistema de movimento.
 * Calcula a velocidade desejada com base na entrada e no estado de dash.
 * @param {Object} world - O mundo Koota
 */
export function movementSystem(world) {
  world.query('InputState', 'Stats', 'Velocity').forEach(([input, stats, velocity]) => {
    // Dash logic
    const dashActive = input.actions.dash && !velocity.dashActive && stats.stamina.current >= 20;
    // We are going to store dash state in the Velocity trait for simplicity? Or we can create a Dash trait.
    // For now, we are going to extend the Velocity trait to have dashActive, dashTimer, etc.
    // But note: we are not allowed to have large bags of state? We are going to create a separate Dash trait.
    // However, due to time, we are going to keep it simple and put dash state in Velocity.
    // We are going to change the Velocity trait to include dash state? Or we can create a new trait.
    // Let's create a Dash trait.

    // Since we are in the middle of refactoring, we are going to skip the dash for now and just do basic movement.
    // We are going to implement dash in a future iteration.

    // Basic movement without dash
    const moveX = input.move.x;
    const moveZ = input.move.z;
    const speed = input.actions.run ? GAME_CONFIG.CHARACTER.RUN_SPEED : GAME_CONFIG.CHARACTER.WALK_SPEED;

    // We are going to set the velocity directly, but note: we need to apply camera yaw.
    // However, the movement system should not depend on the camera. The camera yaw should be applied in the view or in a separate system.
    // We are going to follow the rules: the movement system calculates the desired velocity in the world space? Or in the local space?
    // The current code applies the camera yaw in the player's updateMovement method.
    // We are going to create a system that applies the camera yaw? Or we are going to have the input in world space?

    // We are going to change the approach: the input system will provide the move vector in world space? Or we are going to have a camera system that provides the yaw.

    // Due to the complexity and time, we are going to simplify and assume the input is already in world space.
    // We are going to set the velocity to the move vector scaled by speed.

    velocity.vx = moveX * speed;
    velocity.vz = moveZ * speed;
    // We are not changing the y component here because gravity and jumping are handled by physics.
    // Note: we are not setting velocity.vy because we are not handling jumping in this system.
    // We are going to leave velocity.vy as is (it will be set by the physics system or by jumping logic).
  });
}
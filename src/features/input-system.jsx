import { useEffect } from 'react';
import { getWorld } from '../core/world.js';

export default function InputSystem() {
  useEffect(() => {
    const world = getWorld();
    if (!world) {
      console.warn('World not initialized');
      return;
    }

    // Find the player entity (the one with IsPlayer trait)
    const playerEntity = world.getEntityByTrait('IsPlayer');
    if (!playerEntity) {
      console.warn('Player entity not found');
      return;
    }

    // Handle keyboard input
    const handleKeyDown = (event) => {
      switch (event.code) {
        case 'KeyW':
        case 'ArrowUp':
          playerEntity.get('InputState').move.z = -1;
          break;
        case 'KeyS':
        case 'ArrowDown':
          playerEntity.get('InputState').move.z = 1;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          playerEntity.get('InputState').move.x = -1;
          break;
        case 'KeyD':
        case 'ArrowRight':
          playerEntity.get('InputState').move.x = 1;
          break;
        case 'Space':
          playerEntity.get('InputState').actions.dash = true;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          playerEntity.get('InputState').actions.run = true;
          break;
        case 'MouseLeft':
        // Note: we are not handling mouse click for attack in this system
          break;
      }
    };

    const handleKeyUp = (event) => {
      switch (event.code) {
        case 'KeyW':
        case 'ArrowUp':
          if (playerEntity.get('InputState').move.z === -1) playerEntity.get('InputState').move.z = 0;
          break;
        case 'KeyS':
        case 'ArrowDown':
          if (playerEntity.get('InputState').move.z === 1) playerEntity.get('InputState').move.z = 0;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          if (playerEntity.get('InputState').move.x === -1) playerEntity.get('InputState').move.x = 0;
          break;
        case 'KeyD':
        case 'ArrowRight':
          if (playerEntity.get('InputState').move.x === 1) playerEntity.get('InputState').move.x = 0;
          break;
        case 'Space':
          playerEntity.get('InputState').actions.dash = false;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          playerEntity.get('InputState').actions.run = false;
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  return null;
}
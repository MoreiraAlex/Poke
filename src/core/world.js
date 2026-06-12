import { createWorld } from 'koota';
import RAPIER from '@dimforge/rapier3d-compat';
import { GAME_CONFIG } from './game-config.js';

// Initialize Rapier
export async function initPhysics() {
  await RAPIER.init();
  const gravity = { x: 0, y: -50, z: 0 }; // From the original main.js
  const physicsWorld = new RAPIER.World(gravity);
  physicsWorld.timestep = 1 / 60;
  return physicsWorld;
}

// Create the Koota world
export function createGameWorld() {
  return createWorld();
}

// Exported instances
let physicsWorldInstance = null;
let worldInstance = null;

// Initialize the game world
export async function initializeGame() {
  if (!physicsWorldInstance) {
    physicsWorldInstance = await initPhysics();
  }
  if (!worldInstance) {
    worldInstance = createGameWorld();
  }
  return { world: worldInstance, physicsWorld: physicsWorldInstance };
}

// Getters for the instances (for use in systems)
export function getPhysicsWorld() {
  return physicsWorldInstance;
}

export function getWorld() {
  return worldInstance;
}
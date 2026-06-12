import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { runFixedTickSystems } from '../core/fixed-tick-systems.js';
import { getWorld, getPhysicsWorld } from '../core/world.js';

export default function GameLoop() {
  const fixedTickTime = 1 / 60; // 60 Hz
  const accumulator = useRef(0);

  useEffect(() => {
    // We are going to ensure the world is initialized
    // The initialization is done in main.jsx, so we assume it's done.
    // But we can check and wait if needed.
    const world = getWorld();
    const physicsWorld = getPhysicsWorld();
    if (!world || !physicsWorld) {
      console.warn('World or physicsWorld not initialized yet');
    }
  }, []);

  useFrame((_, delta) => {
    const world = getWorld();
    const physicsWorld = getPhysicsWorld();
    if (!world || !physicsWorld) return;

    accumulator.current += delta;

    // Run fixed tick systems as many times as needed
    while (accumulator.current >= fixedTickTime) {
      accumulator.current -= fixedTickTime;
      runFixedTickSystems(world, physicsWorld, fixedTickTime);
    }

    // Variable tick systems go here (e.g., animation, visual effects)
    // We are going to skip them for now.
  });

  return null;
}
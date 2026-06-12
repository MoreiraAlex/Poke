import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas } from '@react-three/fiber';
import GameLoop from './features/game-loop.jsx';
import InputSystem from './features/input-system.jsx';
import RenderSystem from './features/render-system.jsx';
import { initializeGame, getWorld } from './core/world.js';
import { Position } from './core/traits/position.js';
import { IsPlayer } from './core/traits/is-player.js';
import { Velocity } from './core/traits/velocity.js';
import { RapierBodyRef } from './core/traits/rapier-body-ref.js';
import { Stats } from './core/traits/stats.js';
import { GAME_CONFIG } from './core/game-config.js';
import RAPIER from '@dimforge/rapier3d-compat';

function App() {
  useEffect(() => {
    initializeGame().then(() => {
      console.log('Game initialized');
      const world = getWorld();
      if (world) {
        // Create a test entity (the player)
        const entity = world.createEntity();
        entity.add(Position, { x: 0, y: 2, z: 0 }); // Start a bit above the ground
        entity.add(Velocity, { vx: 0, vy: 0, vz: 0 });
        entity.add(IsPlayer, {});
        entity.add(Stats, {
          hp: { current: 100, max: 100 },
          stamina: { current: 100, max: 100 },
        });
        // For physics, we need to add a RapierBodyRef and create a physics body
        // We'll do that in a physics system, but for now we just want to render something.
        // We'll leave the physics body creation to a system, but we need the Ref trait for the physics system to work.
        entity.add(RapierBodyRef, { body: null }); // The physics system will set the body
        // We'll create a simple physics body for the entity in a system, but for now we just want to see it.
        // We'll skip physics for now and just render the entity.
        // We'll set the position via the Position trait and the render system will pick it up.
      }
    });
  }, []);

  return (
    <Canvas
      camera={{ position: [0, 10, 20], fov: 75 }}
      style={{ height: '100vh', width: '100vw' }}
    >
      <ambientLight intensity={0.4} />
      <directionalLight intensity={2} position={[10, 10, 5]} />
      {/* The GameLoop component will run the core systems */}
      <GameLoop />
      {/* The InputSystem component will handle keyboard input and update the world */}
      <InputSystem />
      {/* The RenderSystem component will render entities with Position */}
      <RenderSystem />
    </Canvas>
  );
}

// Create a root container and render the App
let rootElement = document.getElementById('root');
if (!rootElement) {
  // If there's no root element, create one
  rootElement = document.createElement('div');
  rootElement.id = 'root';
  document.body.appendChild(rootElement);
}

const root = createRoot(rootElement);
root.render(<App />);
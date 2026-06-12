import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas } from '@react-three/fiber';
import GameLoop from './features/game-loop.jsx';
import InputSystem from './features/input-system.jsx';
import { initializeGame } from './core/world.js';
import { AmbientLight, DirectionalLight } from 'three';

function App() {
  useEffect(() => {
    initializeGame().then(() => {
      console.log('Game initialized');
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
    </Canvas>
  );
}

// Create a root container and render the App
const rootElement = document.getElementById('root');
if (!rootElement) {
  // If there's no root element, create one
  const rootDiv = document.createElement('div');
  rootDiv.id = 'root';
  document.body.appendChild(rootDiv);
}

const root = createRoot(rootDiv);
root.render(<App />);
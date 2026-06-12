import { useEffect, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getWorld } from '../core/world.js';
import { Position } from '../core/traits/position.js';

export default function RenderSystem() {
  const { scene } = useThree();
  const meshesRef = useRef(new Map()); // Map from entity to mesh

  useEffect(() => {
    // Clean up: remove all meshes from the scene when the component unmounts
    return () => {
      meshesRef.current.forEach((mesh) => {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      });
      meshesRef.current.clear();
    };
  }, [scene]);

  useFrame(() => {
    const world = getWorld();
    if (!world) return;

    // Query for all entities with the Position trait
    for (const [entity, pos] of world.query(Position)) {
      let mesh = meshesRef.current.get(entity);
      if (!mesh) {
        // Create a new mesh for this entity
        const geometry = new THREE.BoxGeometry(1, 1, 1);
        const material = new THREE.MeshBasicMaterial({ color: Math.random() * 0xffffff });
        mesh = new THREE.Mesh(geometry, material);
        scene.add(mesh);
        meshesRef.current.set(entity, mesh);
      }
      // Update the mesh position to match the entity's position
      mesh.position.set(pos.x, pos.y, pos.z);
    }
  });

  return null;
}
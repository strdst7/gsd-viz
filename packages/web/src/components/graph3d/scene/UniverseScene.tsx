import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { WebGLContextManager } from '../context/WebGLContextManager';
import { disposeHierarchy } from '../utils/disposal';
import { LODSystem } from './LODSystem';
import { FrameloopMode, SpatialNode3D, SpatialLink3D } from '../types';

interface UniverseSceneProps {
  nodes: SpatialNode3D[];
  links?: SpatialLink3D[];
  selectedNodeId?: string | null;
  onNodeClick?: (node: SpatialNode3D) => void;
  onNodeHover?: (node: SpatialNode3D | null) => void;
  className?: string;
}

/**
 * Core 3D Universe Scene container with singleton context manager lifecycle linkage,
 * cosmic starfield lighting, orbit controls, central sun, and LOD node mesh rendering.
 */
export const UniverseScene: React.FC<UniverseSceneProps> = ({
  nodes,
  selectedNodeId,
  onNodeClick,
  onNodeHover,
  className = 'w-full h-full relative',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Group>(null);
  const manager = useMemo(() => WebGLContextManager.getInstance(), []);
  const [frameloop, setFrameloop] = useState<FrameloopMode>(manager.getFrameloop());

  // Subscribe to frameloop changes from the singleton manager
  useEffect(() => {
    const unsubscribe = manager.subscribe((mode) => {
      setFrameloop(mode);
    });
    return () => {
      unsubscribe();
    };
  }, [manager]);

  // Clean disposal upon unmounting to satisfy GRAPH3D-03
  useEffect(() => {
    return () => {
      if (sceneRef.current) {
        disposeHierarchy(sceneRef.current);
      }
    };
  }, []);

  return (
    <div ref={containerRef} className={className}>
      <Canvas
        frameloop={frameloop}
        camera={{ position: [0, 80, 220], fov: 60 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          alpha: false,
        }}
        onCreated={({ gl }) => {
          manager.registerCanvas(gl.domElement);
        }}
      >
        {/* Background cosmic color */}
        <color attach="background" args={['#030712']} />

        {/* Ambient & Star-cluster lighting */}
        <ambientLight intensity={0.4} />
        <pointLight position={[0, 0, 0]} intensity={2.5} color="#fbbf24" distance={500} decay={2} />
        <directionalLight position={[100, 150, 100]} intensity={0.8} />

        {/* Deep cosmic starfield particles */}
        <Stars radius={300} depth={80} count={5000} factor={4} saturation={0.5} fade speed={1} />

        {/* Core Scene Objects */}
        <group ref={sceneRef}>
          {/* Central Project Solar Core */}
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[8, 32, 32]} />
            <meshStandardMaterial
              color="#fbbf24"
              emissive="#f59e0b"
              emissiveIntensity={1.2}
              roughness={0.2}
            />
          </mesh>

          {/* LOD Constellation Nodes */}
          <LODSystem
            nodes={nodes}
            selectedNodeId={selectedNodeId}
            onNodeClick={onNodeClick}
            onNodeHover={onNodeHover}
          />
        </group>

        {/* Interactive Camera Orbit Controls */}
        <OrbitControls
          enableDamping
          dampingFactor={0.05}
          minDistance={15}
          maxDistance={800}
        />
      </Canvas>
    </div>
  );
};

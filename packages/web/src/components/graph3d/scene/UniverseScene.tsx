import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';
import { WebGLContextManager } from '../context/WebGLContextManager';
import { disposeHierarchy } from '../utils/disposal';
import { LODSystem } from './LODSystem';
import { DependencySplines } from './DependencySplines';
import { NodeLabelOverlay } from './NodeLabelOverlay';
import { CameraController, CameraControllerRef } from '../interaction/CameraController';
import { FrameloopMode, SpatialNode3D, SpatialLink3D } from '../types';

interface UniverseSceneProps {
  nodes: SpatialNode3D[];
  links?: SpatialLink3D[];
  selectedNodeId?: string | null;
  onNodeClick?: (node: SpatialNode3D) => void;
  onNodeHover?: (node: SpatialNode3D | null) => void;
  cameraRef?: React.Ref<CameraControllerRef>;
  className?: string;
}

/**
 * Core 3D Universe Scene container with singleton context manager lifecycle linkage,
 * cosmic starfield lighting, orbit controls with flyTo camera controller, central sun,
 * and LOD node mesh rendering.
 */
export const UniverseScene: React.FC<UniverseSceneProps> = ({
  nodes,
  links = [],
  selectedNodeId,
  onNodeClick,
  onNodeHover,
  cameraRef,
  className = 'w-full h-full min-h-[500px] relative flex-1',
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
        style={{ width: '100%', height: '100%', minHeight: '520px' }}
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

          {/* Glowing 3D Bezier Dependency Splines */}
          <DependencySplines
            links={links}
            nodes={nodes}
            selectedNodeId={selectedNodeId}
          />

          {/* LOD Constellation Nodes */}
          <LODSystem
            nodes={nodes}
            selectedNodeId={selectedNodeId}
            onNodeClick={onNodeClick}
            onNodeHover={onNodeHover}
          />

          {/* HTML Node Labels HUD */}
          <NodeLabelOverlay
            nodes={nodes}
            selectedNodeId={selectedNodeId}
            onNodeClick={onNodeClick}
          />
        </group>

        {/* Interactive Camera Orbit Controls with Fly-To interpolation */}
        <CameraController ref={cameraRef} />
      </Canvas>
    </div>
  );
};

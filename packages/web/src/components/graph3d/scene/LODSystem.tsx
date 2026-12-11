import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useThree, useFrame } from '@react-three/fiber';
import { InstancedNodeMesh } from './InstancedNodeMesh';
import { SpatialNode3D } from '../types';

interface LODSystemProps {
  nodes: SpatialNode3D[];
  selectedNodeId?: string | null;
  onNodeClick?: (node: SpatialNode3D) => void;
  onNodeHover?: (node: SpatialNode3D | null) => void;
  lodDistanceThreshold?: number;
}

/**
 * Level of Detail (LOD) manager for the 3D Universe.
 * Switches between high-detail instanced sphere geometry and high-performance
 * point sprite particle rendering when the camera moves beyond `lodDistanceThreshold`.
 * Prevents GPU vertex congestion and keeps framerate at 60fps for cosmic topologies.
 */
export const LODSystem: React.FC<LODSystemProps> = ({
  nodes,
  selectedNodeId,
  onNodeClick,
  onNodeHover,
  lodDistanceThreshold = 350,
}) => {
  const { camera } = useThree();
  const [isDistant, setIsDistant] = React.useState(false);

  // Check camera distance relative to origin [0,0,0]
  useFrame(() => {
    const dist = camera.position.length();
    const distant = dist > lodDistanceThreshold;
    if (distant !== isDistant) {
      setIsDistant(distant);
    }
  });

  // Prepare Points geometry and colors for distant rendering
  const { pointPositions, pointColors } = useMemo(() => {
    const pos = new Float32Array(nodes.length * 3);
    const col = new Float32Array(nodes.length * 3);
    const tempColor = new THREE.Color();

    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      pos[i * 3] = node.position[0];
      pos[i * 3 + 1] = node.position[1];
      pos[i * 3 + 2] = node.position[2];

      const hex =
        node.status === 'completed'
          ? '#10b981'
          : node.status === 'in-progress'
            ? '#06b6d4'
            : node.status === 'blocked'
              ? '#ef4444'
              : '#38bdf8';
      tempColor.set(hex);
      col[i * 3] = tempColor.r;
      col[i * 3 + 1] = tempColor.g;
      col[i * 3 + 2] = tempColor.b;
    }

    return { pointPositions: pos, pointColors: col };
  }, [nodes]);

  const pointsGeometry = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pointPositions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(pointColors, 3));
    return geom;
  }, [pointPositions, pointColors]);

  const pointsMaterial = useMemo(
    () =>
      new THREE.PointsMaterial({
        size: 3,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        sizeAttenuation: true,
      }),
    []
  );

  if (isDistant) {
    return <primitive object={new THREE.Points(pointsGeometry, pointsMaterial)} />;
  }

  return (
    <InstancedNodeMesh
      nodes={nodes}
      selectedNodeId={selectedNodeId}
      onNodeClick={onNodeClick}
      onNodeHover={onNodeHover}
    />
  );
};

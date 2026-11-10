import React, { useMemo, useRef, useLayoutEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { ThreeEvent } from '@react-three/fiber';
import { SpatialNode3D, Status } from '../types';

interface InstancedNodeMeshProps {
  nodes: SpatialNode3D[];
  selectedNodeId?: string | null;
  onNodeClick?: (node: SpatialNode3D) => void;
  onNodeHover?: (node: SpatialNode3D | null) => void;
}

// Status color palette conforming to cosmos visual theme
const STATUS_COLORS_3D: Record<Status, string> = {
  completed: '#10b981', // Emerald green
  'in-progress': '#06b6d4', // Cyan
  planned: '#3b82f6', // Cosmic Blue
  blocked: '#ef4444', // Red/Coral
  pending: '#f59e0b', // Amber
};

const TIER_COLORS_3D: Record<string, string> = {
  root: '#facc15', // Solar Gold
  milestone: '#a855f7', // Nebula Purple
  phase: '#6366f1', // Indigo
};

const scratchObject3D = new THREE.Object3D();
const scratchColor = new THREE.Color();
const highlightColor = new THREE.Color('#ffffff');

/**
 * InstancedNodeMesh renders hundreds or thousands of 3D constellation/task nodes
 * in a single GPU draw call using THREE.InstancedMesh.
 * Supports matrix updates, per-instance color buffers, selection highlights, and raycasting.
 */
export const InstancedNodeMesh: React.FC<InstancedNodeMeshProps> = ({
  nodes,
  selectedNodeId,
  onNodeClick,
  onNodeHover,
}) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const [hoveredInstanceId, setHoveredInstanceId] = useState<number | null>(null);

  const nodeCount = nodes.length;

  // Geometry: shared sphere buffer geometry
  const sphereGeometry = useMemo(() => new THREE.SphereGeometry(1, 16, 16), []);

  // Material: standard mesh material with metallic/roughness properties
  const standardMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        roughness: 0.3,
        metalness: 0.2,
      }),
    []
  );

  // Update instance matrices and instance colors whenever nodes change
  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || nodeCount === 0) return;

    for (let i = 0; i < nodeCount; i++) {
      const node = nodes[i];
      const [x, y, z] = node.position;
      const radius = node.radius || 1;

      // Check if selected or hovered
      const isSelected = selectedNodeId === node.id;
      const isHovered = hoveredInstanceId === i;
      const scaleMultiplier = isSelected ? 1.4 : isHovered ? 1.2 : 1.0;

      scratchObject3D.position.set(x, y, z);
      scratchObject3D.scale.setScalar(radius * scaleMultiplier);
      scratchObject3D.updateMatrix();

      mesh.setMatrixAt(i, scratchObject3D.matrix);

      // Determine instance color
      if (isSelected || isHovered) {
        mesh.setColorAt(i, highlightColor);
      } else {
        const hex =
          node.tier === 'root' || node.tier === 'milestone' || node.tier === 'phase'
            ? TIER_COLORS_3D[node.tier] || STATUS_COLORS_3D[node.status] || '#38bdf8'
            : STATUS_COLORS_3D[node.status] || '#38bdf8';
        scratchColor.set(hex);
        mesh.setColorAt(i, scratchColor);
      }
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
  }, [nodes, nodeCount, selectedNodeId, hoveredInstanceId]);

  // Pointer event handlers with instanceId mapping
  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      const instanceId = e.instanceId;
      if (instanceId !== undefined && instanceId < nodes.length) {
        setHoveredInstanceId(instanceId);
        onNodeHover?.(nodes[instanceId]);
      }
    },
    [nodes, onNodeHover]
  );

  const handlePointerOut = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      setHoveredInstanceId(null);
      onNodeHover?.(null);
    },
    [onNodeHover]
  );

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      const instanceId = e.instanceId;
      if (instanceId !== undefined && instanceId < nodes.length) {
        onNodeClick?.(nodes[instanceId]);
      }
    },
    [nodes, onNodeClick]
  );

  if (nodeCount === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[sphereGeometry, standardMaterial, nodeCount]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    />
  );
};

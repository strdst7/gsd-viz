import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SpatialLink3D, SpatialNode3D } from '../types';

export interface DependencySplinesProps {
  links: SpatialLink3D[];
  nodes: SpatialNode3D[];
  selectedNodeId?: string | null;
}

interface SplineData {
  id: string;
  curve: THREE.CubicBezierCurve3;
  color: THREE.Color;
  emissiveColor: THREE.Color;
  active: boolean;
  isBlocking: boolean;
  sourceId: string;
  targetId: string;
}

/**
 * Renders glowing 3D Bezier splines connecting dependency nodes with animated pulsating energy.
 * Satisfies GRAPH3D-01 / Task 2:
 * - Emerald for satisfied/completed dependencies
 * - Cyan for active/in-progress dependencies
 * - Rose for blocked dependencies
 * - Animated dash offset or pulsating emissive intensity in useFrame
 */
export const DependencySplines: React.FC<DependencySplinesProps> = ({
  links,
  nodes,
  selectedNodeId,
}) => {
  const materialsRef = useRef<THREE.MeshStandardMaterial[]>([]);

  // Build node lookup map for coordinates and status
  const nodeMap = useMemo(() => {
    const map = new Map<string, SpatialNode3D>();
    for (const node of nodes) {
      map.set(node.id, node);
    }
    return map;
  }, [nodes]);

  // Compute 3D Bezier curves for dependency links
  const splines: SplineData[] = useMemo(() => {
    const list: SplineData[] = [];

    for (let i = 0; i < links.length; i++) {
      const link = links[i];
      if (link.type !== 'depends_on') continue;

      const sourceNode = nodeMap.get(link.source);
      const targetNode = nodeMap.get(link.target);
      if (!sourceNode || !targetNode) continue;

      const vSource = new THREE.Vector3(...sourceNode.position);
      const vTarget = new THREE.Vector3(...targetNode.position);

      // Midpoint elevated along the upward normal to form elegant cosmic arcs
      const mid = new THREE.Vector3().addVectors(vSource, vTarget).multiplyScalar(0.5);
      const distance = vSource.distanceTo(vTarget);
      const arcHeight = Math.min(Math.max(distance * 0.35, 12), 60);

      // Control points for cubic bezier
      const cp1 = vSource.clone().lerp(mid, 0.5);
      cp1.y += arcHeight;
      const cp2 = vTarget.clone().lerp(mid, 0.5);
      cp2.y += arcHeight;

      const curve = new THREE.CubicBezierCurve3(vSource, cp1, cp2, vTarget);

      const isCompleted = sourceNode.status === 'completed';
      const isTargetBlocked = targetNode.status === 'blocked';
      const isActive = sourceNode.status === 'in-progress' || targetNode.status === 'in-progress' || link.active;

      let colorHex = '#06b6d4'; // Cyan default active
      let emissiveHex = '#0891b2';

      if (isTargetBlocked) {
        colorHex = '#ef4444'; // Rose / Red for blocking bottlenecks
        emissiveHex = '#dc2626';
      } else if (isCompleted) {
        colorHex = '#10b981'; // Emerald for satisfied
        emissiveHex = '#059669';
      } else if (isActive) {
        colorHex = '#06b6d4'; // Cyan
        emissiveHex = '#22d3ee';
      } else {
        colorHex = '#64748b'; // Slate for planned
        emissiveHex = '#334155';
      }

      list.push({
        id: `spline-${link.source}->${link.target}-${i}`,
        curve,
        color: new THREE.Color(colorHex),
        emissiveColor: new THREE.Color(emissiveHex),
        active: Boolean(isActive),
        isBlocking: isTargetBlocked,
        sourceId: link.source,
        targetId: link.target,
      });
    }

    return list;
  }, [links, nodeMap]);

  // Animate pulsating emissive glow along active and highlighted dependencies
  useFrame(({ clock }) => {
    const elapsed = clock.getElapsedTime();
    const pulseFactor = (Math.sin(elapsed * 4) + 1) / 2; // 0 to 1

    materialsRef.current.forEach((mat, idx) => {
      if (!mat) return;
      const spline = splines[idx];
      if (!spline) return;

      const isFocused =
        selectedNodeId &&
        (spline.sourceId === selectedNodeId || spline.targetId === selectedNodeId);

      if (isFocused) {
        mat.emissiveIntensity = 2.0 + pulseFactor * 1.5;
        mat.roughness = 0.1;
      } else if (spline.active || spline.isBlocking) {
        mat.emissiveIntensity = 0.8 + pulseFactor * 0.8;
      } else {
        mat.emissiveIntensity = 0.3;
      }
    });
  });

  if (splines.length === 0) return null;

  return (
    <group name="dependency-splines">
      {splines.map((spline, idx) => {
        // Tube geometry along the bezier curve
        const tubeGeom = new THREE.TubeGeometry(spline.curve, 32, 0.65, 8, false);

        return (
          <mesh key={spline.id} geometry={tubeGeom}>
            <meshStandardMaterial
              ref={(el) => {
                if (el) materialsRef.current[idx] = el;
              }}
              color={spline.color}
              emissive={spline.emissiveColor}
              emissiveIntensity={spline.active ? 1.2 : 0.4}
              roughness={0.25}
              metalness={0.2}
              transparent
              opacity={0.85}
            />
          </mesh>
        );
      })}
    </group>
  );
};

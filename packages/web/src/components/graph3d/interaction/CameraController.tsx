import { useRef, useImperativeHandle, forwardRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

export interface CameraControllerRef {
  flyTo: (
    targetPosition: [number, number, number],
    targetLookAt?: [number, number, number],
    durationMs?: number
  ) => void;
  resetCamera: () => void;
}

export interface CameraControllerProps {
  defaultPosition?: [number, number, number];
  defaultLookAt?: [number, number, number];
  onFlyToComplete?: () => void;
}

export const CameraController = forwardRef<CameraControllerRef, CameraControllerProps>(
  (
    {
      defaultPosition = [0, 80, 220],
      defaultLookAt = [0, 0, 0],
      onFlyToComplete,
    },
    ref
  ) => {
    const { camera } = useThree();
    const controlsRef = useRef<OrbitControlsImpl>(null);

    // Animation transition state
    const animatingRef = useRef<{
      active: boolean;
      startCamPos: THREE.Vector3;
      targetCamPos: THREE.Vector3;
      startLookAt: THREE.Vector3;
      targetLookAt: THREE.Vector3;
      startTime: number;
      duration: number;
    }>({
      active: false,
      startCamPos: new THREE.Vector3(),
      targetCamPos: new THREE.Vector3(),
      startLookAt: new THREE.Vector3(),
      targetLookAt: new THREE.Vector3(),
      startTime: 0,
      duration: 1000,
    });

    const flyTo = (
      targetPosition: [number, number, number],
      targetLookAt: [number, number, number] = [0, 0, 0],
      durationMs: number = 1000
    ) => {
      const currentLookAt = controlsRef.current
        ? controlsRef.current.target.clone()
        : new THREE.Vector3(defaultLookAt[0], defaultLookAt[1], defaultLookAt[2]);

      animatingRef.current = {
        active: true,
        startCamPos: camera.position.clone(),
        targetCamPos: new THREE.Vector3(...targetPosition),
        startLookAt: currentLookAt,
        targetLookAt: new THREE.Vector3(...targetLookAt),
        startTime: performance.now(),
        duration: Math.max(durationMs, 100),
      };
    };

    const resetCamera = () => {
      flyTo(defaultPosition, defaultLookAt, 800);
    };

    useImperativeHandle(
      ref,
      () => ({
        flyTo,
        resetCamera,
      }),
      [camera, defaultPosition, defaultLookAt]
    );

    // Per-frame camera position and lookAt interpolation with cubic easing
    useFrame(() => {
      const anim = animatingRef.current;
      if (!anim.active) return;

      const elapsed = performance.now() - anim.startTime;
      const progress = Math.min(elapsed / anim.duration, 1.0);

      // Smooth cubic ease-in-out curve
      const eased =
        progress < 0.5
          ? 4 * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 3) / 2;

      // Interpolate camera position
      camera.position.lerpVectors(anim.startCamPos, anim.targetCamPos, eased);

      // Interpolate orbit controls target
      if (controlsRef.current) {
        controlsRef.current.target.lerpVectors(anim.startLookAt, anim.targetLookAt, eased);
        controlsRef.current.update();
      }

      if (progress >= 1.0) {
        anim.active = false;
        if (onFlyToComplete) {
          onFlyToComplete();
        }
      }
    });

    return (
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.05}
        minDistance={10}
        maxDistance={1000}
      />
    );
  }
);

CameraController.displayName = 'CameraController';

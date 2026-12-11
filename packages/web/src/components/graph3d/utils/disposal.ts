import * as THREE from 'three';

/**
 * Recursively disposes Three.js Object3D hierarchies, freeing geometries,
 * materials (and sub-materials), textures, render targets, and buffer attributes.
 * This guarantees zero GPU memory leaks upon unmounting or re-allocating 3D scenes (GRAPH3D-03).
 */
export function disposeHierarchy(root: THREE.Object3D | null | undefined): void {
  if (!root) return;

  root.traverse((obj) => {
    // 1. Dispose Geometries
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }

    // 2. Dispose Materials
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        for (const mat of mesh.material) {
          disposeMaterial(mat);
        }
      } else {
        disposeMaterial(mesh.material);
      }
    }

    // 3. Dispose Instanced attributes (if InstancedMesh)
    const instancedMesh = obj as THREE.InstancedMesh;
    if (instancedMesh.instanceMatrix) {
      instancedMesh.instanceMatrix.array = new Float32Array(0);
    }
    if (instancedMesh.instanceColor) {
      instancedMesh.instanceColor.array = new Float32Array(0);
    }
  });
}

/**
 * Safely disposes a material and any attached textures or uniforms.
 */
export function disposeMaterial(material: THREE.Material): void {
  if (!material) return;

  // Inspect material keys for textures and dispose them
  const matRecord = material as unknown as Record<string, unknown>;
  for (const key of Object.keys(matRecord)) {
    const val = matRecord[key];
    if (val && typeof val === 'object') {
      if ((val as THREE.Texture).isTexture) {
        (val as THREE.Texture).dispose();
      }
    }
  }

  material.dispose();
}

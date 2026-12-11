import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import * as THREE from 'three';
import { WebGLContextManager } from '../src/components/graph3d/context/WebGLContextManager.ts';
import { disposeHierarchy, disposeMaterial } from '../src/components/graph3d/utils/disposal.ts';

describe('WebGLContextManager & GPU Resource Disposal (GRAPH3D-01, GRAPH3D-03)', () => {
  beforeEach(() => {
    WebGLContextManager.resetInstance();
  });

  it('manages singleton instance and frameloop modes', () => {
    const manager1 = WebGLContextManager.getInstance();
    const manager2 = WebGLContextManager.getInstance();
    assert.strictEqual(manager1, manager2, 'WebGLContextManager must be a singleton');

    assert.strictEqual(manager1.getFrameloop(), 'always');

    let notifiedMode = '';
    const unsubscribe = manager1.subscribe((mode) => {
      notifiedMode = mode;
    });

    manager1.setFrameloop('demand');
    assert.strictEqual(manager1.getFrameloop(), 'demand');
    assert.strictEqual(notifiedMode, 'demand');

    manager1.pauseRendering();
    assert.strictEqual(manager1.getFrameloop(), 'never');
    assert.strictEqual(manager1.isRenderingPaused(), true);
    assert.strictEqual(notifiedMode, 'never');

    manager1.resumeRendering('always');
    assert.strictEqual(manager1.getFrameloop(), 'always');
    assert.strictEqual(manager1.isRenderingPaused(), false);
    assert.strictEqual(notifiedMode, 'always');

    unsubscribe();
    manager1.setFrameloop('demand');
    assert.strictEqual(notifiedMode, 'always', 'Listener should not be notified after unsubscribe');
  });

  it('enforces active context limit to prevent browser 8-context exhaustion', () => {
    const manager = WebGLContextManager.getInstance({ maxContexts: 1 });
    const mockCanvas1 = {} as HTMLCanvasElement;
    const mockCanvas2 = {} as HTMLCanvasElement;

    const registered1 = manager.registerCanvas(mockCanvas1);
    assert.strictEqual(registered1, true);
    assert.strictEqual(manager.getActiveContextCount(), 1);

    // Second canvas registration fails when pool is saturated
    const registered2 = manager.registerCanvas(mockCanvas2);
    assert.strictEqual(registered2, false);
    assert.strictEqual(manager.getActiveContextCount(), 1);

    manager.unregisterCanvas(mockCanvas1);
    assert.strictEqual(manager.getActiveContextCount(), 0);
    assert.strictEqual(manager.isRenderingPaused(), true);

    const registeredAfterUnregister = manager.registerCanvas(mockCanvas2);
    assert.strictEqual(registeredAfterUnregister, true);
    assert.strictEqual(manager.getActiveContextCount(), 1);
  });

  it('recursively disposes Object3D geometries, materials, and textures without leaking', () => {
    const group = new THREE.Group();

    let geometryDisposed = false;
    let materialDisposed = false;
    let textureDisposed = false;

    const geometry = new THREE.BufferGeometry();
    geometry.dispose = () => {
      geometryDisposed = true;
    };

    const texture = new THREE.Texture();
    texture.dispose = () => {
      textureDisposed = true;
    };

    const material = new THREE.MeshBasicMaterial({ map: texture });
    material.dispose = () => {
      materialDisposed = true;
    };

    const mesh = new THREE.Mesh(geometry, material);
    group.add(mesh);

    // Add nested child
    let childGeomDisposed = false;
    const childGeom = new THREE.BoxGeometry(1, 1, 1);
    childGeom.dispose = () => {
      childGeomDisposed = true;
    };
    const childMesh = new THREE.Mesh(childGeom, new THREE.MeshBasicMaterial());
    mesh.add(childMesh);

    disposeHierarchy(group);

    assert.strictEqual(geometryDisposed, true, 'Mesh geometry should be disposed');
    assert.strictEqual(materialDisposed, true, 'Mesh material should be disposed');
    assert.strictEqual(textureDisposed, true, 'Material map texture should be disposed');
    assert.strictEqual(childGeomDisposed, true, 'Child geometry in hierarchy should be disposed');
  });

  it('safely handles multi-material arrays and instanced attributes in disposal', () => {
    let mat1Disposed = false;
    let mat2Disposed = false;

    const mat1 = new THREE.MeshBasicMaterial();
    mat1.dispose = () => {
      mat1Disposed = true;
    };
    const mat2 = new THREE.MeshBasicMaterial();
    mat2.dispose = () => {
      mat2Disposed = true;
    };

    const multiMesh = new THREE.Mesh(new THREE.BufferGeometry(), [mat1, mat2]);
    disposeHierarchy(multiMesh);

    assert.strictEqual(mat1Disposed, true);
    assert.strictEqual(mat2Disposed, true);

    // Null/undefined guard
    assert.doesNotThrow(() => {
      disposeHierarchy(null);
      disposeHierarchy(undefined);
      disposeMaterial(null as unknown as THREE.Material);
    });
  });
});

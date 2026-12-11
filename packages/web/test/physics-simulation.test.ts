import { describe, it } from 'node:test';
import assert from 'node:assert';
import { ForceSimulation3D } from '../src/components/graph3d/physics/force-simulation.ts';
import { SpatialNode3D, SpatialLink3D } from '../src/components/graph3d/types.ts';

describe('ForceSimulation3D Engine (GRAPH3D-02)', () => {
  it('repels unlinked nodes in 3D Euclidean space (Coulomb electrostatic repulsion)', () => {
    const nodes: SpatialNode3D[] = [
      {
        id: 'node-1',
        name: 'Node 1',
        tier: 'phase',
        position: [0, 0, 0],
        radius: 4,
        status: 'in-progress',
      },
      {
        id: 'node-2',
        name: 'Node 2',
        tier: 'phase',
        position: [1, 0, 0],
        radius: 4,
        status: 'pending',
      },
    ];

    const simulation = new ForceSimulation3D(nodes, [], {
      coulombConstant: 1000,
      springConstant: 0,
      centerGravity: 0,
      alphaDecay: 0.01,
    });

    const initialDist = Math.abs(simulation.nodes[1].x - simulation.nodes[0].x);
    assert.strictEqual(initialDist, 1);

    // Step simulation
    for (let i = 0; i < 10; i++) {
      simulation.step();
    }

    const finalDist = Math.abs(simulation.nodes[1].x - simulation.nodes[0].x);
    assert.ok(
      finalDist > initialDist,
      `Nodes should repel each other (initial: ${initialDist}, final: ${finalDist})`
    );
  });

  it('contracts linked nodes toward equilibrium rest length (Hooke spring attraction)', () => {
    const nodes: SpatialNode3D[] = [
      {
        id: 'node-a',
        name: 'Node A',
        tier: 'phase',
        position: [0, 0, 0],
        radius: 4,
        status: 'completed',
      },
      {
        id: 'node-b',
        name: 'Node B',
        tier: 'plan',
        position: [200, 0, 0], // Very far away
        radius: 4,
        status: 'pending',
      },
    ];

    const links: SpatialLink3D[] = [
      {
        source: 'node-a',
        target: 'node-b',
        type: 'depends_on',
        strength: 1.0,
      },
    ];

    const simulation = new ForceSimulation3D(nodes, links, {
      coulombConstant: 0, // Disable repulsion to isolate spring
      springConstant: 0.1,
      defaultSpringLength: 30,
      centerGravity: 0,
      alphaDecay: 0.005,
    });

    const initialDist = Math.abs(simulation.nodes[1].x - simulation.nodes[0].x);
    assert.strictEqual(initialDist, 200);

    for (let i = 0; i < 20; i++) {
      simulation.step();
    }

    const finalDist = Math.abs(simulation.nodes[1].x - simulation.nodes[0].x);
    assert.ok(
      finalDist < initialDist,
      `Spring should pull nodes closer together (initial: ${initialDist}, final: ${finalDist})`
    );
  });

  it('centers nodes around parent or origin with centerGravity', () => {
    const nodes: SpatialNode3D[] = [
      {
        id: 'parent',
        name: 'Parent Phase',
        tier: 'phase',
        position: [50, 50, 50],
        radius: 6,
        status: 'in-progress',
      },
      {
        id: 'child',
        name: 'Child Plan',
        tier: 'plan',
        parentId: 'parent',
        position: [150, 50, 50],
        radius: 4,
        status: 'pending',
      },
    ];

    const simulation = new ForceSimulation3D(nodes, [], {
      coulombConstant: 0,
      springConstant: 0,
      centerGravity: 0.05,
      alphaDecay: 0.01,
    });

    simulation.pinNode('parent', [50, 50, 50]);

    for (let i = 0; i < 15; i++) {
      simulation.step();
    }

    const child = simulation.nodes[1];
    // Child should have moved closer to parent at [50, 50, 50]
    assert.ok(
      child.x < 150,
      `Child should be drawn toward parent center (x: ${child.x})`
    );
  });

  it('cools alpha over time and stabilizes simulation', () => {
    const nodes: SpatialNode3D[] = [
      {
        id: '1',
        name: '1',
        tier: 'phase',
        position: [0, 0, 0],
        radius: 4,
        status: 'in-progress',
      },
    ];

    const simulation = new ForceSimulation3D(nodes, [], {
      alphaDecay: 0.1,
      minAlpha: 0.01,
    });

    assert.strictEqual(simulation.alpha, 1.0);
    assert.strictEqual(simulation.isCool(), false);

    while (!simulation.isCool()) {
      simulation.step();
    }

    assert.ok(simulation.alpha < 0.01, 'Alpha should be cooled below minAlpha');
    assert.strictEqual(simulation.isCool(), true);
  });

  it('outputs zero-copy Float32Array coordinates accurately', () => {
    const nodes: SpatialNode3D[] = [
      {
        id: 'n1',
        name: 'Node 1',
        tier: 'phase',
        position: [10, 20, 30],
        radius: 4,
        status: 'in-progress',
      },
      {
        id: 'n2',
        name: 'Node 2',
        tier: 'plan',
        position: [-5, -15, 25],
        radius: 3,
        status: 'pending',
      },
    ];

    const simulation = new ForceSimulation3D(nodes);
    const buffer = simulation.writePositions();

    assert.strictEqual(buffer.length, 6);
    assert.strictEqual(buffer[0], 10);
    assert.strictEqual(buffer[1], 20);
    assert.strictEqual(buffer[2], 30);
    assert.strictEqual(buffer[3], -5);
    assert.strictEqual(buffer[4], -15);
    assert.strictEqual(buffer[5], 25);
  });
});

import { SpatialNode3D, SpatialLink3D } from '../types';
import {
  SimulationParams,
  DEFAULT_SIMULATION_PARAMS,
  WorkerNodeState,
  WorkerLinkState,
} from './types';

export class ForceSimulation3D {
  public params: SimulationParams;
  public nodes: WorkerNodeState[] = [];
  public links: WorkerLinkState[] = [];
  public nodeIndexMap: Map<string, number> = new Map();
  public alpha: number = 1.0;
  public stepCount: number = 0;

  constructor(
    nodes: SpatialNode3D[] = [],
    links: SpatialLink3D[] = [],
    params: Partial<SimulationParams> = {}
  ) {
    this.params = { ...DEFAULT_SIMULATION_PARAMS, ...params };
    this.init(nodes, links);
  }

  public init(nodes: SpatialNode3D[], links: SpatialLink3D[]): void {
    this.nodeIndexMap.clear();
    this.nodes = nodes.map((n, idx) => {
      this.nodeIndexMap.set(n.id, idx);
      return {
        id: n.id,
        tier: n.tier,
        parentId: n.parentId,
        x: n.position[0] ?? (Math.random() - 0.5) * 50,
        y: n.position[1] ?? (Math.random() - 0.5) * 50,
        z: n.position[2] ?? (Math.random() - 0.5) * 50,
        vx: n.velocity?.[0] ?? 0,
        vy: n.velocity?.[1] ?? 0,
        vz: n.velocity?.[2] ?? 0,
        fx: 0,
        fy: 0,
        fz: 0,
        pinned: false,
      };
    });

    this.links = [];
    for (const link of links) {
      const srcIdx = this.nodeIndexMap.get(link.source);
      const tgtIdx = this.nodeIndexMap.get(link.target);
      if (srcIdx !== undefined && tgtIdx !== undefined) {
        let length = this.params.defaultSpringLength;
        // Adjust length depending on link type (hierarchy vs dependency)
        if (link.type === 'contains') {
          length = this.params.defaultSpringLength * 0.7;
        } else if (link.type === 'depends_on') {
          length = this.params.defaultSpringLength * 1.2;
        }

        this.links.push({
          sourceIndex: srcIdx,
          targetIndex: tgtIdx,
          type: link.type,
          length,
          strength: link.strength ?? 1.0,
        });
      }
    }

    this.alpha = 1.0;
    this.stepCount = 0;
  }

  public setParams(params: Partial<SimulationParams>): void {
    this.params = { ...this.params, ...params };
  }

  public pinNode(nodeId: string, position: [number, number, number]): void {
    const idx = this.nodeIndexMap.get(nodeId);
    if (idx !== undefined) {
      const node = this.nodes[idx];
      node.x = position[0];
      node.y = position[1];
      node.z = position[2];
      node.vx = 0;
      node.vy = 0;
      node.vz = 0;
      node.pinned = true;
    }
  }

  public unpinNode(nodeId: string): void {
    const idx = this.nodeIndexMap.get(nodeId);
    if (idx !== undefined) {
      this.nodes[idx].pinned = false;
    }
  }

  public restart(alpha: number = 1.0): void {
    this.alpha = Math.max(this.alpha, alpha);
  }

  public isCool(): boolean {
    return this.alpha < this.params.minAlpha;
  }

  public computeForces(): void {
    const { coulombConstant, springConstant, centerGravity, epsilon } = this.params;
    const n = this.nodes.length;

    // Reset forces
    for (let i = 0; i < n; i++) {
      this.nodes[i].fx = 0;
      this.nodes[i].fy = 0;
      this.nodes[i].fz = 0;
    }

    // 1. Coulomb electrostatic repulsion: F_rep = k / (r^2 + eps)
    // Applied across all pairs of nodes
    for (let i = 0; i < n; i++) {
      const nodeA = this.nodes[i];
      for (let j = i + 1; j < n; j++) {
        const nodeB = this.nodes[j];

        const dx = nodeB.x - nodeA.x;
        const dy = nodeB.y - nodeA.y;
        const dz = nodeB.z - nodeA.z;
        const distSq = dx * dx + dy * dy + dz * dz + epsilon;
        const dist = Math.sqrt(distSq);

        if (dist > 0.0001) {
          // Repulsive force magnitude
          const force = (coulombConstant * this.alpha) / distSq;
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          const fz = (dz / dist) * force;

          // Node A pushed away from Node B
          nodeA.fx -= fx;
          nodeA.fy -= fy;
          nodeA.fz -= fz;

          // Node B pushed away from Node A
          nodeB.fx += fx;
          nodeB.fy += fy;
          nodeB.fz += fz;
        }
      }
    }

    // 2. Hooke spring attraction: F_spring = k * (r - L0)
    for (let i = 0; i < this.links.length; i++) {
      const link = this.links[i];
      const nodeA = this.nodes[link.sourceIndex];
      const nodeB = this.nodes[link.targetIndex];

      const dx = nodeB.x - nodeA.x;
      const dy = nodeB.y - nodeA.y;
      const dz = nodeB.z - nodeA.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.0001;

      const displacement = dist - link.length;
      const force = springConstant * link.strength * displacement * this.alpha;

      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      const fz = (dz / dist) * force;

      // Spring pulls towards each other if displacement > 0
      nodeA.fx += fx;
      nodeA.fy += fy;
      nodeA.fz += fz;

      nodeB.fx -= fx;
      nodeB.fy -= fy;
      nodeB.fz -= fz;
    }

    // 3. Multi-tier orbital radial forces / Centering gravity
    // Pull towards parent center or world origin
    for (let i = 0; i < n; i++) {
      const node = this.nodes[i];
      let centerX = 0;
      let centerY = 0;
      let centerZ = 0;

      if (node.parentId && this.nodeIndexMap.has(node.parentId)) {
        const parent = this.nodes[this.nodeIndexMap.get(node.parentId)!];
        centerX = parent.x;
        centerY = parent.y;
        centerZ = parent.z;
      }

      const dx = centerX - node.x;
      const dy = centerY - node.y;
      const dz = centerZ - node.z;

      node.fx += dx * centerGravity * this.alpha;
      node.fy += dy * centerGravity * this.alpha;
      node.fz += dz * centerGravity * this.alpha;
    }
  }

  public step(): void {
    if (this.isCool()) {
      return;
    }

    this.computeForces();

    const { damping, timeStep, maxVelocity, alphaDecay } = this.params;
    const n = this.nodes.length;

    // Euler integration:
    // v_{t+1} = (v_t + a * dt) * damping
    // p_{t+1} = p_t + v_{t+1} * dt
    for (let i = 0; i < n; i++) {
      const node = this.nodes[i];
      if (node.pinned) {
        node.vx = 0;
        node.vy = 0;
        node.vz = 0;
        continue;
      }

      // a = F / m (assuming m = 1.0)
      node.vx = (node.vx + node.fx * timeStep) * damping;
      node.vy = (node.vy + node.fy * timeStep) * damping;
      node.vz = (node.vz + node.fz * timeStep) * damping;

      // Velocity clamping
      const speed = Math.sqrt(node.vx * node.vx + node.vy * node.vy + node.vz * node.vz);
      if (speed > maxVelocity) {
        const scale = maxVelocity / speed;
        node.vx *= scale;
        node.vy *= scale;
        node.vz *= scale;
      }

      node.x += node.vx * timeStep;
      node.y += node.vy * timeStep;
      node.z += node.vz * timeStep;
    }

    // Cool alpha
    this.alpha *= 1.0 - alphaDecay;
    this.stepCount++;
  }

  /**
   * Writes current 3D positions into an array or creates a new Float32Array.
   */
  public writePositions(target?: Float32Array): Float32Array {
    const buffer = target && target.length === this.nodes.length * 3
      ? target
      : new Float32Array(this.nodes.length * 3);

    for (let i = 0; i < this.nodes.length; i++) {
      const node = this.nodes[i];
      const offset = i * 3;
      buffer[offset] = node.x;
      buffer[offset + 1] = node.y;
      buffer[offset + 2] = node.z;
    }

    return buffer;
  }
}

import dagre from '@dagrejs/dagre';
import { Position, type Node, type Edge } from '@xyflow/react';

export type LayoutDirection = 'TB' | 'LR' | 'BT' | 'RL';

export interface LayoutOptions {
  direction?: LayoutDirection;
  nodeWidth?: number;
  nodeHeight?: number;
  nodesep?: number;
  ranksep?: number;
}

export const DEFAULT_NODE_WIDTH = 288; // w-72 = 18rem = 288px
export const DEFAULT_NODE_HEIGHT = 180; // approximate card height

/**
 * Computes hierarchical layout coordinates for React Flow nodes and edges using Dagre.
 * Adjusts positions from center to top-left corner coordinates expected by React Flow.
 */
export function getLayoutedElements<N extends Node = Node, E extends Edge = Edge>(
  nodes: N[],
  edges: E[],
  options: LayoutOptions | LayoutDirection = 'TB'
): { nodes: N[]; edges: E[] } {
  const opts: LayoutOptions =
    typeof options === 'string' ? { direction: options } : options;

  const direction: LayoutDirection = opts.direction || 'TB';
  const nodeWidth = opts.nodeWidth ?? DEFAULT_NODE_WIDTH;
  const nodeHeight = opts.nodeHeight ?? DEFAULT_NODE_HEIGHT;
  const nodesep = opts.nodesep ?? 50;
  const ranksep = opts.ranksep ?? 80;

  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));

  const isHorizontal = direction === 'LR' || direction === 'RL';

  dagreGraph.setGraph({
    rankdir: direction,
    nodesep,
    ranksep,
  });

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, {
      width: nodeWidth,
      height: nodeHeight,
    });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  const targetPosition = isHorizontal ? Position.Left : Position.Top;
  const sourcePosition = isHorizontal ? Position.Right : Position.Bottom;
  const targetHandle = isHorizontal ? 'target-left' : 'target-top';
  const sourceHandle = isHorizontal ? 'source-right' : 'source-bottom';

  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);

    // Dagre uses center point; React Flow expects top-left coordinate
    const x = nodeWithPosition.x - nodeWidth / 2;
    const y = nodeWithPosition.y - nodeHeight / 2;

    return {
      ...node,
      targetPosition,
      sourcePosition,
      position: { x, y },
    };
  });

  const layoutedEdges = edges.map((edge) => ({
    ...edge,
    sourceHandle,
    targetHandle,
  }));

  return {
    nodes: layoutedNodes,
    edges: layoutedEdges,
  };
}

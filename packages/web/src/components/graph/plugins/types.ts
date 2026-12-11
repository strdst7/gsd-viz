import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { IViewportDriver } from '../viewport/viewport-driver.ts';

export interface GraphPluginProps {
  className?: string;
  onNodeSelect?: (nodeId: string) => void;
  [key: string]: unknown;
}

export interface IGraphPlugin {
  id: string;
  label: string;
  icon: LucideIcon;
  component: ComponentType<GraphPluginProps>;
  order?: number;
  description?: string;
  supportedLayouts?: string[];
  minimapSupported?: boolean;
  createViewportDriver?: (instance: unknown) => IViewportDriver;
}

import type { IGraphPlugin } from '../types.ts';
import { MacroGraphCanvas } from '../../macro/MacroGraphCanvas.tsx';
import { Globe } from 'lucide-react';

export const MacroDagPlugin: IGraphPlugin = {
  id: 'macro',
  label: 'Macro DAG',
  icon: Globe,
  component: MacroGraphCanvas as any,
  order: 20,
  description: 'Whole-project macro dependency topology and milestone overview',
  minimapSupported: true,
};

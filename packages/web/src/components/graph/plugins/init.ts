import { GraphPluginRegistry } from './registry.ts';
import { PlanGraphPlugin } from './catalog/PlanGraphPlugin.ts';
import { MacroDagPlugin } from './catalog/MacroDagPlugin.ts';
import { CosmosGraphPlugin } from './catalog/CosmosGraphPlugin.ts';

export function registerDefaultGraphPlugins(): void {
  if (!GraphPluginRegistry.has(PlanGraphPlugin.id)) {
    GraphPluginRegistry.register(PlanGraphPlugin);
  }
  if (!GraphPluginRegistry.has(MacroDagPlugin.id)) {
    GraphPluginRegistry.register(MacroDagPlugin);
  }
  if (!GraphPluginRegistry.has(CosmosGraphPlugin.id)) {
    GraphPluginRegistry.register(CosmosGraphPlugin);
  }
}

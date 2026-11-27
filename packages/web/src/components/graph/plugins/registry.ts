import type { IGraphPlugin } from './types.ts';

export type PluginChangeListener = (plugins: IGraphPlugin[]) => void;

class GraphPluginRegistryImpl {
  private plugins = new Map<string, IGraphPlugin>();
  private listeners = new Set<PluginChangeListener>();

  register(plugin: IGraphPlugin): void {
    this.plugins.set(plugin.id, plugin);
    this.notify();
  }

  unregister(pluginId: string): boolean {
    const deleted = this.plugins.delete(pluginId);
    if (deleted) {
      this.notify();
    }
    return deleted;
  }

  get(pluginId: string): IGraphPlugin | undefined {
    return this.plugins.get(pluginId);
  }

  getAll(): IGraphPlugin[] {
    return Array.from(this.plugins.values()).sort(
      (a, b) => (a.order ?? 50) - (b.order ?? 50)
    );
  }

  has(pluginId: string): boolean {
    return this.plugins.has(pluginId);
  }

  subscribe(listener: PluginChangeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  clear(): void {
    this.plugins.clear();
    this.notify();
  }

  private notify(): void {
    const list = this.getAll();
    this.listeners.forEach((fn) => {
      try {
        fn(list);
      } catch (err) {
        console.error('Error in GraphPluginRegistry listener:', err);
      }
    });
  }
}

export const GraphPluginRegistry = new GraphPluginRegistryImpl();

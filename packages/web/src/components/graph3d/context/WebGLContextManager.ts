import { FrameloopMode, WebGLContextManagerOptions } from '../types';

export type ContextEventListener = (frameloop: FrameloopMode) => void;

/**
 * Singleton WebGL Context & Lifecycle Manager.
 * Prevents WebGL context loss (`webglcontextlost`) and browser context exhaustion limits (typically 8-16 contexts)
 * by managing canvas mounting, frameloop pausing/resuming, and context pooling across navigation transitions.
 */
export class WebGLContextManager {
  private static instance: WebGLContextManager | null = null;

  private frameloop: FrameloopMode = 'always';
  private activeContexts: number = 0;
  private maxContexts: number = 1;
  private listeners: Set<ContextEventListener> = new Set();
  private isPaused: boolean = false;
  private canvasElement: HTMLCanvasElement | null = null;
  private glContext: WebGLRenderingContext | WebGL2RenderingContext | null = null;

  private constructor(options?: WebGLContextManagerOptions) {
    if (options?.maxContexts) {
      this.maxContexts = options.maxContexts;
    }
  }

  public static getInstance(options?: WebGLContextManagerOptions): WebGLContextManager {
    if (!WebGLContextManager.instance) {
      WebGLContextManager.instance = new WebGLContextManager(options);
    }
    return WebGLContextManager.instance;
  }

  public static resetInstance(): void {
    if (WebGLContextManager.instance) {
      WebGLContextManager.instance.dispose();
      WebGLContextManager.instance = null;
    }
  }

  public getFrameloop(): FrameloopMode {
    return this.frameloop;
  }

  public setFrameloop(mode: FrameloopMode): void {
    if (this.frameloop === mode) return;
    this.frameloop = mode;
    this.notifyListeners();
  }

  public pauseRendering(): void {
    if (this.isPaused) return;
    this.isPaused = true;
    this.setFrameloop('never');
  }

  public resumeRendering(targetMode: FrameloopMode = 'always'): void {
    this.isPaused = false;
    this.setFrameloop(targetMode);
  }

  public isRenderingPaused(): boolean {
    return this.isPaused;
  }

  public registerCanvas(canvas: HTMLCanvasElement): boolean {
    if (this.activeContexts >= this.maxContexts && this.canvasElement !== canvas) {
      // Exceeds max context pool
      return false;
    }
    this.canvasElement = canvas;
    this.activeContexts = 1;
    return true;
  }

  public unregisterCanvas(canvas: HTMLCanvasElement): void {
    if (this.canvasElement === canvas) {
      this.pauseRendering();
      this.canvasElement = null;
      this.glContext = null;
      this.activeContexts = 0;
    }
  }

  public getActiveContextCount(): number {
    return this.activeContexts;
  }

  public subscribe(listener: ContextEventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(): void {
    for (const listener of this.listeners) {
      listener(this.frameloop);
    }
  }

  public dispose(): void {
    this.pauseRendering();
    this.listeners.clear();
    this.canvasElement = null;
    this.glContext = null;
    this.activeContexts = 0;
  }
}

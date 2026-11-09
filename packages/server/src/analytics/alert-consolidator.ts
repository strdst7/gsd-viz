import crypto from 'node:crypto';
import type { Anomaly, ConsolidatedAlert } from '@gsd-viz/shared';
import type { SSEHub } from '../streaming/sse-hub.js';

export interface AlertConsolidatorOptions {
  sseHub?: SSEHub;
  hysteresisMs?: number;
  maxPendingCap?: number;
  onEmit?: (alerts: ConsolidatedAlert[]) => void;
}

/**
 * AlertConsolidator manages a 3.5s hysteresis stabilization window and
 * SHA-256 fingerprint deduplication to eliminate alert fatigue during active agent file writes.
 */
export class AlertConsolidator {
  private sseHub?: SSEHub;
  private hysteresisMs: number;
  private maxPendingCap: number;
  private onEmit?: (alerts: ConsolidatedAlert[]) => void;

  private pendingAnomalies: Anomaly[] = [];
  private stabilizedAlerts: Map<string, ConsolidatedAlert> = new Map();
  private timer: NodeJS.Timeout | null = null;
  private isDisposed = false;

  constructor(options: AlertConsolidatorOptions = {}) {
    this.sseHub = options.sseHub;
    this.hysteresisMs = options.hysteresisMs ?? 3500;
    this.maxPendingCap = options.maxPendingCap ?? 250;
    this.onEmit = options.onEmit;
  }

  /**
   * Deterministic SHA-256 fingerprint based on [anomaly.type, sorted affected nodes, anomaly.title].
   */
  public generateFingerprint(anomaly: Anomaly): string {
    const sortedNodes = [...anomaly.affectedNodes].sort();
    const payload = JSON.stringify([
      anomaly.type,
      sortedNodes.join(','),
      anomaly.title,
    ]);
    return crypto.createHash('sha256').update(payload).digest('hex');
  }

  /**
   * Receives a batch of current anomalies (e.g. from watcher or periodic engine evaluation).
   * Resets/starts the 3.5s hysteresis stabilization timer.
   */
  public updateAnomalies(anomalies: Anomaly[]): void {
    if (this.isDisposed) return;

    // Mitigation T-06-05: Bound pending buffer to prevent memory exhaustion
    this.pendingAnomalies = anomalies.slice(0, this.maxPendingCap);

    // If a timer is already running, clear it (hysteresis resets on new oscillations)
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    // Set stabilization timer
    this.timer = setTimeout(() => {
      this.stabilize();
    }, this.hysteresisMs);

    if (this.timer && typeof this.timer.unref === 'function') {
      this.timer.unref();
    }
  }

  /**
   * Groups anomalies and emits consolidated alerts once stabilized.
   */
  public stabilize(): ConsolidatedAlert[] {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    const consolidated = this.groupAnomalies(this.pendingAnomalies);

    // Update active stabilized map
    this.stabilizedAlerts.clear();
    for (const alert of consolidated) {
      this.stabilizedAlerts.set(alert.fingerprint, alert);
    }

    // Dispatch to SSEHub if provided
    if (this.sseHub) {
      this.sseHub.broadcast('alerts:consolidated', { alerts: consolidated });
    }

    if (this.onEmit) {
      this.onEmit(consolidated);
    }

    return consolidated;
  }

  /**
   * Groups and deduplicates multiple related anomalies into consolidated alerts.
   */
  public groupAnomalies(anomalies: Anomaly[]): ConsolidatedAlert[] {
    const grouped = new Map<string, {
      anomaly: Anomaly;
      fingerprint: string;
      count: number;
      affectedNodes: Set<string>;
      firstSeen: string;
      lastSeen: string;
    }>();

    const now = new Date().toISOString();

    for (const anomaly of anomalies) {
      const fp = this.generateFingerprint(anomaly);
      const existing = grouped.get(fp);

      if (existing) {
        existing.count += 1;
        for (const node of anomaly.affectedNodes) {
          existing.affectedNodes.add(node);
        }
        existing.lastSeen = anomaly.timestamp || now;
      } else {
        grouped.set(fp, {
          anomaly,
          fingerprint: fp,
          count: 1,
          affectedNodes: new Set(anomaly.affectedNodes),
          firstSeen: anomaly.timestamp || now,
          lastSeen: anomaly.timestamp || now,
        });
      }
    }

    const result: ConsolidatedAlert[] = [];
    for (const item of grouped.values()) {
      const { anomaly, fingerprint, count, affectedNodes, firstSeen, lastSeen } = item;
      const nodesList = Array.from(affectedNodes).sort();

      let message = anomaly.description;
      if (count > 1) {
        message = `${count} occurrences: ${anomaly.description}`;
      }

      result.push({
        fingerprint,
        type: anomaly.type,
        severity: anomaly.severity,
        title: anomaly.title,
        message,
        count,
        affectedNodes: nodesList,
        firstSeen,
        lastSeen,
      });
    }

    return result;
  }

  /**
   * Returns current stabilized alerts.
   */
  public getActiveAlerts(): ConsolidatedAlert[] {
    return Array.from(this.stabilizedAlerts.values());
  }

  /**
   * Disposes timer and clears state.
   */
  public dispose(): void {
    this.isDisposed = true;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.pendingAnomalies = [];
    this.stabilizedAlerts.clear();
  }
}

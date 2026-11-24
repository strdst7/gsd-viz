import { useEffect, useRef } from 'react';
import { useProjectStore } from '../store/project-store.ts';
import type { StreamEvent, ProjectSnapshot, Phase, Plan, ConsolidatedAlert } from '@gsd-viz/shared';


interface UseSSEOptions {
  url?: string;
  autoConnect?: boolean;
}

export function useSSE(options: UseSSEOptions = {}) {
  const { url = '/api/events', autoConnect = true } = options;
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<number | NodeJS.Timeout | null>(null);
  const reconnectAttemptsRef = useRef<number>(0);
  const lastEventIdRef = useRef<number>(0);

  const setSnapshot = useProjectStore((s) => s.setSnapshot);
  const updatePhase = useProjectStore((s) => s.updatePhase);
  const updatePlan = useProjectStore((s) => s.updatePlan);
  const setConnectionState = useProjectStore((s) => s.setConnectionState);
  const connectionState = useProjectStore((s) => s.connectionState);
  const setActiveProjectRoot = useProjectStore((s) => s.setActiveProjectRoot);

  const connect = () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    setConnectionState('connecting');

    try {
      const eventSource = new EventSource(url);
      eventSourceRef.current = eventSource;

      eventSource.onopen = () => {
        reconnectAttemptsRef.current = 0;
        setConnectionState('connected');
      };

      eventSource.onmessage = (messageEvent) => {
        try {
          const streamEvent: StreamEvent = JSON.parse(messageEvent.data);

          // Monotonic sequence checking
          if (streamEvent.id && streamEvent.id <= lastEventIdRef.current) {
            // Already processed or out of order
            return;
          }
          if (streamEvent.id) {
            lastEventIdRef.current = streamEvent.id;
          }

          switch (streamEvent.type) {
            case 'STATE_SNAPSHOT':
              setSnapshot(streamEvent.data as ProjectSnapshot);
              if (useProjectStore.getState().isSwitching) {
                useProjectStore.setState({ isSwitching: false });
              }
              break;
            case 'PHASE_UPDATED':
              updatePhase(streamEvent.data as Phase);
              break;
            case 'PLAN_UPDATED':
              updatePlan(streamEvent.data as Plan);
              break;
            case 'project:switched': {
              const payload = streamEvent.data as any;
              const newPath =
                payload?.project?.path ||
                payload?.currentProject?.path ||
                payload?.path;
              if (newPath) {
                setActiveProjectRoot(newPath);
              }
              // Immediately re-fetch project snapshot and reset view state
              fetch('/api/project')
                .then((r) => r.json())
                .then((freshSnapshot: ProjectSnapshot) => {
                  if (freshSnapshot && freshSnapshot.phases) {
                    setSnapshot(freshSnapshot);
                    const firstPhase = freshSnapshot.phases?.[0];
                    const firstMilestone = freshSnapshot.milestones?.[0];
                    useProjectStore.setState({
                      selectedPhaseId: firstPhase ? firstPhase.slug || String(firstPhase.number) : null,
                      selectedMilestoneId: firstMilestone ? firstMilestone.id : null,
                      selectedDocumentPath: null,
                      isDrawerOpen: false,
                    });
                  }
                })
                .catch((err) => console.warn('[SSE] Failed to hydrate snapshot on project:switched:', err));
              useProjectStore.setState({ isSwitching: false });
              break;
            }
            case 'alerts:consolidated':
            case 'ALERTS_CONSOLIDATED': {
              const payload = streamEvent.data as { alerts: ConsolidatedAlert[] };
              if (payload && Array.isArray(payload.alerts)) {
                useProjectStore.getState().setAlerts(payload.alerts);
              }
              break;
            }
            case 'comment:added':
            case 'comment:deleted':
            case 'annotation:created':
            case 'annotation:deleted':
            case 'mention:created':
              useProjectStore.getState().handleCollabSSEEvent(streamEvent.type, streamEvent.data);
              break;
            case 'HEARTBEAT':
              // Heartbeat confirms alive connection
              break;
            default:
              console.warn('[SSE] Unknown event type:', streamEvent.type);
          }
        } catch (err) {
          console.error('[SSE] Failed to parse stream event message:', err);
        }
      };

      eventSource.onerror = () => {
        eventSource.close();
        eventSourceRef.current = null;

        reconnectAttemptsRef.current += 1;
        if (reconnectAttemptsRef.current <= 5) {
          setConnectionState('reconnecting');
        } else {
          setConnectionState('disconnected');
        }

        // Exponential backoff reconnect: 1s, 2s, 4s, capped at 10s
        const backoffMs = Math.min(1000 * Math.pow(1.5, reconnectAttemptsRef.current), 10000);
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current as number);
        }
        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
        }, backoffMs);
      };
    } catch (err) {
      console.error('[SSE] Failed to construct EventSource:', err);
      setConnectionState('disconnected');
    }
  };

  const disconnect = () => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current as number);
      reconnectTimeoutRef.current = null;
    }
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    setConnectionState('disconnected');
  };

  useEffect(() => {
    if (autoConnect) {
      connect();
    }

    return () => {
      disconnect();
    };
  }, [url, autoConnect]);

  return {
    connectionState,
    connect,
    disconnect,
  };
}

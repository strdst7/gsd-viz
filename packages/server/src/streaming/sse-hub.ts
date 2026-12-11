import type { FastifyReply, FastifyRequest } from 'fastify';
import type { StreamEvent, StreamEventType } from '@gsd-viz/shared';

export interface SSEClient {
  id: string;
  reply: FastifyReply;
  connectedAt: Date;
}

export class SSEHub {
  private clients: Map<string, SSEClient> = new Map();
  private eventSeq = 0;
  private ringBuffer: StreamEvent<unknown>[] = [];
  private readonly maxBufferSize = 100;
  private heartbeatTimer: NodeJS.Timeout | null = null;

  constructor(heartbeatIntervalMs = 15000) {
    if (heartbeatIntervalMs > 0) {
      this.heartbeatTimer = setInterval(() => {
        this.sendHeartbeat();
      }, heartbeatIntervalMs);
      this.heartbeatTimer.unref();
    }
  }

  public get clientCount(): number {
    return this.clients.size;
  }

  public get currentSequence(): number {
    return this.eventSeq;
  }

  /**
   * Registers a client connection for SSE streaming.
   */
  public addClient(req: FastifyRequest, reply: FastifyReply): string {
    const clientId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

    // Set standard SSE response headers
    reply.raw.setHeader('Content-Type', 'text/event-stream');
    reply.raw.setHeader('Cache-Control', 'no-cache, no-transform');
    reply.raw.setHeader('Connection', 'keep-alive');
    reply.raw.setHeader('X-Accel-Buffering', 'no');
    reply.raw.flushHeaders();

    const client: SSEClient = {
      id: clientId,
      reply,
      connectedAt: new Date(),
    };

    this.clients.set(clientId, client);

    // Check for Last-Event-ID header and replay buffer if requested
    const lastEventIdHeader = req.headers['last-event-id'];
    if (lastEventIdHeader && typeof lastEventIdHeader === 'string') {
      const lastId = parseInt(lastEventIdHeader, 10);
      if (!Number.isNaN(lastId) && lastId > 0) {
        this.replayFrom(lastId, reply);
      }
    }

    // Handle connection closure
    reply.raw.on('close', () => {
      this.removeClient(clientId);
    });

    return clientId;
  }

  /**
   * Removes client from active subscriber map.
   */
  public removeClient(clientId: string): void {
    this.clients.delete(clientId);
  }

  /**
   * Replays missed events from ring buffer whose IDs are greater than lastId.
   */
  public replayFrom(lastId: number, reply: FastifyReply): void {
    const eventsToReplay = this.ringBuffer.filter((ev) => ev.id > lastId);
    for (const ev of eventsToReplay) {
      this.writeEventToReply(reply, ev);
    }
  }

  /**
   * Broadcasts a typed event to all active clients and stores it in the ring buffer.
   */
  public broadcast<T = unknown>(type: StreamEventType, data: T): StreamEvent<T> {
    this.eventSeq += 1;
    const event: StreamEvent<T> = {
      id: this.eventSeq,
      type,
      timestamp: new Date().toISOString(),
      data,
    };

    // Maintain in-memory ring buffer of the last maxBufferSize events
    this.ringBuffer.push(event as StreamEvent<unknown>);
    if (this.ringBuffer.length > this.maxBufferSize) {
      this.ringBuffer.shift();
    }

    // Push to all connected clients
    for (const [clientId, client] of this.clients.entries()) {
      try {
        this.writeEventToReply(client.reply, event);
      } catch (err) {
        this.removeClient(clientId);
      }
    }

    return event;
  }

  /**
   * Writes raw SSE formatted string to client socket.
   */
  private writeEventToReply(reply: FastifyReply, event: StreamEvent<unknown>): void {
    reply.raw.write(`id: ${event.id}\n`);
    reply.raw.write(`event: ${event.type}\n`);
    reply.raw.write(`data: ${JSON.stringify(event.data)}\n\n`);
  }

  /**
   * Emits regular SSE comment heartbeat (: ping\n\n) to keep connection alive.
   */
  public sendHeartbeat(): void {
    for (const [clientId, client] of this.clients.entries()) {
      try {
        client.reply.raw.write(': ping\n\n');
      } catch (err) {
        this.removeClient(clientId);
      }
    }
  }

  public getBufferedEvents(): StreamEvent<unknown>[] {
    return [...this.ringBuffer];
  }

  public close(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    this.clients.clear();
  }
}

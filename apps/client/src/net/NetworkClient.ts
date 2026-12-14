import type { ClientMessage, ServerMessage } from '@final-quest/shared';

export type ConnectionStatus = 'offline' | 'connecting' | 'online';

export class NetworkClient {
  private ws: WebSocket | null = null;
  status: ConnectionStatus = 'offline';
  playerId: string | null = null;

  onStatusChange?: (status: ConnectionStatus) => void;
  onMessage?: (msg: ServerMessage) => void;

  connect(url: string, name: string, characterAssetId: string, zoneId: string) {
    this.disconnect();
    this.setStatus('connecting');

    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        this.setStatus('online');
        this.send({ type: 'join', name, characterAssetId, zoneId });
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as ServerMessage;
          if (msg.type === 'welcome') {
            this.playerId = msg.playerId;
          }
          this.onMessage?.(msg);
        } catch {
          // ignore malformed packet
        }
      };

      ws.onerror = () => {
        this.setStatus('offline');
      };

      ws.onclose = () => {
        this.ws = null;
        this.setStatus('offline');
      };
    } catch {
      this.setStatus('offline');
    }
  }

  send(msg: ClientMessage) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.playerId = null;
    this.setStatus('offline');
  }

  private setStatus(next: ConnectionStatus) {
    this.status = next;
    this.onStatusChange?.(next);
  }
}

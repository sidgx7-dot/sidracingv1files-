export interface RemotePlayer {
  id: string;
  name: string;
  carId: string;
  bodyColor: string;
  accentColor: string;
  posX: number;
  posY: number;
  posZ: number;
  headingRad: number;
  speedKmh: number;
  progressM: number;
  isBoosting: boolean;
  finished: boolean;
  finishTimeMs: number | null;
  lastUpdateMs?: number;
}

export interface RoomSnapshot {
  code: string;
  trackId: string;
  hostId: string;
  status: 'lobby' | 'countdown' | 'racing';
  startTimeMs: number;
  players: RemotePlayer[];
}

export interface PublicRoomSummary {
  code: string;
  trackId: string;
  status: string;
  playerCount: number;
  maxPlayers: number;
}

type Listener = () => void;

class MultiplayerClient {
  private ws: WebSocket | null = null;
  private listeners = new Set<Listener>();
  private lastStateSentMs = 0;
  private lastSentX = NaN;
  private lastSentZ = NaN;
  private lastSentHeading = NaN;
  private lastSentSpeed = NaN;
  private lastSentBoost = false;
  private reconnectAttempts = 0;
  private reconnectTimer: number | null = null;
  private manualDisconnect = false;

  public connected = false;
  public reconnecting = false;
  public playerId: string | null = null;
  public room: RoomSnapshot | null = null;
  public errorMessage: string | null = null;
  public lastPacketRateHz = 0;
  public remotePlayers = new Map<string, RemotePlayer>();
  public onRaceStart: ((trackId: string, startTimeMs: number) => void) | null = null;
  public onRoomEvent:
    | ((event: 'joined' | 'left' | 'started' | 'playerChanged', room: RoomSnapshot | null, prevCode?: string) => void)
    | null = null;

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  connect(): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      try {
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const url = `${proto}//${window.location.host}/ws`;
        const ws = new WebSocket(url);
        this.ws = ws;

        const timer = window.setTimeout(() => {
          reject(new Error('Multiplayer server connection timed out.'));
        }, 5000);

        ws.onopen = () => {
          clearTimeout(timer);
          if (this.reconnectTimer !== null) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
          }
          this.connected = true;
          this.reconnecting = false;
          this.reconnectAttempts = 0;
          this.manualDisconnect = false;
          this.errorMessage = null;
          this.emit();
          resolve();
        };

        ws.onmessage = (evt) => {
          this.handleMessage(evt.data);
        };

        ws.onclose = () => {
          clearTimeout(timer);
          this.connected = false;
          this.ws = null;
          if (!this.manualDisconnect && this.room && this.reconnectAttempts < 5) {
            this.reconnecting = true;
            const delayMs = Math.min(8000, 600 * Math.pow(1.8, this.reconnectAttempts));
            this.reconnectAttempts++;
            this.reconnectTimer = window.setTimeout(() => {
              this.reconnectTimer = null;
              this.connect().catch(() => {});
            }, delayMs);
          }
          this.emit();
        };

        ws.onerror = () => {
          clearTimeout(timer);
          this.errorMessage = 'Could not connect to multiplayer server.';
          this.connected = false;
          this.emit();
          reject(new Error(this.errorMessage));
        };
      } catch (err) {
        reject(err);
      }
    });
  }

  private handleMessage(raw: string) {
    let msg: any;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    switch (msg.type) {
      case 'welcome':
        this.playerId = msg.playerId;
        break;
      case 'error':
        this.errorMessage = String(msg.message || 'Multiplayer error.');
        break;
      case 'room:joined':
        this.playerId = msg.playerId;
        this.room = msg.room;
        this.errorMessage = null;
        this.remotePlayers.clear();
        for (const p of msg.room.players as RemotePlayer[]) {
          if (p.id !== this.playerId) this.remotePlayers.set(p.id, p);
        }
        this.onRoomEvent?.('joined', this.room);
        break;
      case 'player:joined':
        if (this.room && msg.player && msg.player.id !== this.playerId) {
          if (!this.room.players.some((p) => p.id === msg.player.id)) {
            this.room.players.push(msg.player);
          }
          this.remotePlayers.set(msg.player.id, msg.player);
          this.onRoomEvent?.('playerChanged', this.room);
        }
        break;
      case 'player:meta':
        if (this.room && msg.player) {
          this.room.players = this.room.players.map((p) => (p.id === msg.player.id ? msg.player : p));
          if (msg.player.id !== this.playerId) this.remotePlayers.set(msg.player.id, msg.player);
        }
        break;
      case 'player:left':
        if (this.room) {
          this.room.players = this.room.players.filter((p) => p.id !== msg.playerId);
          this.room.hostId = msg.hostId || this.room.hostId;
        }
        this.remotePlayers.delete(msg.playerId);
        this.onRoomEvent?.('playerChanged', this.room);
        break;
      case 'race:start':
        if (this.room) {
          this.room.status = 'racing';
          this.room.startTimeMs = msg.startTimeMs;
        }
        this.onRoomEvent?.('started', this.room);
        this.onRaceStart?.(msg.trackId, msg.startTimeMs);
        break;
      case 'player:state': {
        const existing = this.remotePlayers.get(msg.id);
        if (existing) {
          existing.posX = msg.posX;
          existing.posY = msg.posY;
          existing.posZ = msg.posZ;
          existing.headingRad = msg.headingRad;
          existing.speedKmh = msg.speedKmh;
          existing.progressM = msg.progressM;
          existing.isBoosting = msg.isBoosting;
          existing.lastUpdateMs = performance.now();
        }
        return;
      }
      case 'player:finished':
        if (this.room) {
          this.room.players = this.room.players.map((p) =>
            p.id === msg.id ? { ...p, finished: true, finishTimeMs: msg.timeMs } : p
          );
        }
        break;
    }

    this.emit();
  }

  private send(payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  async createRoom(trackId: string, name: string, carId: string, bodyColor: string, accentColor: string) {
    await this.connect();
    this.send({ type: 'room:create', trackId, name, carId, bodyColor, accentColor });
  }

  async joinRoom(code: string, name: string, carId: string, bodyColor: string, accentColor: string) {
    await this.connect();
    this.send({ type: 'room:join', code, name, carId, bodyColor, accentColor });
  }

  async quickMatch(trackId: string, name: string, carId: string, bodyColor: string, accentColor: string) {
    await this.connect();
    this.send({ type: 'room:quick', trackId, name, carId, bodyColor, accentColor });
  }

  updateMeta(name: string, carId: string, bodyColor: string, accentColor: string) {
    this.send({ type: 'player:updateMeta', name, carId, bodyColor, accentColor });
  }

  startRace() {
    this.send({ type: 'race:start' });
  }

  leaveRoom() {
    this.manualDisconnect = true;
    this.reconnecting = false;
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    const prevCode = this.room?.code;
    this.send({ type: 'room:leave' });
    this.room = null;
    this.remotePlayers.clear();
    this.lastSentX = NaN;
    this.lastSentZ = NaN;
    this.lastSentHeading = NaN;
    this.lastSentSpeed = NaN;
    this.lastPacketRateHz = 0;
    this.onRoomEvent?.('left', null, prevCode);
    this.emit();
  }

  sendState(state: {
    posX: number;
    posY: number;
    posZ: number;
    headingRad: number;
    speedKmh: number;
    progressM: number;
    isBoosting: boolean;
  }) {
    if (!this.room || !this.connected) return;
    const now = performance.now();
    const isMoving = state.speedKmh > 1.0;
    const minIntervalMs = isMoving ? 50 : 220;
    const elapsedMs = now - this.lastStateSentMs;
    if (elapsedMs < minIntervalMs) return;

    const qx = Math.round(state.posX * 100) / 100;
    const qy = Math.round(state.posY * 100) / 100;
    const qz = Math.round(state.posZ * 100) / 100;
    const qh = Math.round(state.headingRad * 1000) / 1000;
    const qs = Math.round(state.speedKmh * 10) / 10;
    const qp = Math.round(state.progressM * 10) / 10;

    if (
      elapsedMs < 600 &&
      Math.abs(qx - this.lastSentX) < 0.04 &&
      Math.abs(qz - this.lastSentZ) < 0.04 &&
      Math.abs(qh - this.lastSentHeading) < 0.01 &&
      Math.abs(qs - this.lastSentSpeed) < 0.5 &&
      state.isBoosting === this.lastSentBoost
    ) {
      return;
    }

    this.lastPacketRateHz = elapsedMs > 0 ? Math.min(60, Math.round(1000 / elapsedMs)) : 20;
    this.lastStateSentMs = now;
    this.lastSentX = qx;
    this.lastSentZ = qz;
    this.lastSentHeading = qh;
    this.lastSentSpeed = qs;
    this.lastSentBoost = state.isBoosting;
    this.send({
      type: 'player:state',
      posX: qx,
      posY: qy,
      posZ: qz,
      headingRad: qh,
      speedKmh: qs,
      progressM: qp,
      isBoosting: state.isBoosting,
    });
  }

  sendFinish(timeMs: number) {
    this.send({ type: 'race:finish', timeMs });
  }

  async fetchPublicRooms(): Promise<PublicRoomSummary[]> {
    try {
      const res = await fetch('/api/rooms');
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data.rooms) ? data.rooms : [];
    } catch {
      return [];
    }
  }
}

export const multiplayerClient = new MultiplayerClient();

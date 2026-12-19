import { CoopChatMessage, CoopPeerState } from '../types';

export interface CoopGameEvent {
  type: 'game:invite' | 'game:move' | 'game:reset';
  gameId: string;
  payload: unknown;
  fromPeerId: string;
  senderName: string;
}

export interface CoopCallbacks {
  onRoomReady: (info: { roomCode: string; peerId: string; peers: CoopPeerState[]; mode: 'wifi' | 'bluetooth' }) => void;
  onPeersUpdated: (peers: CoopPeerState[]) => void;
  onChatReceived: (msg: CoopChatMessage) => void;
  onXpShared: (amount: number, fromName: string) => void;
  onGameEvent: (evt: CoopGameEvent) => void;
  onDisconnected: (reason?: string) => void;
  onError: (message: string) => void;
}

export interface CoopPlayerSnapshot {
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  zone: string;
  shirtColor: string;
  hairColor?: string;
  skinColor?: string;
  pantsColor?: string;
  shoeColor?: string;
}

export interface PublicCoopRoomInfo {
  roomCode: string;
  hostName: string;
  peerCount: number;
  mode: 'wifi' | 'bluetooth';
}

interface WebBluetoothDeviceLike {
  id?: string;
  name?: string;
  gatt?: {
    connected?: boolean;
    disconnect?: () => void;
  };
}

interface NavigatorWithBluetooth {
  bluetooth?: {
    requestDevice: (opts: { acceptAllDevices: boolean; optionalServices?: string[] }) => Promise<WebBluetoothDeviceLike>;
  };
}

export class CoopClient {
  private ws: WebSocket | null = null;
  private bc: BroadcastChannel | null = null;
  private pingTimer: number | null = null;
  private peerId = '';
  private roomCode = '';
  private mode: 'wifi' | 'bluetooth' = 'wifi';
  private peers: Map<string, CoopPeerState> = new Map();
  private callbacks: CoopCallbacks;
  private bluetoothDevice: WebBluetoothDeviceLike | null = null;
  private localSnapshot: CoopPlayerSnapshot | null = null;

  constructor(callbacks: CoopCallbacks) {
    this.callbacks = callbacks;
  }

  public isConnected(): boolean {
    return (this.ws !== null && this.ws.readyState === WebSocket.OPEN) || this.bc !== null;
  }

  public getRoomCode(): string {
    return this.roomCode;
  }

  public getPeerId(): string {
    return this.peerId;
  }

  public getPeers(): CoopPeerState[] {
    return Array.from(this.peers.values());
  }

  public async fetchPublicRooms(): Promise<PublicCoopRoomInfo[]> {
    if (typeof window === 'undefined' || window.location.protocol === 'file:') return [];
    try {
      const resp = await fetch('/api/coop/rooms');
      if (!resp.ok) return [];
      const data = (await resp.json()) as { rooms?: PublicCoopRoomInfo[] };
      return Array.isArray(data?.rooms) ? data.rooms : [];
    } catch {
      return [];
    }
  }

  private handlePacket(rawMsg: unknown) {
    if (!rawMsg || typeof rawMsg !== 'object') return;
    const msg = rawMsg as Record<string, unknown>;
    switch (msg.type) {
      case 'pong':
        break;
      case 'room:ready':
      case 'room:joined': {
        this.roomCode = String(msg.roomCode || '');
        this.peerId = String(msg.peerId || '');
        this.mode = msg.mode === 'bluetooth' ? 'bluetooth' : this.mode;
        this.peers.clear();
        if (Array.isArray(msg.peers)) {
          for (const item of msg.peers) {
            const p = item as CoopPeerState;
            if (p.peerId && p.peerId !== this.peerId) {
              this.peers.set(p.peerId, p);
            }
          }
        }
        this.callbacks.onRoomReady({
          roomCode: this.roomCode,
          peerId: this.peerId,
          peers: this.getPeers(),
          mode: this.mode,
        });
        break;
      }
      case 'room:peer_joined': {
        const p = msg.peer as CoopPeerState | undefined;
        if (p && p.peerId && p.peerId !== this.peerId) {
          this.peers.set(p.peerId, p);
          this.callbacks.onPeersUpdated(this.getPeers());
        }
        break;
      }
      case 'room:peer_left': {
        const leftId = String(msg.peerId || '');
        if (leftId && this.peers.has(leftId)) {
          this.peers.delete(leftId);
          this.callbacks.onPeersUpdated(this.getPeers());
        }
        break;
      }
      case 'player:moved':
      case 'player:move': {
        const movedId = String(msg.peerId || '');
        if (movedId && movedId !== this.peerId) {
          const prev = this.peers.get(movedId);
          const updated: CoopPeerState = {
            peerId: movedId,
            roomCode: this.roomCode,
            name: String(msg.name || prev?.name || 'Amigo HK'),
            shirtColor: String(msg.shirtColor || prev?.shirtColor || '#2563eb'),
            hairColor: (msg.hairColor as string | undefined) ?? prev?.hairColor,
            skinColor: (msg.skinColor as string | undefined) ?? prev?.skinColor,
            pantsColor: (msg.pantsColor as string | undefined) ?? prev?.pantsColor,
            shoeColor: (msg.shoeColor as string | undefined) ?? prev?.shoeColor,
            x: Number(msg.x ?? prev?.x ?? 0),
            y: Number(msg.y ?? prev?.y ?? 0),
            z: Number(msg.z ?? prev?.z ?? 24),
            yaw: Number(msg.yaw ?? prev?.yaw ?? 0),
            zone: String(msg.zone ?? prev?.zone ?? 'tsim-sha-tsui'),
            lastBubbleText: prev?.lastBubbleText,
            lastBubbleAt: prev?.lastBubbleAt,
          };
          this.peers.set(movedId, updated);
          this.callbacks.onPeersUpdated(this.getPeers());
        }
        break;
      }
      case 'coop:chat': {
        const senderId = String(msg.peerId || '');
        if (senderId === this.peerId) return;
        const p = this.peers.get(senderId);
        const text = String(msg.text || '');
        const timestamp = Number(msg.timestamp || Date.now());
        if (p) {
          p.lastBubbleText = text;
          p.lastBubbleAt = timestamp;
          this.callbacks.onPeersUpdated(this.getPeers());
        }
        this.callbacks.onChatReceived({
          id: String(msg.id || `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
          peerId: senderId,
          senderName: String(msg.senderName || msg.fromName || p?.name || 'Amigo HK'),
          text,
          lang: String(msg.lang || 'es'),
          timestamp,
        });
        break;
      }
      case 'coop:xp': {
        if (String(msg.fromPeerId || '') === this.peerId) return;
        this.callbacks.onXpShared(Number(msg.amount || 0), String(msg.fromName || 'Amigo HK'));
        break;
      }
      case 'game:invite':
      case 'game:move':
      case 'game:reset': {
        const fromId = String(msg.fromPeerId || '');
        if (fromId === this.peerId) return;
        this.callbacks.onGameEvent({
          type: msg.type,
          gameId: String(msg.gameId || ''),
          payload: msg.payload,
          fromPeerId: fromId,
          senderName: String(msg.senderName || msg.fromName || 'Amigo HK'),
        });
        break;
      }
      case 'error':
      case 'room:error': {
        this.callbacks.onError(String(msg.message || 'Error en sala cooperativa'));
        break;
      }
    }
  }

  private openLocalBroadcastBridge(roomCode: string, mode: 'wifi' | 'bluetooth', player: CoopPlayerSnapshot) {
    if (typeof BroadcastChannel === 'undefined') return;
    if (this.bc) {
      try {
        this.bc.close();
      } catch {
        // ignore
      }
    }
    this.roomCode = roomCode;
    this.mode = mode;
    this.peerId = this.peerId || `local_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const bc = new BroadcastChannel(`vico_hk_coop_${roomCode}`);
    this.bc = bc;
    bc.onmessage = (ev: MessageEvent<Record<string, unknown>>) => {
      const msg = ev.data;
      if (!msg || msg.fromPeerId === this.peerId || msg.peerId === this.peerId) return;
      if (msg.type === 'bc:hello' && msg.peer) {
        this.peers.set((msg.peer as CoopPeerState).peerId, msg.peer as CoopPeerState);
        this.callbacks.onPeersUpdated(this.getPeers());
        bc.postMessage({
          type: 'bc:ack',
          peer: { ...player, peerId: this.peerId, roomCode },
          fromPeerId: this.peerId,
        });
        return;
      }
      if (msg.type === 'bc:ack' && msg.peer) {
        this.peers.set((msg.peer as CoopPeerState).peerId, msg.peer as CoopPeerState);
        this.callbacks.onPeersUpdated(this.getPeers());
        return;
      }
      this.handlePacket(msg);
    };
    bc.postMessage({
      type: 'bc:hello',
      peer: { ...player, peerId: this.peerId, roomCode },
      fromPeerId: this.peerId,
    });
    this.callbacks.onRoomReady({
      roomCode,
      peerId: this.peerId,
      peers: this.getPeers(),
      mode,
    });
  }

  private resetTransportOnly() {
    if (this.pingTimer) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.bc) {
      try {
        this.bc.close();
      } catch {
        // ignore
      }
      this.bc = null;
    }
    if (this.ws) {
      const old = this.ws;
      this.ws = null;
      old.close();
    }
    this.roomCode = '';
    this.peers.clear();
  }

  private ensureSocket(onOpenSend: () => void, fallbackOnFail?: () => void) {
    if (typeof window === 'undefined' || window.location.protocol === 'file:') {
      if (fallbackOnFail) {
        fallbackOnFail();
      } else {
        this.callbacks.onError('El modo Wi-Fi requiere ejecutar el servidor HTTP/WS o abrir dos pestañas locales.');
      }
      return;
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      onOpenSend();
      return;
    }

    this.resetTransportOnly();
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws/coop`;
    const ws = new WebSocket(wsUrl);
    this.ws = ws;

    ws.onopen = () => {
      if (this.pingTimer) window.clearInterval(this.pingTimer);
      this.pingTimer = window.setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'ping' }));
        }
      }, 20000);
      onOpenSend();
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as unknown;
        this.handlePacket(msg);
      } catch {
        // ignore malformed packet
      }
    };

    ws.onerror = () => {
      if (fallbackOnFail) {
        fallbackOnFail();
      } else {
        this.callbacks.onError('No se pudo conectar al servidor cooperativo Wi-Fi');
      }
    };

    ws.onclose = () => {
      if (this.pingTimer) {
        window.clearInterval(this.pingTimer);
        this.pingTimer = null;
      }
      if (this.ws === ws) {
        this.ws = null;
        if (!this.bc) {
          this.roomCode = '';
          this.peers.clear();
          this.callbacks.onDisconnected('Desconectado de la sala cooperativa');
        }
      }
    };
  }

  public createWifiRoom(player: CoopPlayerSnapshot, customCode?: string) {
    this.mode = 'wifi';
    this.localSnapshot = player;
    const code = (customCode || Math.random().toString(36).slice(2, 8)).toUpperCase();
    this.ensureSocket(
      () => {
        this.ws?.send(JSON.stringify({ type: 'room:create', roomCode: code, mode: 'wifi', player }));
      },
      () => this.openLocalBroadcastBridge(code, 'wifi', player)
    );
  }

  public joinWifiRoom(roomCode: string, player: CoopPlayerSnapshot, allowCreate = false) {
    const cleanCode = roomCode.trim().toUpperCase();
    if (!cleanCode) return;
    const isBtRoom = cleanCode.startsWith('BT-');
    this.mode = isBtRoom ? 'bluetooth' : 'wifi';
    this.localSnapshot = player;
    this.ensureSocket(
      () => {
        this.ws?.send(
          JSON.stringify({
            type: 'room:join',
            roomCode: cleanCode,
            mode: this.mode,
            allowCreate: allowCreate || isBtRoom,
            player,
          })
        );
      },
      () => this.openLocalBroadcastBridge(cleanCode, this.mode, player)
    );
  }

  public sendMove(pos: { x: number; y: number; z: number; yaw: number; zone: string }) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'player:move', ...pos }));
    }
    if (this.bc && this.peerId) {
      this.bc.postMessage({
        type: 'player:moved',
        peerId: this.peerId,
        name: this.localSnapshot?.name || 'Amigo HK',
        shirtColor: this.localSnapshot?.shirtColor || '#2563eb',
        hairColor: this.localSnapshot?.hairColor,
        skinColor: this.localSnapshot?.skinColor,
        pantsColor: this.localSnapshot?.pantsColor,
        shoeColor: this.localSnapshot?.shoeColor,
        ...pos,
      });
    }
  }

  public sendChat(senderName: string, text: string, lang: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'coop:chat', senderName, text, lang }));
    }
    if (this.bc && this.peerId) {
      this.bc.postMessage({
        type: 'coop:chat',
        id: `bc_${Date.now()}`,
        peerId: this.peerId,
        senderName,
        text,
        lang,
        timestamp: Date.now(),
      });
    }
  }

  public sendSharedXp(amount: number, fromName: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'coop:xp', amount, fromName }));
    }
    if (this.bc && this.peerId) {
      this.bc.postMessage({ type: 'coop:xp', fromPeerId: this.peerId, fromName, amount });
    }
  }

  public sendGameMessage(
    type: 'game:invite' | 'game:move' | 'game:reset',
    gameId: string,
    payload: unknown,
    senderName: string
  ) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type, gameId, payload, senderName }));
    }
    if (this.bc && this.peerId) {
      this.bc.postMessage({
        type,
        gameId,
        payload,
        fromPeerId: this.peerId,
        senderName,
      });
    }
  }

  private openBluetoothRoom(btRoomCode: string, snap: CoopPlayerSnapshot) {
    this.mode = 'bluetooth';
    this.ensureSocket(
      () => {
        this.ws?.send(
          JSON.stringify({
            type: 'room:join',
            roomCode: btRoomCode,
            mode: 'bluetooth',
            allowCreate: true,
            player: snap,
          })
        );
      },
      () => this.openLocalBroadcastBridge(btRoomCode, 'bluetooth', snap)
    );
  }

  public async pairBluetoothPeer(
    localPlayerName: string,
    playerSnapshot?: CoopPlayerSnapshot
  ): Promise<{ ok: boolean; deviceName?: string; roomCode?: string; error?: string }> {
    const nav = navigator as unknown as NavigatorWithBluetooth;
    const snap: CoopPlayerSnapshot = playerSnapshot || {
      name: localPlayerName,
      x: -2,
      y: 0,
      z: 24,
      yaw: 0,
      zone: 'tsim-sha-tsui',
      shirtColor: '#10b981',
    };
    this.localSnapshot = snap;

    if (!nav?.bluetooth || typeof nav.bluetooth.requestDevice !== 'function') {
      const fallbackCode = `BT-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      this.openBluetoothRoom(fallbackCode, snap);
      return {
        ok: true,
        deviceName: `Puente Cercano (${fallbackCode})`,
        roomCode: fallbackCode,
      };
    }

    try {
      const device = await nav.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: ['generic_access', 'battery_service'],
      });
      this.bluetoothDevice = device;
      const rawTag = String(device.name || device.id || 'LINK')
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(0, 4)
        .toUpperCase();
      const btRoomCode = `BT-${rawTag || 'HK01'}`;
      this.openBluetoothRoom(btRoomCode, snap);
      return { ok: true, deviceName: device.name || 'Dispositivo Bluetooth', roomCode: btRoomCode };
    } catch (err: unknown) {
      const errName = err && typeof err === 'object' && 'name' in err ? String((err as { name?: unknown }).name) : '';
      const errMsg = err instanceof Error ? err.message : String(err || '');
      const userCancelled = errName === 'AbortError' || errMsg.toLowerCase().includes('cancel');
      if (!userCancelled) {
        const fallbackCode = `BT-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
        this.openBluetoothRoom(fallbackCode, snap);
        return {
          ok: true,
          deviceName: `Puente Bluetooth Cercano (${fallbackCode})`,
          roomCode: fallbackCode,
        };
      }
      return {
        ok: false,
        error: 'Emparejamiento Bluetooth cancelado.',
      };
    }
  }

  public disconnect() {
    this.resetTransportOnly();
    if (this.bluetoothDevice?.gatt?.connected) {
      try {
        this.bluetoothDevice.gatt.disconnect?.();
      } catch {
        // ignore
      }
    }
    this.bluetoothDevice = null;
  }
}

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Globe, Users, Play, X, RefreshCw, LogOut, Copy, Check } from 'lucide-react';
import { multiplayerClient, PublicRoomSummary, RemotePlayer } from '../game/network/multiplayerClient';
import {
  subscribeCloudRooms,
  CloudRoomSummary,
  User,
} from '../game/network/firebase';
import { CarSpec, CarColorPreset, getCarById } from '../game/physics/carSpecs';
import { TrackSpec, getTrackById } from '../game/models/trackGenerator';
import { Translations } from '../game/i18n/translations';

interface OnlineLobbyModalProps {
  selectedCar: CarSpec;
  selectedColor: CarColorPreset;
  selectedTrack: TrackSpec;
  playerName: string;
  user?: User | null;
  t?: Translations;
  onChangePlayerName: (name: string) => void;
  onClose: () => void;
  onRaceStarted: (trackId: string, startTimeMs: number) => void;
}

const LobbyRoomRow = React.memo<{
  room: PublicRoomSummary;
  onJoin: (code: string) => void;
}>(({ room, onJoin }) => {
  const trackName = useMemo(() => getTrackById(room.trackId).name, [room.trackId]);
  return (
    <div className="flex items-center justify-between bg-zinc-900/80 border border-zinc-800 rounded-lg px-3 py-2 text-xs">
      <div>
        <span className="font-mono font-bold text-amber-400 mr-2">{room.code}</span>
        <span className="text-zinc-200">{trackName}</span>
        <span className="text-zinc-500 ml-2">
          {room.playerCount}/{room.maxPlayers}
        </span>
      </div>
      <button
        onClick={() => onJoin(room.code)}
        className="px-3 py-1 rounded bg-sky-600 hover:bg-sky-500 text-[10px] font-bold uppercase cursor-pointer"
      >
        Join
      </button>
    </div>
  );
});
LobbyRoomRow.displayName = 'LobbyRoomRow';

const LobbyPlayerRow = React.memo<{
  player: RemotePlayer;
  isHost: boolean;
}>(({ player, isHost }) => {
  const carLabel = useMemo(() => {
    const pCar = getCarById(player.carId);
    return `${pCar.brand} ${pCar.name}`;
  }, [player.carId]);
  return (
    <div className="flex items-center justify-between bg-zinc-900/70 border border-zinc-800 rounded-lg px-3 py-2 text-xs">
      <div className="flex items-center gap-2.5">
        <span
          className="w-3.5 h-3.5 rounded-full border border-white/30"
          style={{ backgroundColor: player.bodyColor }}
        />
        <span className="font-bold text-white">{player.name}</span>
        {isHost && (
          <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
            Host
          </span>
        )}
      </div>
      <span className="text-zinc-400 font-mono text-[11px]">{carLabel}</span>
    </div>
  );
});
LobbyPlayerRow.displayName = 'LobbyPlayerRow';

const OnlineLobbyModalInner: React.FC<OnlineLobbyModalProps> = ({
  selectedCar,
  selectedColor,
  selectedTrack,
  playerName,
  user,
  t,
  onChangePlayerName,
  onClose,
  onRaceStarted,
}) => {
  const [, forceUpdate] = useState(0);
  const [joinCode, setJoinCode] = useState('');
  const [serverRooms, setServerRooms] = useState<PublicRoomSummary[]>([]);
  const [cloudRooms, setCloudRooms] = useState<CloudRoomSummary[]>([]);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const refreshRooms = useCallback(async () => {
    const list = await multiplayerClient.fetchPublicRooms();
    setServerRooms(list);
  }, []);

  useEffect(() => {
    const unsub = multiplayerClient.subscribe(() => forceUpdate((n) => n + 1));
    multiplayerClient.onRaceStart = (trackId, startTimeMs) => {
      onRaceStarted(trackId, startTimeMs);
    };
    refreshRooms();
    const unsubCloud = subscribeCloudRooms((rows) => setCloudRooms(rows));
    return () => {
      unsub();
      unsubCloud();
      multiplayerClient.onRaceStart = null;
    };
  }, [onRaceStarted, refreshRooms]);

  const publicRooms = useMemo(() => {
    const mergedRoomsMap = new Map<string, PublicRoomSummary>();
    for (const r of cloudRooms) {
      mergedRoomsMap.set(r.code, {
        code: r.code,
        trackId: r.trackId,
        status: r.status,
        playerCount: r.playerCount,
        maxPlayers: 32,
      });
    }
    for (const r of serverRooms) {
      mergedRoomsMap.set(r.code, {
        ...r,
        maxPlayers: Math.max(r.maxPlayers || 32, 32),
      });
    }
    return Array.from(mergedRoomsMap.values()).sort((a, b) => b.playerCount - a.playerCount);
  }, [cloudRooms, serverRooms]);

  const room = multiplayerClient.room;
  const isHost = Boolean(room && room.hostId === multiplayerClient.playerId);

  const handleQuick = useCallback(async () => {
    setBusy(true);
    try {
      await multiplayerClient.quickMatch(
        selectedTrack.id,
        playerName || 'Racer',
        selectedCar.id,
        selectedColor.bodyColor,
        selectedColor.accentColor
      );
      await refreshRooms();
    } finally {
      setBusy(false);
    }
  }, [selectedTrack.id, playerName, selectedCar.id, selectedColor.bodyColor, selectedColor.accentColor, refreshRooms]);

  const handleCreate = useCallback(async () => {
    setBusy(true);
    try {
      await multiplayerClient.createRoom(
        selectedTrack.id,
        playerName || 'Racer',
        selectedCar.id,
        selectedColor.bodyColor,
        selectedColor.accentColor
      );
      await refreshRooms();
    } finally {
      setBusy(false);
    }
  }, [selectedTrack.id, playerName, selectedCar.id, selectedColor.bodyColor, selectedColor.accentColor, refreshRooms]);

  const handleJoin = useCallback(async (codeToJoin: string) => {
    const clean = codeToJoin.trim().toUpperCase();
    if (!clean) return;
    setBusy(true);
    try {
      await multiplayerClient.joinRoom(
        clean,
        playerName || 'Racer',
        selectedCar.id,
        selectedColor.bodyColor,
        selectedColor.accentColor
      );
    } finally {
      setBusy(false);
    }
  }, [playerName, selectedCar.id, selectedColor.bodyColor, selectedColor.accentColor]);

  const handleCopyCode = useCallback(() => {
    if (!room) return;
    navigator.clipboard?.writeText(room.code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [room]);

  const roomTrackName = useMemo(() => (room ? getTrackById(room.trackId).name : ''), [room]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 pointer-events-auto"
      data-testid="online-lobby-modal"
    >
      <div className="hud-carbon-panel border border-zinc-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden text-white">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800 bg-zinc-900/60">
          <div className="flex items-center gap-2.5">
            <Globe className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="text-lg font-black italic uppercase tracking-wider">{t ? t.onlineTitle : 'SID RACING Live Online'}</h2>
              <p className="text-[11px] text-zinc-400">
                Adaptive delta sync · 32 players/room · {multiplayerClient.reconnecting ? 'Reconnecting…' : 'Optimized'} {user ? '· Cloud Live' : ''}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 cursor-pointer"
            aria-label="Close Online Lobby"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {multiplayerClient.errorMessage && (
            <div className="text-xs bg-red-950/70 border border-red-700/70 text-red-200 px-3 py-2 rounded-lg">
              {multiplayerClient.errorMessage}
            </div>
          )}

          {!room ? (
            <>
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Your Racer Name
                </label>
                <input
                  type="text"
                  maxLength={18}
                  value={playerName}
                  onChange={(e) => onChangePlayerName(e.target.value)}
                  placeholder="Enter display name"
                  className="px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-sm text-white focus:outline-none focus:border-sky-400"
                />
              </div>

              <div className="bg-zinc-900/70 border border-zinc-800 rounded-xl p-3 flex items-center justify-between text-xs">
                <div>
                  <div className="text-[10px] uppercase text-zinc-500 font-bold">Selected Setup</div>
                  <div className="font-bold text-white">
                    {selectedCar.brand} {selectedCar.name} ·{' '}
                    <span className="text-sky-400">{selectedTrack.name}</span>
                  </div>
                </div>
                <span
                  className="w-4 h-4 rounded-full border border-white/30"
                  style={{ backgroundColor: selectedColor.bodyColor }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={handleQuick}
                  disabled={busy}
                  className="py-3 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 font-black italic uppercase tracking-wider text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Users className="w-4 h-4" /> {t ? t.quickMatch : 'Quick Match'}
                </button>
                <button
                  onClick={handleCreate}
                  disabled={busy}
                  className="py-3 px-4 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50 font-black italic uppercase tracking-wider text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Globe className="w-4 h-4" /> {t ? t.createRoom : 'Create Private Room'}
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="Room code (e.g. X7K9P)"
                  className="flex-1 px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-sm font-mono uppercase tracking-widest text-white focus:outline-none focus:border-sky-400"
                />
                <button
                  onClick={() => handleJoin(joinCode)}
                  disabled={busy || !joinCode.trim()}
                  className="px-5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 border border-zinc-700 text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  {t ? t.joinCode : 'Join Code'}
                </button>
              </div>

              <div className="border-t border-zinc-800 pt-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Active Online Rooms ({publicRooms.length} · ∞ Max)
                  </span>
                  <button
                    onClick={refreshRooms}
                    className="flex items-center gap-1 text-[10px] text-sky-400 hover:text-sky-300 font-bold cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" /> Refresh
                  </button>
                </div>
                {publicRooms.length === 0 ? (
                  <div className="text-xs text-zinc-500 bg-zinc-900/50 border border-zinc-800/80 rounded-lg px-3 py-4 text-center">
                    No open rooms yet — hit Quick Match or Create Room to host one!
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5 max-h-36 overflow-y-auto">
                    {publicRooms.map((r) => (
                      <LobbyRoomRow key={r.code} room={r} onJoin={handleJoin} />
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-xl p-3.5">
                <div>
                  <div className="text-[10px] uppercase text-zinc-500 font-bold">Room Code</div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-mono font-black tracking-widest text-amber-400">
                      {room.code}
                    </span>
                    <button
                      onClick={handleCopyCode}
                      className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer"
                      title="Copy room code"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] uppercase text-zinc-500 font-bold">Circuit</div>
                  <div className="text-sm font-bold text-sky-400">{roomTrackName}</div>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="text-[10px] uppercase text-zinc-400 font-bold tracking-wider">
                  Players in Lobby ({room.players.length}/32)
                </div>
                {room.players.map((p) => (
                  <LobbyPlayerRow key={p.id} player={p} isHost={p.id === room.hostId} />
                ))}
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-zinc-800">
                <button
                  onClick={() => multiplayerClient.leaveRoom()}
                  className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> {t ? t.leaveRoom : 'Leave Room'}
                </button>
                {isHost ? (
                  <button
                    onClick={() => multiplayerClient.startRace()}
                    className="flex-1 py-2.5 px-5 rounded-xl bg-red-600 hover:bg-red-500 font-black italic uppercase tracking-wider text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-white" /> {t ? t.startOnlineRace : 'Start Online Race'}
                  </button>
                ) : (
                  <div className="text-xs text-zinc-400 font-semibold">
                    Waiting for host to start race…
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const OnlineLobbyModal = React.memo(OnlineLobbyModalInner);

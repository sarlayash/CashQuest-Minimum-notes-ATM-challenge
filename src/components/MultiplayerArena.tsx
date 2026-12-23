import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  LogOut,
  Play,
  RotateCcw,
  Trash2,
  Trophy,
  Undo2,
  Users,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  computeSelectionCount,
  computeSelectionSum,
  createEmptySelection,
  formatCurrency,
  formatTimeMs,
} from '../lib/atmLogic';
import { P2PMultiplayerClient } from '../lib/p2pMultiplayer';
import { soundEngine } from '../lib/sound';
import {
  DENOMINATIONS,
  type Denomination,
  type Difficulty,
  type MultiplayerMode,
  type NoteSelection,
  type PublicRoomSummary,
  type RoomSnapshot,
  type ServerMessage,
  type SubmissionEvaluation,
} from '../types/game';
import { BanknoteCard } from './BanknoteCard';
import { QrCodeCanvas } from './QrCodeCanvas';
import arenaBgImg from '../assets/images/duel_arena_backdrop_1797945956060.jpg';

interface MultiplayerArenaProps {
  user: User | null;
  initialRoomCode: string | null;
  onSaveDuelResult: (result: {
    mode: 'multiplayer_duel';
    difficulty: Difficulty;
    score: number;
    roundsCleared: number;
    optimalRounds: number;
    bestStreak: number;
    outcome: 'victory' | 'defeat' | 'draw';
    opponentName: string | null;
  }) => Promise<void>;
}

const ARENA_BG = arenaBgImg;

const PLAYER_ACCENTS = [
  'border-emerald-400/40 bg-emerald-500/[0.08] text-emerald-300',
  'border-teal-400/40 bg-teal-500/[0.08] text-teal-300',
  'border-sky-400/40 bg-sky-500/[0.08] text-sky-300',
  'border-amber-400/40 bg-amber-500/[0.08] text-amber-300',
];

export function MultiplayerArena({
  user,
  initialRoomCode,
  onSaveDuelResult,
}: MultiplayerArenaProps) {
  const [playerName, setPlayerName] = useState<string>(
    () => user?.displayName?.split(' ')[0] ?? 'Player',
  );
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [wsStatus, setWsStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [openRooms, setOpenRooms] = useState<PublicRoomSummary[]>([]);
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Create form state
  const [createMode, setCreateMode] = useState<MultiplayerMode>('duel');
  const [createDifficulty, setCreateDifficulty] = useState<Difficulty>('standard');
  const [createRounds, setCreateRounds] = useState(5);
  const [createMaxPlayers, setCreateMaxPlayers] = useState(4);
  const [joinCode, setJoinCode] = useState(initialRoomCode ?? '');
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Active gameplay state
  const [selection, setSelection] = useState<NoteSelection>(() => createEmptySelection());
  const [actionStack, setActionStack] = useState<Denomination[]>([]);
  const [feedback, setFeedback] = useState<SubmissionEvaluation | null>(null);
  const [feedbackTimeMs, setFeedbackTimeMs] = useState<number>(0);
  const [remainingSec, setRemainingSec] = useState<number>(40);

  const [transport, setTransport] = useState<'ws' | 'p2p'>(() => {
    if (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')) {
      return 'p2p';
    }
    return 'ws';
  });

  const socketRef = useRef<WebSocket | null>(null);
  const p2pRef = useRef<P2PMultiplayerClient | null>(null);
  const transportRef = useRef<'ws' | 'p2p'>(transport);
  const reconnectTimerRef = useRef<number | null>(null);
  const lastRoundKeyRef = useRef<string>('');
  const savedMatchKeyRef = useRef<string>('');

  useEffect(() => {
    transportRef.current = transport;
  }, [transport]);

  useEffect(() => {
    if (user?.displayName) {
      setPlayerName(user.displayName.split(' ')[0].slice(0, 20));
    }
  }, [user?.displayName]);

  const sendMessage = useCallback((payload: Record<string, unknown>) => {
    if (transportRef.current === 'p2p' && p2pRef.current) {
      p2pRef.current.send(payload);
      return;
    }
    const ws = socketRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const handleServerMessage = useCallback((msg: ServerMessage) => {
    if (msg.type === 'welcome') {
      setPlayerId(msg.playerId);
      setOpenRooms(msg.rooms);
    } else if (msg.type === 'rooms:list') {
      setOpenRooms(msg.rooms);
    } else if (msg.type === 'room:state') {
      setRoom(msg.room);
      setErrorMsg(null);
      const roundKey = `${msg.room.code}:${msg.room.status}:${msg.room.roundIndex}`;
      if (msg.room.status === 'playing' && lastRoundKeyRef.current !== roundKey) {
        lastRoundKeyRef.current = roundKey;
        setSelection(createEmptySelection());
        setActionStack([]);
        setFeedback(null);
      }
      if (msg.room.status === 'countdown') {
        soundEngine.countdown();
      }
      if (msg.room.status === 'finished') {
        soundEngine.victory();
      }
    } else if (msg.type === 'room:left') {
      setRoom(null);
      setSelection(createEmptySelection());
      setActionStack([]);
      setFeedback(null);
      lastRoundKeyRef.current = '';
    } else if (msg.type === 'room:error') {
      setErrorMsg(msg.message);
      soundEngine.error();
    } else if (msg.type === 'room:round_feedback') {
      setFeedback(msg.evaluation);
      setFeedbackTimeMs(msg.timeMs);
      if (msg.evaluation.status === 'optimal') {
        soundEngine.optimal();
      } else if (msg.evaluation.status === 'suboptimal') {
        soundEngine.suboptimal();
      } else {
        soundEngine.error();
      }
    }
  }, []);

  const isStaticHost = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return window.location.hostname.endsWith('github.io');
  }, []);

  // Connect via server WebSocket when hosted on the live backend, or serverless P2P everywhere else
  useEffect(() => {
    let unmounted = false;
    let wsOpenedOnce = false;
    let failedAttempts = 0;

    const startP2P = () => {
      if (unmounted || p2pRef.current) return;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (socketRef.current) {
        socketRef.current.onclose = null;
        socketRef.current.onerror = null;
        socketRef.current.close();
        socketRef.current = null;
      }
      transportRef.current = 'p2p';
      setTransport('p2p');
      setErrorMsg(null);
      p2pRef.current = new P2PMultiplayerClient(handleServerMessage, (status) => {
        if (!unmounted) setWsStatus(status);
      });
    };

    if (isStaticHost) {
      startP2P();
      return () => {
        unmounted = true;
        p2pRef.current?.destroy();
        p2pRef.current = null;
      };
    }

    const connectWs = () => {
      if (unmounted || transportRef.current === 'p2p') return;
      setWsStatus('connecting');
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      let ws: WebSocket;
      try {
        ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      } catch {
        startP2P();
        return;
      }
      socketRef.current = ws;

      ws.onopen = () => {
        if (unmounted) {
          ws.close();
          return;
        }
        wsOpenedOnce = true;
        failedAttempts = 0;
        transportRef.current = 'ws';
        setTransport('ws');
        setWsStatus('connected');
        setErrorMsg(null);
        ws.send(JSON.stringify({ type: 'rooms:subscribe' }));
      };

      ws.onmessage = (event) => {
        let msg: ServerMessage;
        try {
          msg = JSON.parse(String(event.data)) as ServerMessage;
        } catch {
          return;
        }
        handleServerMessage(msg);
      };

      ws.onclose = () => {
        if (unmounted || transportRef.current === 'p2p') return;
        failedAttempts += 1;
        if (!wsOpenedOnce && failedAttempts >= 2) {
          startP2P();
          return;
        }
        setWsStatus('disconnected');
        reconnectTimerRef.current = window.setTimeout(connectWs, 2000);
      };

      ws.onerror = () => {
        if (!unmounted && transportRef.current !== 'p2p') {
          setWsStatus('disconnected');
        }
      };
    };

    connectWs();

    return () => {
      unmounted = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      socketRef.current?.close();
      socketRef.current = null;
      p2pRef.current?.destroy();
      p2pRef.current = null;
    };
  }, [handleServerMessage, isStaticHost]);

  // Round countdown clock sync
  useEffect(() => {
    if (!room || room.status !== 'playing' || !room.roundStartedAt) return;
    const updateClock = () => {
      const elapsed = Date.now() - (room.roundStartedAt ?? Date.now());
      const left = Math.max(0, Math.ceil((room.roundTimeLimitMs - elapsed) / 1000));
      setRemainingSec(left);
    };
    updateClock();
    const id = window.setInterval(updateClock, 250);
    return () => window.clearInterval(id);
  }, [room]);

  // Save finished Duel result to Firestore once per match for signed-in user
  useEffect(() => {
    if (!room || room.status !== 'finished' || room.mode !== 'duel' || !user || !playerId) return;
    const matchKey = `${room.code}:${room.history.length}:${room.winnerId ?? 'draw'}`;
    if (savedMatchKeyRef.current === matchKey) return;
    const me = room.players.find((p) => p.id === playerId);
    if (!me) return;
    const opponent = room.players.find((p) => p.id !== playerId) ?? null;
    const outcome: 'victory' | 'defeat' | 'draw' =
      room.winnerId === null ? 'draw' : room.winnerId === playerId ? 'victory' : 'defeat';
    savedMatchKeyRef.current = matchKey;
    void onSaveDuelResult({
      mode: 'multiplayer_duel',
      difficulty: room.difficulty,
      score: me.score,
      roundsCleared: room.history.length,
      optimalRounds: me.optimalCount,
      bestStreak: me.optimalCount,
      outcome,
      opponentName: opponent?.name ?? null,
    }).catch(() => {
      // silent catch inside effect; profile errors logged in firebase helper
    });
  }, [onSaveDuelResult, playerId, room, user]);

  const currentSum = useMemo(() => computeSelectionSum(selection), [selection]);
  const noteCount = useMemo(() => computeSelectionCount(selection), [selection]);
  const myPlayer = useMemo(
    () => room?.players.find((p) => p.id === playerId) ?? null,
    [playerId, room],
  );

  // Sync note count & sum live to server so opponents see real-time progress
  const emitProgress = useCallback(
    (nextSel: NoteSelection) => {
      if (room?.status !== 'playing' || myPlayer?.submitted) return;
      sendMessage({
        type: 'room:progress',
        noteCount: computeSelectionCount(nextSel),
        currentSum: computeSelectionSum(nextSel),
      });
    },
    [myPlayer?.submitted, room?.status, sendMessage],
  );

  const handleAddNote = useCallback(
    (denom: Denomination) => {
      if (room?.status !== 'playing' || myPlayer?.submitted) return;
      soundEngine.noteAdd(denom);
      setSelection((prev) => {
        const next = { ...prev, [denom]: (prev[denom] ?? 0) + 1 };
        emitProgress(next);
        return next;
      });
      setActionStack((prev) => [...prev, denom]);
      if (feedback?.status === 'mismatch') setFeedback(null);
    },
    [emitProgress, feedback?.status, myPlayer?.submitted, room?.status],
  );

  const handleRemoveNote = useCallback(
    (denom: Denomination) => {
      if (room?.status !== 'playing' || myPlayer?.submitted) return;
      soundEngine.noteRemove();
      setSelection((prev) => {
        const next = { ...prev, [denom]: Math.max(0, (prev[denom] ?? 0) - 1) };
        emitProgress(next);
        return next;
      });
      setActionStack((prev) => {
        const idx = [...prev].reverse().findIndex((item) => item === denom);
        if (idx === -1) return prev;
        const removeAt = prev.length - 1 - idx;
        return prev.filter((_, i) => i !== removeAt);
      });
    },
    [emitProgress, myPlayer?.submitted, room?.status],
  );

  const handleUndo = useCallback(() => {
    if (room?.status !== 'playing' || myPlayer?.submitted || actionStack.length === 0) return;
    const last = actionStack[actionStack.length - 1];
    soundEngine.noteRemove();
    setActionStack((prev) => prev.slice(0, -1));
    setSelection((prev) => {
      const next = { ...prev, [last]: Math.max(0, (prev[last] ?? 0) - 1) };
      emitProgress(next);
      return next;
    });
  }, [actionStack, emitProgress, myPlayer?.submitted, room?.status]);

  const handleClear = useCallback(() => {
    if (room?.status !== 'playing' || myPlayer?.submitted) return;
    soundEngine.clear();
    const empty = createEmptySelection();
    setSelection(empty);
    setActionStack([]);
    setFeedback(null);
    emitProgress(empty);
  }, [emitProgress, myPlayer?.submitted, room?.status]);

  const handleSubmit = useCallback(() => {
    if (room?.status !== 'playing' || myPlayer?.submitted || noteCount === 0) return;
    sendMessage({
      type: 'room:submit',
      selection,
    });
  }, [myPlayer?.submitted, noteCount, room?.status, selection, sendMessage]);

  useEffect(() => {
    if (room?.status !== 'playing' || myPlayer?.submitted) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const keyMap: Record<string, Denomination> = {
        '1': 2000,
        '2': 500,
        '3': 200,
        '4': 100,
        '5': 50,
        '6': 20,
        '7': 10,
        '8': 5,
        '9': 2,
        '0': 1,
      };
      if (keyMap[e.key] !== undefined) {
        e.preventDefault();
        handleAddNote(keyMap[e.key]);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleUndo();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAddNote, handleClear, handleSubmit, handleUndo, myPlayer?.submitted, room?.status]);

  const handleCreateRoom = () => {
    setErrorMsg(null);
    sendMessage({
      type: 'room:create',
      name: playerName.trim() || 'Player',
      mode: createMode,
      difficulty: createDifficulty,
      roundsTotal: createRounds,
      maxPlayers: createMode === 'duel' ? 2 : createMaxPlayers,
    });
  };

  const handleJoinRoom = (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) {
      setErrorMsg('Enter a 6-character room code.');
      return;
    }
    setErrorMsg(null);
    sendMessage({
      type: 'room:join',
      code: clean,
      name: playerName.trim() || 'Player',
    });
  };

  const handleCopyInvite = async () => {
    if (!room) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${room.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 1800);
    } catch {
      // ignore clipboard error
    }
  };

  // LOBBY VIEW
  if (!room) {
    return (
      <div className="space-y-6 pb-10">
        {/* Arena Banner */}
        <section className="relative overflow-hidden rounded-3xl border border-white/10 p-6 sm:p-8 lg:p-10">
          <img
            src={ARENA_BG}
            alt="Frosted glass arena hallway"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#060A0F]/95 via-[#060A0F]/85 to-[#060A0F]/70"
          />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium text-teal-300">
                {transport === 'p2p' ? 'Live peer-to-peer arena' : 'Real-time WebSocket arena'} ·{' '}
                {wsStatus === 'connected'
                  ? transport === 'p2p'
                    ? 'Ready'
                    : 'Connected'
                  : wsStatus === 'connecting'
                    ? 'Connecting'
                    : 'Reconnecting'}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                Multiplayer challenge rooms
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Race another player on identical ATM withdrawal amounts in 1v1 Speed Duel, or team
                up in a 2–4 player Co-op Relay vault.
              </p>
            </div>

            <div className="w-full lg:w-64 space-y-1.5">
              <label htmlFor="player-name-input" className="block text-xs text-slate-400">
                Display name
              </label>
              <input
                id="player-name-input"
                type="text"
                maxLength={20}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Your nickname"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-950/80 border border-white/15 text-sm text-white focus:outline-none focus:border-teal-400"
              />
            </div>
          </div>
        </section>

        {errorMsg && (
          <div className="rounded-2xl p-4 bg-rose-950/50 border border-rose-400/35 text-sm text-rose-200 flex items-center gap-2.5">
            <XCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Create Room */}
          <div className="lg:col-span-7 glass-panel rounded-3xl p-6 sm:p-7 space-y-6">
            <h2 className="font-display text-xl font-semibold text-white">Create a room</h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-xs text-slate-400">Challenge format</p>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-950/70 border border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => setCreateMode('duel')}
                    className={`py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-colors min-h-[42px] cursor-pointer ${
                      createMode === 'duel'
                        ? 'bg-white/[0.12] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    1v1 Duel
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreateMode('relay')}
                    className={`py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-colors min-h-[42px] cursor-pointer ${
                      createMode === 'relay'
                        ? 'bg-white/[0.12] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Co-op Relay
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs text-slate-400">Difficulty</p>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-950/70 border border-white/[0.08]">
                  {(['standard', 'vault', 'central'] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setCreateDifficulty(tier)}
                      className={`py-2.5 rounded-lg text-xs font-medium capitalize transition-colors min-h-[42px] cursor-pointer ${
                        createDifficulty === tier
                          ? 'bg-white/[0.12] text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tier}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-xs text-slate-400">Rounds</p>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-950/70 border border-white/[0.08]">
                  {[3, 5, 7].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setCreateRounds(r)}
                      className={`py-2.5 rounded-lg text-xs font-mono font-semibold transition-colors min-h-[42px] cursor-pointer ${
                        createRounds === r
                          ? 'bg-white/[0.12] text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {createMode === 'relay' && (
                <div className="space-y-2">
                  <p className="text-xs text-slate-400">Max players</p>
                  <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-950/70 border border-white/[0.08]">
                    {[2, 3, 4].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setCreateMaxPlayers(p)}
                        className={`py-2.5 rounded-lg text-xs font-mono font-semibold transition-colors min-h-[42px] cursor-pointer ${
                          createMaxPlayers === p
                            ? 'bg-white/[0.12] text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={wsStatus !== 'connected'}
              onClick={handleCreateRoom}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors min-h-[48px] disabled:opacity-50 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Create {createMode === 'duel' ? 'Duel Room' : 'Relay Room'}
            </button>
          </div>

          {/* Join Room + Open Lobbies */}
          <div className="lg:col-span-5 space-y-5">
            <div className="glass-panel rounded-3xl p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-white">Join with code</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && wsStatus === 'connected') {
                      handleJoinRoom(joinCode);
                    }
                  }}
                  placeholder="ABC123"
                  className="flex-1 h-11 px-3.5 rounded-xl bg-slate-950/80 border border-white/15 font-mono text-base tracking-widest text-white uppercase focus:outline-none focus:border-teal-400"
                />
                <button
                  type="button"
                  disabled={wsStatus !== 'connected'}
                  onClick={() => handleJoinRoom(joinCode)}
                  className="px-5 rounded-xl bg-white/[0.1] border border-white/15 text-sm font-medium text-white hover:bg-white/[0.16] transition-colors min-h-[44px] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  Join
                </button>
              </div>
            </div>

            <div className="glass-panel rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-white">Open rooms</h2>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {openRooms.length} live
                </span>
              </div>

              {openRooms.length === 0 ? (
                <div className="py-8 text-center border border-dashed border-white/10 rounded-2xl space-y-1">
                  <Users className="w-5 h-5 text-slate-500 mx-auto" />
                  <p className="text-sm text-slate-300">No open rooms yet</p>
                  <p className="text-xs text-slate-500">
                    {transport === 'p2p'
                      ? 'Create a room and share the 6-character code or QR code so friends on any phone or laptop can join live.'
                      : 'Create a room and share the invite link to challenge someone live.'}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {openRooms.map((item) => (
                    <div key={item.code} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                          {item.hostName} ·{' '}
                          <span className="font-mono text-teal-300">{item.code}</span>
                        </p>
                        <p className="text-xs text-slate-400 capitalize">
                          {item.mode === 'duel' ? '1v1 Duel' : 'Co-op Relay'} · {item.difficulty} ·{' '}
                          {item.playerCount}/{item.maxPlayers}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={item.status !== 'waiting' || item.playerCount >= item.maxPlayers}
                        onClick={() => handleJoinRoom(item.code)}
                        className="px-3.5 py-2 rounded-lg glass-interactive text-xs font-medium text-white disabled:opacity-40 min-h-[38px] cursor-pointer whitespace-nowrap"
                      >
                        {item.status === 'waiting' ? 'Join' : 'In match'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // WAITING ROOM VIEW
  if (room.status === 'waiting') {
    const canStart = Boolean(myPlayer?.isHost && room.players.length >= 2);
    return (
      <div className="max-w-3xl mx-auto py-4 sm:py-8 space-y-5">
        <div className="glass-panel rounded-3xl p-6 sm:p-9 space-y-7">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-teal-300 capitalize">
                {room.mode === 'duel' ? '1v1 Speed Duel' : 'Co-op Relay'} · {room.difficulty} ·{' '}
                {room.roundsTotal} rounds
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                Room <span className="font-mono text-emerald-300 tracking-wider">{room.code}</span>
              </h1>
              <p className="text-sm text-slate-400">
                Share the invite link or room code so another player can join this match live.
              </p>
            </div>
            <div className="flex flex-col items-center gap-2 shrink-0">
              <QrCodeCanvas
                value={`${window.location.origin}${window.location.pathname}?room=${room.code}`}
                size={112}
                label={`Scan to join room ${room.code}`}
              />
              <button
                type="button"
                onClick={handleCopyInvite}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl glass-interactive text-xs font-medium text-white min-h-[38px] whitespace-nowrap cursor-pointer"
              >
                {copiedInvite ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedInvite ? 'Copied' : 'Copy Link'}
              </button>
            </div>
          </div>

          {errorMsg && (
            <p className="text-sm text-rose-300 bg-rose-950/40 border border-rose-400/30 rounded-xl px-4 py-3">
              {errorMsg}
            </p>
          )}

          <div className="space-y-3">
            <p className="text-xs font-medium text-slate-400">
              Players ({room.players.length}/{room.maxPlayers})
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              {room.players.map((p) => (
                <div
                  key={p.id}
                  className={`rounded-2xl p-4 border flex items-center justify-between ${
                    PLAYER_ACCENTS[p.accentIndex % PLAYER_ACCENTS.length]
                  }`}
                >
                  <div>
                    <p className="font-medium text-white">
                      {p.name}
                      {p.id === playerId && (
                        <span className="text-xs text-slate-300 ml-2">(You)</span>
                      )}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {p.isHost ? 'Host' : 'Challenger'} · Ready
                    </p>
                  </div>
                </div>
              ))}
              {Array.from({ length: Math.max(0, room.maxPlayers - room.players.length) }).map(
                (_, idx) => (
                  <div
                    key={`empty-${idx}`}
                    className="rounded-2xl p-4 border border-dashed border-white/15 text-slate-500 text-sm flex items-center"
                  >
                    Waiting for player to join...
                  </div>
                ),
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => sendMessage({ type: 'room:leave' })}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl glass-interactive text-sm font-medium text-slate-300 min-h-[44px] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Leave Room
            </button>

            {myPlayer?.isHost ? (
              <button
                type="button"
                disabled={!canStart}
                onClick={() => sendMessage({ type: 'room:start' })}
                className="inline-flex items-center gap-2 px-7 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors min-h-[48px] disabled:opacity-45 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                {canStart ? 'Start Match' : 'Waiting for opponent'}
              </button>
            ) : (
              <p className="text-sm text-slate-400">Waiting for host to start the match.</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // COUNTDOWN VIEW
  if (room.status === 'countdown') {
    return (
      <div className="max-w-xl mx-auto py-16 text-center glass-panel rounded-3xl p-10 space-y-4">
        <p className="text-xs font-medium text-teal-300">Match starting</p>
        <p className="font-mono text-7xl font-semibold text-white tabular-nums">
          {room.countdownSeconds}
        </p>
        <p className="text-sm text-slate-400">Prepare your denomination tray.</p>
      </div>
    );
  }

  // FINISHED VIEW
  if (room.status === 'finished') {
    const standings = [...room.players].sort(
      (a, b) => b.score - a.score || b.roundsWon - a.roundsWon,
    );
    const winner = standings.find((p) => p.id === room.winnerId);

    return (
      <div className="max-w-3xl mx-auto py-4 sm:py-8 space-y-5">
        <div className="glass-panel rounded-3xl p-6 sm:p-9 space-y-7">
          <div className="text-center space-y-2">
            <Trophy className="w-8 h-8 text-amber-300 mx-auto" />
            <p className="text-xs font-medium text-emerald-300">
              {room.mode === 'duel' ? 'Duel complete' : `Relay cleared · ${room.relayClearedCount} optimal`}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              {winner
                ? `${winner.name} wins`
                : room.mode === 'duel'
                  ? 'Match tied'
                  : 'Team relay finished'}
            </h1>
          </div>

          <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {standings.map((p, idx) => (
              <div
                key={p.id}
                className="py-4 flex items-center justify-between gap-4 tabular-nums"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm text-slate-400 w-6">#{idx + 1}</span>
                  <div>
                    <p className="font-medium text-white">
                      {p.name}
                      {p.id === playerId && (
                        <span className="text-xs text-emerald-300 ml-2">You</span>
                      )}
                    </p>
                    <p className="text-xs text-slate-400">
                      {p.optimalCount}/{room.roundsTotal} optimal
                      {room.mode === 'duel' ? ` · ${p.roundsWon} rounds won` : ''}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xl font-semibold text-emerald-300">
                  {formatCurrency(p.score)} pts
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => sendMessage({ type: 'room:leave' })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl glass-interactive text-sm font-medium text-slate-200 min-h-[46px] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Back to Lobby
            </button>
            {myPlayer?.isHost ? (
              <button
                type="button"
                onClick={() => sendMessage({ type: 'room:rematch' })}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors min-h-[46px] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Rematch
              </button>
            ) : (
              <p className="text-xs text-slate-400">Host can launch a rematch.</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // PLAYING & ROUND SUMMARY VIEW
  const remaining = room.currentTarget - currentSum;
  const latestRound = room.history[room.history.length - 1];

  return (
    <div className="space-y-5 pb-8">
      {/* Live Players Strip */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {room.players.map((p) => {
          const isMe = p.id === playerId;
          return (
            <div
              key={p.id}
              className={`rounded-2xl p-4 border glass-surface ${
                isMe ? 'border-emerald-400/45' : 'border-white/10'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-white truncate">
                  {p.name}
                  {isMe && <span className="text-xs text-emerald-300 ml-1.5">You</span>}
                </p>
                <span className="font-mono text-sm font-semibold text-emerald-300 tabular-nums">
                  {formatCurrency(p.score)}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-400 tabular-nums font-mono">
                <span>
                  {p.submitted
                    ? p.lastResult === 'optimal'
                      ? `Optimal · ${formatTimeMs(p.lastTimeMs ?? 0)}`
                      : `Locked · ${formatTimeMs(p.lastTimeMs ?? 0)}`
                    : `${p.currentNoteCount} notes`}
                </span>
                {room.mode === 'duel' && <span>W:{p.roundsWon}</span>}
              </div>
            </div>
          );
        })}
      </div>

      {/* Round Header + Target */}
      <div className="glass-panel rounded-3xl p-5 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] pb-4">
          <div className="text-xs text-slate-400 tabular-nums">
            Room <span className="font-mono text-white">{room.code}</span> · Round{' '}
            <span className="font-mono text-white">
              {room.roundIndex + 1}/{room.roundsTotal}
            </span>
          </div>
          <div
            className={`font-mono text-base font-semibold tabular-nums ${
              remainingSec <= 10 ? 'text-amber-300' : 'text-teal-300'
            }`}
          >
            {room.status === 'round_summary' ? 'Next round starting...' : `${remainingSec}s left`}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs text-slate-400">Target withdrawal</p>
            <p className="font-mono text-4xl sm:text-5xl font-semibold text-white tabular-nums mt-1">
              {formatCurrency(room.currentTarget)}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-5 text-left sm:text-right font-mono tabular-nums">
            <div>
              <p className="font-sans text-[11px] text-slate-400">Sum</p>
              <p className={`text-lg font-semibold ${remaining === 0 ? 'text-emerald-300' : remaining < 0 ? 'text-rose-300' : 'text-white'}`}>
                {formatCurrency(currentSum)}
              </p>
            </div>
            <div>
              <p className="font-sans text-[11px] text-slate-400">Remaining</p>
              <p className={`text-lg font-semibold ${remaining === 0 ? 'text-emerald-300' : remaining < 0 ? 'text-rose-300' : 'text-slate-200'}`}>
                {remaining < 0 ? `+${formatCurrency(Math.abs(remaining))}` : formatCurrency(remaining)}
              </p>
            </div>
            <div>
              <p className="font-sans text-[11px] text-slate-400">Notes</p>
              <p className="text-lg font-semibold text-white">{noteCount}</p>
            </div>
          </div>
        </div>

        {/* Denomination Tray */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3">
          {DENOMINATIONS.map((denom) => (
            <BanknoteCard
              key={denom}
              denomination={denom}
              count={selection[denom] ?? 0}
              disabled={room.status !== 'playing' || Boolean(myPlayer?.submitted)}
              onAdd={handleAddNote}
              onRemove={handleRemoveNote}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={room.status !== 'playing' || Boolean(myPlayer?.submitted) || actionStack.length === 0}
              onClick={handleUndo}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl glass-interactive text-xs sm:text-sm font-medium text-slate-200 disabled:opacity-40 min-h-[44px] cursor-pointer"
            >
              <Undo2 className="w-4 h-4" />
              Undo
            </button>
            <button
              type="button"
              disabled={room.status !== 'playing' || Boolean(myPlayer?.submitted) || noteCount === 0}
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl glass-interactive text-xs sm:text-sm font-medium text-slate-200 disabled:opacity-40 min-h-[44px] cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Clear
            </button>
            <button
              type="button"
              onClick={() => sendMessage({ type: 'room:leave' })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl glass-interactive text-xs sm:text-sm font-medium text-slate-400 hover:text-white min-h-[44px] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Leave
            </button>
          </div>

          <button
            type="button"
            disabled={room.status !== 'playing' || Boolean(myPlayer?.submitted) || noteCount === 0}
            onClick={handleSubmit}
            className="inline-flex items-center justify-center px-7 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors min-h-[48px] disabled:opacity-40 cursor-pointer"
          >
            {myPlayer?.submitted ? 'Submitted' : 'Lock Answer'}
          </button>
        </div>
      </div>

      {/* Round feedback or summary banner */}
      {room.status === 'round_summary' && latestRound ? (
        <div className="rounded-2xl p-5 border border-teal-400/35 bg-teal-950/40 text-teal-100 space-y-2 animate-note-in">
          <p className="font-display text-base font-semibold">
            {latestRound.winnerName
              ? `Round ${latestRound.roundIndex + 1} winner: ${latestRound.winnerName}`
              : `Round ${latestRound.roundIndex + 1} timed out`}
          </p>
          <p className="text-xs font-mono text-teal-200/90 tabular-nums">
            Target {formatCurrency(latestRound.targetAmount)} · Optimal minimum ={' '}
            {latestRound.optimalNotes} notes
          </p>
        </div>
      ) : (
        feedback && (
          <div
            className={`rounded-2xl p-5 border animate-note-in flex items-start gap-3 ${
              feedback.status === 'optimal'
                ? 'bg-emerald-950/50 border-emerald-400/35 text-emerald-100'
                : feedback.status === 'suboptimal'
                  ? 'bg-amber-950/45 border-amber-400/35 text-amber-100'
                  : 'bg-rose-950/45 border-rose-400/35 text-rose-100'
            }`}
          >
            {feedback.status === 'optimal' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
            ) : feedback.status === 'suboptimal' ? (
              <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              <p className="font-display text-base font-semibold">
                {feedback.status === 'optimal'
                  ? `Optimal locked in ${formatTimeMs(feedbackTimeMs)} · +${feedback.pointsEarned} pts`
                  : feedback.status === 'suboptimal'
                    ? `Locked with ${feedback.extraNotes} extra note${feedback.extraNotes > 1 ? 's' : ''} · +${feedback.pointsEarned} pts`
                    : `Sum mismatch (${formatCurrency(feedback.submittedAmount)} vs ${formatCurrency(feedback.targetAmount)})`}
              </p>
              <p className="text-xs opacity-90">
                {feedback.status === 'mismatch'
                  ? 'Adjust your notes and lock in again.'
                  : 'Waiting for remaining players to lock their answers.'}
              </p>
            </div>
          </div>
        )
      )}
    </div>
  );
}

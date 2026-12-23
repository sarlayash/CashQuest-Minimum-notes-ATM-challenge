import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import { executeIdeCode, getIdeCapabilities, type IdeRunRequest } from './server/ideRunner.ts';
import { convertVideoToUniversalMp4 } from './server/videoMux.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DENOMINATIONS = [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1] as const;
const MAX_ATM_AMOUNT = 1_000_000;
const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

type Difficulty = 'standard' | 'vault' | 'central';
type MultiplayerMode = 'duel' | 'relay';

interface ServerPlayer {
  id: string;
  name: string;
  isHost: boolean;
  connected: boolean;
  score: number;
  roundsWon: number;
  optimalCount: number;
  currentNoteCount: number;
  currentSum: number;
  submitted: boolean;
  lastResult: 'optimal' | 'suboptimal' | 'mismatch' | null;
  lastTimeMs: number | null;
  accentIndex: number;
  streak: number;
  socket: WebSocket | null;
}

interface RoundSubmission {
  playerId: string;
  playerName: string;
  status: 'optimal' | 'suboptimal' | 'mismatch';
  submittedNotes: number;
  timeMs: number;
  points: number;
}

interface RoomRoundResult {
  roundIndex: number;
  targetAmount: number;
  optimalNotes: number;
  winnerId: string | null;
  winnerName: string | null;
  submissions: RoundSubmission[];
}

interface ServerRoom {
  code: string;
  mode: MultiplayerMode;
  difficulty: Difficulty;
  roundsTotal: number;
  maxPlayers: number;
  status: 'waiting' | 'countdown' | 'playing' | 'round_summary' | 'finished';
  countdownSeconds: number;
  roundIndex: number;
  currentTarget: number;
  roundStartedAt: number | null;
  roundTimeLimitMs: number;
  relayClearedCount: number;
  players: Map<string, ServerPlayer>;
  currentSubmissions: Map<string, RoundSubmission>;
  history: RoomRoundResult[];
  winnerId: string | null;
  createdAt: number;
  timer: ReturnType<typeof setTimeout> | null;
  interval: ReturnType<typeof setInterval> | null;
}

const rooms = new Map<string, ServerRoom>();
const clientToPlayer = new Map<WebSocket, { playerId: string; name: string; roomCode: string | null; subscribed: boolean }>();

function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Player';
  const cleaned = raw.trim().replace(/\s+/g, ' ').replace(/[^\w\s.\-']/g, '');
  return (cleaned || 'Player').slice(0, 20);
}

function generateRoomCode(): string {
  let code = '';
  for (let attempt = 0; attempt < 20; attempt += 1) {
    code = Array.from({ length: 6 }, () => ROOM_CHARS[crypto.randomInt(0, ROOM_CHARS.length)]).join('');
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function generateTargetAmount(difficulty: Difficulty): number {
  if (difficulty === 'standard') {
    const val = 18 + crypto.randomInt(0, 480);
    return val % 100 === 0 ? val + 29 : val;
  }
  if (difficulty === 'vault') {
    const val = 515 + crypto.randomInt(0, 6480);
    return val % 500 === 0 ? val + 163 : val;
  }
  const val = 4250 + crypto.randomInt(0, 18750);
  return val % 1000 === 0 ? val + 347 : val;
}

function solveMinimumNotes(amount: number) {
  if (!Number.isInteger(amount) || amount <= 0) {
    return {
      valid: false,
      amount,
      error: 'Amount should be greater than 0',
      breakdown: [] as Array<{ denomination: number; count: number; subtotal: number; beforeAmount: number; afterAmount: number }>,
      totalNotes: 0,
      formattedOutput: 'Amount should be greater than 0',
    };
  }
  if (amount > MAX_ATM_AMOUNT) {
    return {
      valid: false,
      amount,
      error: `Amount must not exceed ${MAX_ATM_AMOUNT.toLocaleString('en-US')}`,
      breakdown: [] as Array<{ denomination: number; count: number; subtotal: number; beforeAmount: number; afterAmount: number }>,
      totalNotes: 0,
      formattedOutput: `Amount must not exceed ${MAX_ATM_AMOUNT.toLocaleString('en-US')}`,
    };
  }

  let remaining = amount;
  let totalNotes = 0;
  const breakdown: Array<{ denomination: number; count: number; subtotal: number; beforeAmount: number; afterAmount: number }> = [];
  const lines: string[] = [];

  for (const denomination of DENOMINATIONS) {
    const beforeAmount = remaining;
    const count = Math.floor(remaining / denomination);
    if (count > 0) {
      remaining %= denomination;
      totalNotes += count;
      breakdown.push({
        denomination,
        count,
        subtotal: denomination * count,
        beforeAmount,
        afterAmount: remaining,
      });
      lines.push(`${denomination} : ${count}`);
    }
  }
  lines.push(String(totalNotes));

  return {
    valid: true,
    amount,
    breakdown,
    totalNotes,
    formattedOutput: lines.join('\n'),
  };
}

function evaluateSubmission(targetAmount: number, rawSelection: unknown, timeMs: number, streak: number) {
  const safeMap: Record<number, number> = {};
  if (rawSelection && typeof rawSelection === 'object') {
    const input = rawSelection as Record<string, unknown>;
    for (const denom of DENOMINATIONS) {
      const n = Number(input[String(denom)] ?? 0);
      safeMap[denom] = Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), 1000) : 0;
    }
  }
  let submittedAmount = 0;
  let submittedNotes = 0;
  for (const denom of DENOMINATIONS) {
    const cnt = safeMap[denom] ?? 0;
    submittedAmount += denom * cnt;
    submittedNotes += cnt;
  }

  const optimal = solveMinimumNotes(targetAmount);
  if (submittedAmount !== targetAmount || !optimal.valid) {
    return {
      status: 'mismatch' as const,
      submittedAmount,
      targetAmount,
      submittedNotes,
      optimalNotes: optimal.totalNotes,
      extraNotes: 0,
      optimalBreakdown: optimal.breakdown,
      pointsEarned: 0,
    };
  }

  if (submittedNotes === optimal.totalNotes) {
    const speedBonus = Math.max(0, Math.round((15000 - Math.min(timeMs, 15000)) / 150));
    const streakBonus = Math.min(streak, 10) * 25;
    const complexityBonus = Math.min(optimal.totalNotes * 10, 120);
    return {
      status: 'optimal' as const,
      submittedAmount,
      targetAmount,
      submittedNotes,
      optimalNotes: optimal.totalNotes,
      extraNotes: 0,
      optimalBreakdown: optimal.breakdown,
      pointsEarned: 150 + speedBonus + streakBonus + complexityBonus,
    };
  }

  const extraNotes = Math.max(1, submittedNotes - optimal.totalNotes);
  return {
    status: 'suboptimal' as const,
    submittedAmount,
    targetAmount,
    submittedNotes,
    optimalNotes: optimal.totalNotes,
    extraNotes,
    optimalBreakdown: optimal.breakdown,
    pointsEarned: Math.max(20, 80 - extraNotes * 15),
  };
}

function clearRoomTimers(room: ServerRoom): void {
  if (room.timer) {
    clearTimeout(room.timer);
    room.timer = null;
  }
  if (room.interval) {
    clearInterval(room.interval);
    room.interval = null;
  }
}

function sendJson(socket: WebSocket | null, payload: unknown): void {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(payload));
  }
}

function serializeRoom(room: ServerRoom) {
  return {
    code: room.code,
    mode: room.mode,
    difficulty: room.difficulty,
    roundsTotal: room.roundsTotal,
    maxPlayers: room.maxPlayers,
    status: room.status,
    countdownSeconds: room.countdownSeconds,
    roundIndex: room.roundIndex,
    currentTarget: room.currentTarget,
    roundStartedAt: room.roundStartedAt,
    roundTimeLimitMs: room.roundTimeLimitMs,
    relayClearedCount: room.relayClearedCount,
    players: Array.from(room.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      isHost: p.isHost,
      connected: p.connected,
      score: p.score,
      roundsWon: p.roundsWon,
      optimalCount: p.optimalCount,
      currentNoteCount: p.currentNoteCount,
      currentSum: p.currentSum,
      submitted: p.submitted,
      lastResult: p.lastResult,
      lastTimeMs: p.lastTimeMs,
      accentIndex: p.accentIndex,
    })),
    history: room.history,
    winnerId: room.winnerId,
    createdAt: room.createdAt,
  };
}

function serializePublicRooms() {
  const list = Array.from(rooms.values())
    .filter((r) => r.players.size > 0 && r.status !== 'finished')
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 20)
    .map((r) => {
      const host = Array.from(r.players.values()).find((p) => p.isHost) ?? Array.from(r.players.values())[0];
      return {
        code: r.code,
        hostName: host?.name ?? 'Host',
        mode: r.mode,
        difficulty: r.difficulty,
        playerCount: r.players.size,
        maxPlayers: r.maxPlayers,
        roundsTotal: r.roundsTotal,
        status: r.status === 'waiting' ? 'waiting' : r.status === 'finished' ? 'finished' : 'active',
        createdAt: r.createdAt,
      };
    });
  return list;
}

function broadcastRoomList(): void {
  const payload = { type: 'rooms:list', rooms: serializePublicRooms() };
  for (const [ws, meta] of clientToPlayer.entries()) {
    if (meta.subscribed && !meta.roomCode) {
      sendJson(ws, payload);
    }
  }
}

function broadcastRoomState(room: ServerRoom): void {
  const payload = { type: 'room:state', room: serializeRoom(room) };
  for (const p of room.players.values()) {
    sendJson(p.socket, payload);
  }
}

function finishRound(room: ServerRoom): void {
  clearRoomTimers(room);
  const subs = Array.from(room.currentSubmissions.values());
  const optimalSubs = subs.filter((s) => s.status === 'optimal').sort((a, b) => a.timeMs - b.timeMs);
  const validSubs = subs.filter((s) => s.status === 'suboptimal').sort((a, b) => a.submittedNotes - b.submittedNotes || a.timeMs - b.timeMs);
  const roundWinner = optimalSubs[0] ?? validSubs[0] ?? null;

  if (roundWinner) {
    const player = room.players.get(roundWinner.playerId);
    if (player && room.mode === 'duel') {
      player.roundsWon += 1;
    }
  }

  const optimal = solveMinimumNotes(room.currentTarget);
  room.history.push({
    roundIndex: room.roundIndex,
    targetAmount: room.currentTarget,
    optimalNotes: optimal.totalNotes,
    winnerId: roundWinner?.playerId ?? null,
    winnerName: roundWinner?.playerName ?? null,
    submissions: subs,
  });

  if (room.roundIndex + 1 >= room.roundsTotal) {
    room.status = 'finished';
    const sorted = Array.from(room.players.values()).sort(
      (a, b) => b.score - a.score || b.roundsWon - a.roundsWon || b.optimalCount - a.optimalCount,
    );
    if (sorted.length >= 2 && sorted[0].score === sorted[1].score && sorted[0].roundsWon === sorted[1].roundsWon) {
      room.winnerId = null;
    } else {
      room.winnerId = sorted[0]?.id ?? null;
    }
    broadcastRoomState(room);
    broadcastRoomList();
    return;
  }

  room.status = 'round_summary';
  broadcastRoomState(room);
  room.timer = setTimeout(() => {
    if (!rooms.has(room.code)) return;
    startRound(room, room.roundIndex + 1);
  }, 3200);
}

function startRound(room: ServerRoom, index: number): void {
  clearRoomTimers(room);
  room.roundIndex = index;
  room.currentTarget = generateTargetAmount(room.difficulty);
  room.roundStartedAt = Date.now();
  room.roundTimeLimitMs = room.mode === 'duel' ? 40_000 : 50_000;
  room.currentSubmissions.clear();
  room.status = 'playing';

  for (const player of room.players.values()) {
    player.currentNoteCount = 0;
    player.currentSum = 0;
    player.submitted = false;
    player.lastResult = null;
    player.lastTimeMs = null;
  }

  broadcastRoomState(room);
  broadcastRoomList();

  room.timer = setTimeout(() => {
    if (rooms.has(room.code) && room.status === 'playing') {
      finishRound(room);
    }
  }, room.roundTimeLimitMs);
}

function startMatchCountdown(room: ServerRoom): void {
  clearRoomTimers(room);
  room.status = 'countdown';
  room.countdownSeconds = 3;
  room.history = [];
  room.winnerId = null;
  room.relayClearedCount = 0;

  for (const player of room.players.values()) {
    player.score = 0;
    player.roundsWon = 0;
    player.optimalCount = 0;
    player.streak = 0;
    player.currentNoteCount = 0;
    player.currentSum = 0;
    player.submitted = false;
    player.lastResult = null;
    player.lastTimeMs = null;
  }

  broadcastRoomState(room);
  broadcastRoomList();

  room.interval = setInterval(() => {
    room.countdownSeconds -= 1;
    if (room.countdownSeconds <= 0) {
      clearRoomTimers(room);
      startRound(room, 0);
    } else {
      broadcastRoomState(room);
    }
  }, 1000);
}

function removePlayerFromRoom(ws: WebSocket): void {
  const meta = clientToPlayer.get(ws);
  if (!meta || !meta.roomCode) return;
  const room = rooms.get(meta.roomCode);
  meta.roomCode = null;
  if (!room) return;

  const leaving = room.players.get(meta.playerId);
  if (!leaving) return;

  const wasHost = leaving.isHost;
  room.players.delete(meta.playerId);

  if (room.players.size === 0) {
    clearRoomTimers(room);
    rooms.delete(room.code);
    broadcastRoomList();
    return;
  }

  if (wasHost) {
    const nextHost = Array.from(room.players.values())[0];
    if (nextHost) nextHost.isHost = true;
  }

  if (room.status === 'countdown' && room.players.size < 2) {
    clearRoomTimers(room);
    room.status = 'waiting';
    room.countdownSeconds = 3;
    for (const p of room.players.values()) {
      sendJson(p.socket, {
        type: 'room:error',
        message: 'Opponent left before the match started. Returned to lobby.',
      });
    }
    broadcastRoomState(room);
    broadcastRoomList();
    return;
  }

  if (room.status === 'playing') {
    const allRemainingSubmitted = Array.from(room.players.values()).every((p) => p.submitted);
    if (allRemainingSubmitted) {
      finishRound(room);
      return;
    }
  }

  broadcastRoomState(room);
  broadcastRoomList();
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', activeRooms: rooms.size });
  });

  app.get('/api/solve', (req, res) => {
    const raw = Number(req.query.amount);
    if (!Number.isFinite(raw) || !Number.isInteger(raw)) {
      res.status(400).json({ error: 'Provide an integer amount query parameter.' });
      return;
    }
    res.json(solveMinimumNotes(raw));
  });

  app.get('/api/ide/capabilities', (_req, res) => {
    res.json({ ok: true, capabilities: getIdeCapabilities() });
  });

  app.post('/api/ide/run', express.json({ limit: '128kb' }), async (req, res) => {
    try {
      const body = (req.body ?? {}) as IdeRunRequest;
      const result = await executeIdeCode(body);
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unexpected sandbox error.',
      });
    }
  });

  app.post(
    '/api/video/to-mp4',
    express.raw({ type: ['video/*', 'application/octet-stream'], limit: '60mb' }),
    async (req, res) => {
      try {
        const payload = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        const result = await convertVideoToUniversalMp4(payload);
        if (!result.ok) {
          res.status(400).json({ ok: false, error: result.error });
          return;
        }
        res.setHeader('Content-Type', 'video/mp4');
        res.setHeader('Content-Length', String(result.buffer.length));
        res.setHeader('Cache-Control', 'no-store');
        res.status(200).send(result.buffer);
      } catch (err) {
        res.status(500).json({
          ok: false,
          error: err instanceof Error ? err.message : 'MP4 conversion failed.',
        });
      }
    },
  );

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws: WebSocket) => {
    const playerId = crypto.randomUUID().slice(0, 12);
    clientToPlayer.set(ws, {
      playerId,
      name: 'Player',
      roomCode: null,
      subscribed: true,
    });

    sendJson(ws, {
      type: 'welcome',
      playerId,
      rooms: serializePublicRooms(),
    });

    ws.on('message', (data) => {
      const meta = clientToPlayer.get(ws);
      if (!meta) return;

      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(data)) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type ?? '');

      if (type === 'rooms:subscribe') {
        meta.subscribed = true;
        sendJson(ws, { type: 'rooms:list', rooms: serializePublicRooms() });
        return;
      }

      if (type === 'player:rename') {
        meta.name = sanitizeName(msg.name);
        if (meta.roomCode) {
          const room = rooms.get(meta.roomCode);
          const p = room?.players.get(meta.playerId);
          if (room && p) {
            p.name = meta.name;
            broadcastRoomState(room);
          }
        }
        return;
      }

      if (type === 'room:create') {
        removePlayerFromRoom(ws);
        meta.name = sanitizeName(msg.name);
        const mode: MultiplayerMode = msg.mode === 'relay' ? 'relay' : 'duel';
        const difficulty: Difficulty =
          msg.difficulty === 'vault' || msg.difficulty === 'central' ? msg.difficulty : 'standard';
        const roundsTotal = Math.min(Math.max(Number(msg.roundsTotal) || 5, 3), 10);
        const maxPlayers = mode === 'duel' ? 2 : Math.min(Math.max(Number(msg.maxPlayers) || 4, 2), 4);
        const code = generateRoomCode();

        const host: ServerPlayer = {
          id: meta.playerId,
          name: meta.name,
          isHost: true,
          connected: true,
          score: 0,
          roundsWon: 0,
          optimalCount: 0,
          currentNoteCount: 0,
          currentSum: 0,
          submitted: false,
          lastResult: null,
          lastTimeMs: null,
          accentIndex: 0,
          streak: 0,
          socket: ws,
        };

        const room: ServerRoom = {
          code,
          mode,
          difficulty,
          roundsTotal,
          maxPlayers,
          status: 'waiting',
          countdownSeconds: 3,
          roundIndex: 0,
          currentTarget: 0,
          roundStartedAt: null,
          roundTimeLimitMs: mode === 'duel' ? 40_000 : 50_000,
          relayClearedCount: 0,
          players: new Map([[host.id, host]]),
          currentSubmissions: new Map(),
          history: [],
          winnerId: null,
          createdAt: Date.now(),
          timer: null,
          interval: null,
        };

        rooms.set(code, room);
        meta.roomCode = code;
        broadcastRoomState(room);
        broadcastRoomList();
        return;
      }

      if (type === 'room:join') {
        const rawCode = typeof msg.code === 'string' ? msg.code.trim().toUpperCase() : '';
        const room = rooms.get(rawCode);
        if (!room) {
          sendJson(ws, { type: 'room:error', message: `Room ${rawCode || 'code'} was not found.` });
          return;
        }
        if (room.players.size >= room.maxPlayers && !room.players.has(meta.playerId)) {
          sendJson(ws, { type: 'room:error', message: 'That room is already full.' });
          return;
        }
        if (room.status !== 'waiting') {
          sendJson(ws, { type: 'room:error', message: 'That match has already started.' });
          return;
        }

        removePlayerFromRoom(ws);
        meta.name = sanitizeName(msg.name);

        const player: ServerPlayer = {
          id: meta.playerId,
          name: meta.name,
          isHost: false,
          connected: true,
          score: 0,
          roundsWon: 0,
          optimalCount: 0,
          currentNoteCount: 0,
          currentSum: 0,
          submitted: false,
          lastResult: null,
          lastTimeMs: null,
          accentIndex: room.players.size % 4,
          streak: 0,
          socket: ws,
        };

        room.players.set(player.id, player);
        meta.roomCode = room.code;
        broadcastRoomState(room);
        broadcastRoomList();
        return;
      }

      if (type === 'room:leave') {
        removePlayerFromRoom(ws);
        sendJson(ws, { type: 'room:left' });
        sendJson(ws, { type: 'rooms:list', rooms: serializePublicRooms() });
        return;
      }

      if (type === 'room:start' || type === 'room:rematch') {
        if (!meta.roomCode) return;
        const room = rooms.get(meta.roomCode);
        if (!room) return;
        const player = room.players.get(meta.playerId);
        if (!player?.isHost) {
          sendJson(ws, { type: 'room:error', message: 'Only the room host can start the match.' });
          return;
        }
        if (room.players.size < 2) {
          sendJson(ws, { type: 'room:error', message: 'Invite at least one more player to begin.' });
          return;
        }
        if (type === 'room:start' && room.status !== 'waiting') return;
        if (type === 'room:rematch' && room.status !== 'finished') return;
        startMatchCountdown(room);
        return;
      }

      if (type === 'room:progress') {
        if (!meta.roomCode) return;
        const room = rooms.get(meta.roomCode);
        if (!room || room.status !== 'playing') return;
        const player = room.players.get(meta.playerId);
        if (!player || player.submitted) return;
        player.currentNoteCount = Math.max(0, Math.min(Number(msg.noteCount) || 0, 500));
        player.currentSum = Math.max(0, Math.min(Number(msg.currentSum) || 0, MAX_ATM_AMOUNT * 2));
        broadcastRoomState(room);
        return;
      }

      if (type === 'room:submit') {
        if (!meta.roomCode) return;
        const room = rooms.get(meta.roomCode);
        if (!room || room.status !== 'playing') return;
        const player = room.players.get(meta.playerId);
        if (!player || player.submitted) return;

        const timeMs = Math.max(0, Date.now() - (room.roundStartedAt ?? Date.now()));
        const evaluation = evaluateSubmission(room.currentTarget, msg.selection, timeMs, player.streak);

        if (evaluation.status === 'mismatch') {
          player.lastResult = 'mismatch';
          player.streak = 0;
          sendJson(ws, { type: 'room:round_feedback', evaluation, timeMs });
          broadcastRoomState(room);
          return;
        }

        player.submitted = true;
        player.lastResult = evaluation.status;
        player.lastTimeMs = timeMs;
        player.score += evaluation.pointsEarned;

        if (evaluation.status === 'optimal') {
          player.optimalCount += 1;
          player.streak += 1;
          if (room.mode === 'relay') {
            room.relayClearedCount += 1;
          }
        } else {
          player.streak = 0;
        }

        room.currentSubmissions.set(player.id, {
          playerId: player.id,
          playerName: player.name,
          status: evaluation.status,
          submittedNotes: evaluation.submittedNotes,
          timeMs,
          points: evaluation.pointsEarned,
        });

        sendJson(ws, { type: 'room:round_feedback', evaluation, timeMs });

        const allSubmitted = Array.from(room.players.values()).every((p) => p.submitted);
        if (allSubmitted) {
          finishRound(room);
        } else {
          broadcastRoomState(room);
        }
      }
    });

    ws.on('close', () => {
      removePlayerFromRoom(ws);
      clientToPlayer.delete(ws);
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`CashQuest server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();

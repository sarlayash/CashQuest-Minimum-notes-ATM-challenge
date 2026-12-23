import Peer, { type DataConnection } from 'peerjs';
import { solveMinimumNotes } from './atmLogic';
import {
  DENOMINATIONS,
  type Difficulty,
  type MultiplayerMode,
  type NoteSelection,
  type RoomPlayer,
  type RoomRoundResult,
  type RoomSnapshot,
  type ServerMessage,
  type SubmissionEvaluation,
} from '../types/game';

const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PEER_PREFIX = 'cashquest-atm-room-';
const PEER_CONFIG = {
  debug: 0,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ],
  },
};

function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Player';
  const cleaned = raw.trim().replace(/\s+/g, ' ').replace(/[^\w\s.\-']/g, '');
  return (cleaned || 'Player').slice(0, 20);
}

function generateRoomCode(): string {
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 6; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => ROOM_CHARS[b % ROOM_CHARS.length]).join('');
}

function generatePlayerId(): string {
  return `p_${Math.random().toString(36).slice(2, 10)}`;
}

function randomInt(maxExclusive: number): number {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

function generateTargetAmount(difficulty: Difficulty): number {
  if (difficulty === 'standard') {
    const val = 18 + randomInt(480);
    return val % 100 === 0 ? val + 29 : val;
  }
  if (difficulty === 'vault') {
    const val = 515 + randomInt(6480);
    return val % 500 === 0 ? val + 163 : val;
  }
  const val = 4250 + randomInt(18750);
  return val % 1000 === 0 ? val + 347 : val;
}

function evaluateSubmission(
  targetAmount: number,
  rawSelection: unknown,
  timeMs: number,
  streak: number,
): SubmissionEvaluation {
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
      status: 'mismatch',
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
      status: 'optimal',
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
    status: 'suboptimal',
    submittedAmount,
    targetAmount,
    submittedNotes,
    optimalNotes: optimal.totalNotes,
    extraNotes,
    optimalBreakdown: optimal.breakdown,
    pointsEarned: Math.max(20, 80 - extraNotes * 15),
  };
}

interface HostPlayerState extends RoomPlayer {
  streak: number;
  conn: DataConnection | null;
}

interface RoundSubmission {
  playerId: string;
  playerName: string;
  status: 'optimal' | 'suboptimal' | 'mismatch';
  submittedNotes: number;
  timeMs: number;
  points: number;
}

export class P2PMultiplayerClient {
  private peer: Peer | null = null;
  private hostConn: DataConnection | null = null;
  private isHost = false;
  private playerId: string;
  private onMessage: (msg: ServerMessage) => void;
  private onStatus: (status: 'connecting' | 'connected' | 'disconnected') => void;

  // Host-only authoritative room state
  private room: RoomSnapshot | null = null;
  private hostPlayers = new Map<string, HostPlayerState>();
  private connToPlayerId = new Map<DataConnection, string>();
  private currentSubmissions = new Map<string, RoundSubmission>();
  private timer: number | null = null;
  private interval: number | null = null;
  private disposed = false;

  constructor(
    onMessage: (msg: ServerMessage) => void,
    onStatus: (status: 'connecting' | 'connected' | 'disconnected') => void,
  ) {
    this.playerId = generatePlayerId();
    this.onMessage = onMessage;
    this.onStatus = onStatus;
    this.onMessage({ type: 'welcome', playerId: this.playerId, rooms: [] });
    this.onStatus('connected');
  }

  private clearTimers() {
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.interval !== null) {
      window.clearInterval(this.interval);
      this.interval = null;
    }
  }

  private cleanupPeer() {
    this.clearTimers();
    this.connToPlayerId.clear();
    this.hostPlayers.clear();
    this.currentSubmissions.clear();
    this.room = null;
    this.isHost = false;
    if (this.hostConn) {
      try {
        this.hostConn.close();
      } catch {
        // ignore
      }
      this.hostConn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
  }

  private serializeRoom(): RoomSnapshot | null {
    if (!this.room) return null;
    return {
      ...this.room,
      players: Array.from(this.hostPlayers.values()).map((p) => ({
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
    };
  }

  private broadcastState() {
    const snapshot = this.serializeRoom();
    if (!snapshot) return;
    const msg: ServerMessage = { type: 'room:state', room: snapshot };
    this.onMessage(msg);
    for (const p of this.hostPlayers.values()) {
      if (!p.isHost && p.conn && p.conn.open) {
        p.conn.send(msg);
      }
    }
  }

  private sendToPlayer(player: HostPlayerState, msg: ServerMessage) {
    if (player.isHost) {
      this.onMessage(msg);
    } else if (player.conn && player.conn.open) {
      player.conn.send(msg);
    }
  }

  private finishRound() {
    if (!this.room) return;
    this.clearTimers();

    const subs = Array.from(this.currentSubmissions.values());
    const optimalSubs = subs
      .filter((s) => s.status === 'optimal')
      .sort((a, b) => a.timeMs - b.timeMs);
    const validSubs = subs
      .filter((s) => s.status === 'suboptimal')
      .sort((a, b) => a.submittedNotes - b.submittedNotes || a.timeMs - b.timeMs);
    const roundWinner = optimalSubs[0] ?? validSubs[0] ?? null;

    if (roundWinner && this.room.mode === 'duel') {
      const winner = this.hostPlayers.get(roundWinner.playerId);
      if (winner) winner.roundsWon += 1;
    }

    const optimal = solveMinimumNotes(this.room.currentTarget);
    const roundRecord: RoomRoundResult = {
      roundIndex: this.room.roundIndex,
      targetAmount: this.room.currentTarget,
      optimalNotes: optimal.totalNotes,
      winnerId: roundWinner?.playerId ?? null,
      winnerName: roundWinner?.playerName ?? null,
      submissions: subs,
    };
    this.room.history = [...this.room.history, roundRecord];

    if (this.room.roundIndex + 1 >= this.room.roundsTotal) {
      this.room.status = 'finished';
      const sorted = Array.from(this.hostPlayers.values()).sort(
        (a, b) => b.score - a.score || b.roundsWon - a.roundsWon || b.optimalCount - a.optimalCount,
      );
      if (
        sorted.length >= 2 &&
        sorted[0].score === sorted[1].score &&
        sorted[0].roundsWon === sorted[1].roundsWon
      ) {
        this.room.winnerId = null;
      } else {
        this.room.winnerId = sorted[0]?.id ?? null;
      }
      this.broadcastState();
      return;
    }

    this.room.status = 'round_summary';
    this.broadcastState();
    this.timer = window.setTimeout(() => {
      if (!this.disposed && this.room) {
        this.startRound(this.room.roundIndex + 1);
      }
    }, 3200);
  }

  private startRound(index: number) {
    if (!this.room) return;
    this.clearTimers();
    this.room.roundIndex = index;
    this.room.currentTarget = generateTargetAmount(this.room.difficulty);
    this.room.roundStartedAt = Date.now();
    this.room.roundTimeLimitMs = this.room.mode === 'duel' ? 40_000 : 50_000;
    this.currentSubmissions.clear();
    this.room.status = 'playing';

    for (const p of this.hostPlayers.values()) {
      p.currentNoteCount = 0;
      p.currentSum = 0;
      p.submitted = false;
      p.lastResult = null;
      p.lastTimeMs = null;
    }

    this.broadcastState();
    this.timer = window.setTimeout(() => {
      if (!this.disposed && this.room && this.room.status === 'playing') {
        this.finishRound();
      }
    }, this.room.roundTimeLimitMs);
  }

  private startMatchCountdown() {
    if (!this.room) return;
    this.clearTimers();
    this.room.status = 'countdown';
    this.room.countdownSeconds = 3;
    this.room.history = [];
    this.room.winnerId = null;
    this.room.relayClearedCount = 0;

    for (const p of this.hostPlayers.values()) {
      p.score = 0;
      p.roundsWon = 0;
      p.optimalCount = 0;
      p.streak = 0;
      p.currentNoteCount = 0;
      p.currentSum = 0;
      p.submitted = false;
      p.lastResult = null;
      p.lastTimeMs = null;
    }

    this.broadcastState();
    this.interval = window.setInterval(() => {
      if (!this.room || this.disposed) return;
      this.room.countdownSeconds -= 1;
      if (this.room.countdownSeconds <= 0) {
        this.clearTimers();
        this.startRound(0);
      } else {
        this.broadcastState();
      }
    }, 1000);
  }

  private handleHostAction(playerId: string, msg: Record<string, unknown>) {
    if (!this.room) return;
    const type = String(msg.type ?? '');
    const player = this.hostPlayers.get(playerId);
    if (!player) return;

    if (type === 'room:start' || type === 'room:rematch') {
      if (!player.isHost) {
        this.sendToPlayer(player, {
          type: 'room:error',
          message: 'Only the room host can start the match.',
        });
        return;
      }
      if (this.hostPlayers.size < 2) {
        this.sendToPlayer(player, {
          type: 'room:error',
          message: 'Invite at least one more player to begin.',
        });
        return;
      }
      if (type === 'room:start' && this.room.status !== 'waiting') return;
      if (type === 'room:rematch' && this.room.status !== 'finished') return;
      this.startMatchCountdown();
      return;
    }

    if (type === 'room:progress') {
      if (this.room.status !== 'playing' || player.submitted) return;
      player.currentNoteCount = Math.max(0, Math.min(Number(msg.noteCount) || 0, 500));
      player.currentSum = Math.max(0, Math.min(Number(msg.currentSum) || 0, 2_000_000));
      this.broadcastState();
      return;
    }

    if (type === 'room:submit') {
      if (this.room.status !== 'playing' || player.submitted) return;
      const timeMs = Math.max(0, Date.now() - (this.room.roundStartedAt ?? Date.now()));
      const evaluation = evaluateSubmission(
        this.room.currentTarget,
        msg.selection as NoteSelection,
        timeMs,
        player.streak,
      );

      if (evaluation.status === 'mismatch') {
        player.lastResult = 'mismatch';
        player.streak = 0;
        this.sendToPlayer(player, { type: 'room:round_feedback', evaluation, timeMs });
        this.broadcastState();
        return;
      }

      player.submitted = true;
      player.lastResult = evaluation.status;
      player.lastTimeMs = timeMs;
      player.score += evaluation.pointsEarned;

      if (evaluation.status === 'optimal') {
        player.optimalCount += 1;
        player.streak += 1;
        if (this.room.mode === 'relay') {
          this.room.relayClearedCount += 1;
        }
      } else {
        player.streak = 0;
      }

      this.currentSubmissions.set(player.id, {
        playerId: player.id,
        playerName: player.name,
        status: evaluation.status,
        submittedNotes: evaluation.submittedNotes,
        timeMs,
        points: evaluation.pointsEarned,
      });

      this.sendToPlayer(player, { type: 'room:round_feedback', evaluation, timeMs });
      const allSubmitted = Array.from(this.hostPlayers.values()).every((p) => p.submitted);
      if (allSubmitted) {
        this.finishRound();
      } else {
        this.broadcastState();
      }
    }
  }

  private createRoom(payload: Record<string, unknown>, attempt = 0) {
    this.cleanupPeer();
    const code = generateRoomCode();
    const mode: MultiplayerMode = payload.mode === 'relay' ? 'relay' : 'duel';
    const difficulty: Difficulty =
      payload.difficulty === 'vault' || payload.difficulty === 'central'
        ? payload.difficulty
        : 'standard';
    const roundsTotal = Math.min(Math.max(Number(payload.roundsTotal) || 5, 3), 10);
    const maxPlayers = mode === 'duel' ? 2 : Math.min(Math.max(Number(payload.maxPlayers) || 4, 2), 4);
    const hostName = sanitizeName(payload.name);

    this.onStatus('connecting');
    const peer = new Peer(`${PEER_PREFIX}${code}`, PEER_CONFIG);
    this.peer = peer;

    peer.on('open', () => {
      if (this.disposed) return;
      this.isHost = true;
      const host: HostPlayerState = {
        id: this.playerId,
        name: hostName,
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
        conn: null,
      };
      this.hostPlayers.set(host.id, host);
      this.room = {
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
        players: [],
        history: [],
        winnerId: null,
        createdAt: Date.now(),
      };
      this.onStatus('connected');
      this.broadcastState();
    });

    peer.on('connection', (conn) => {
      conn.on('data', (raw) => {
        if (!raw || typeof raw !== 'object' || !this.room) return;
        const msg = raw as Record<string, unknown>;
        const type = String(msg.type ?? '');

        if (type === 'room:join') {
          if (this.hostPlayers.size >= this.room.maxPlayers) {
            conn.send({ type: 'room:error', message: 'That room is already full.' } satisfies ServerMessage);
            window.setTimeout(() => conn.close(), 150);
            return;
          }
          if (this.room.status !== 'waiting') {
            conn.send({ type: 'room:error', message: 'That match has already started.' } satisfies ServerMessage);
            window.setTimeout(() => conn.close(), 150);
            return;
          }
          const guestId = typeof msg.playerId === 'string' && msg.playerId ? msg.playerId : generatePlayerId();
          const guest: HostPlayerState = {
            id: guestId,
            name: sanitizeName(msg.name),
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
            accentIndex: this.hostPlayers.size % 4,
            streak: 0,
            conn,
          };
          this.hostPlayers.set(guestId, guest);
          this.connToPlayerId.set(conn, guestId);
          this.broadcastState();
          return;
        }

        const pid = this.connToPlayerId.get(conn);
        if (!pid) return;
        if (type === 'room:leave') {
          this.removeGuest(conn);
          return;
        }
        this.handleHostAction(pid, msg);
      });

      const onDrop = () => this.removeGuest(conn);
      conn.on('close', onDrop);
      conn.on('error', onDrop);
    });

    peer.on('error', (err) => {
      if (this.disposed) return;
      if (err.type === 'unavailable-id' && attempt < 4) {
        this.createRoom(payload, attempt + 1);
        return;
      }
      this.onStatus('connected');
      this.onMessage({
        type: 'room:error',
        message: 'Could not open live P2P room. Please try again.',
      });
    });
  }

  private removeGuest(conn: DataConnection) {
    const pid = this.connToPlayerId.get(conn);
    if (!pid) return;
    this.connToPlayerId.delete(conn);
    this.hostPlayers.delete(pid);
    if (this.room && this.room.status === 'countdown' && this.hostPlayers.size < 2) {
      this.clearTimers();
      this.room.status = 'waiting';
      this.room.countdownSeconds = 3;
      this.onMessage({
        type: 'room:error',
        message: 'Opponent left before the match started. Returned to lobby.',
      });
      this.broadcastState();
      return;
    }
    if (this.room && this.room.status === 'playing') {
      const allLeftSubmitted = Array.from(this.hostPlayers.values()).every((p) => p.submitted);
      if (this.hostPlayers.size >= 1 && allLeftSubmitted) {
        this.finishRound();
        return;
      }
    }
    this.broadcastState();
  }

  private joinRoom(codeRaw: unknown, nameRaw: unknown) {
    const code = typeof codeRaw === 'string' ? codeRaw.trim().toUpperCase() : '';
    if (!/^[A-Z0-9]{6}$/.test(code)) {
      this.onMessage({ type: 'room:error', message: 'Enter a valid 6-character room code.' });
      return;
    }

    this.cleanupPeer();
    this.onStatus('connecting');
    const peer = new Peer(PEER_CONFIG);
    this.peer = peer;
    let joined = false;

    const connectTimer = window.setTimeout(() => {
      if (!joined && !this.disposed) {
        this.cleanupPeer();
        this.onStatus('connected');
        this.onMessage({
          type: 'room:error',
          message: `Room ${code} was not found or host is offline.`,
        });
      }
    }, 9000);

    peer.on('open', () => {
      if (this.disposed) return;
      const conn = peer.connect(`${PEER_PREFIX}${code}`, { reliable: true });
      this.hostConn = conn;

      conn.on('open', () => {
        conn.send({
          type: 'room:join',
          code,
          name: sanitizeName(nameRaw),
          playerId: this.playerId,
        });
      });

      conn.on('data', (raw) => {
        if (!raw || typeof raw !== 'object') return;
        const msg = raw as ServerMessage;
        if (msg.type === 'room:state') {
          joined = true;
          window.clearTimeout(connectTimer);
          this.onStatus('connected');
        } else if (msg.type === 'room:error') {
          window.clearTimeout(connectTimer);
          this.onStatus('connected');
        }
        this.onMessage(msg);
      });

      conn.on('close', () => {
        window.clearTimeout(connectTimer);
        if (this.disposed) return;
        if (joined) {
          this.onMessage({ type: 'room:left' });
          this.onMessage({ type: 'room:error', message: 'Host closed the room.' });
        }
        this.cleanupPeer();
        this.onStatus('connected');
      });

      conn.on('error', () => {
        window.clearTimeout(connectTimer);
        if (this.disposed) return;
        this.cleanupPeer();
        this.onStatus('connected');
        this.onMessage({
          type: 'room:error',
          message: `Could not connect to room ${code}. Check the code and try again.`,
        });
      });
    });

    peer.on('error', (err) => {
      window.clearTimeout(connectTimer);
      if (this.disposed) return;
      this.cleanupPeer();
      this.onStatus('connected');
      this.onMessage({
        type: 'room:error',
        message:
          err.type === 'peer-unavailable'
            ? `Room ${code} was not found.`
            : 'Unable to reach peer network right now. Please retry.',
      });
    });
  }

  send(payload: Record<string, unknown>) {
    if (this.disposed) return;
    const type = String(payload.type ?? '');

    if (type === 'room:create') {
      this.createRoom(payload);
      return;
    }
    if (type === 'room:join') {
      this.joinRoom(payload.code, payload.name);
      return;
    }
    if (type === 'room:leave') {
      if (this.hostConn && this.hostConn.open) {
        this.hostConn.send({ type: 'room:leave' });
      }
      this.cleanupPeer();
      this.onStatus('connected');
      this.onMessage({ type: 'room:left' });
      return;
    }

    if (this.isHost) {
      this.handleHostAction(this.playerId, payload);
      return;
    }

    if (this.hostConn && this.hostConn.open) {
      this.hostConn.send(payload);
    }
  }

  destroy() {
    this.disposed = true;
    this.cleanupPeer();
  }
}

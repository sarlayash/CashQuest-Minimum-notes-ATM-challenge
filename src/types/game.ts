export const DENOMINATIONS = [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1] as const;

export type Denomination = (typeof DENOMINATIONS)[number];

export type Difficulty = 'standard' | 'vault' | 'central';

export type SoloMode = 'sprint' | 'streak';

export type AppView = 'home' | 'solo' | 'multiplayer' | 'dispenser' | 'leaderboard';

export type MultiplayerMode = 'duel' | 'relay';

export interface NoteBreakdownItem {
  denomination: Denomination;
  count: number;
  subtotal: number;
  beforeAmount: number;
  afterAmount: number;
}

export interface ATMResult {
  valid: boolean;
  amount: number;
  error?: string;
  breakdown: NoteBreakdownItem[];
  totalNotes: number;
  formattedOutput: string;
}

export type NoteSelection = Record<number, number>;

export interface SubmissionEvaluation {
  status: 'optimal' | 'suboptimal' | 'mismatch';
  submittedAmount: number;
  targetAmount: number;
  submittedNotes: number;
  optimalNotes: number;
  extraNotes: number;
  optimalBreakdown: NoteBreakdownItem[];
  pointsEarned: number;
}

export interface PublicRoomSummary {
  code: string;
  hostName: string;
  mode: MultiplayerMode;
  difficulty: Difficulty;
  playerCount: number;
  maxPlayers: number;
  roundsTotal: number;
  status: 'waiting' | 'active' | 'finished';
  createdAt: number;
}

export interface RoomPlayer {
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
}

export interface RoomRoundResult {
  roundIndex: number;
  targetAmount: number;
  optimalNotes: number;
  winnerId: string | null;
  winnerName: string | null;
  submissions: Array<{
    playerId: string;
    playerName: string;
    status: 'optimal' | 'suboptimal' | 'mismatch';
    submittedNotes: number;
    timeMs: number;
    points: number;
  }>;
}

export interface RoomSnapshot {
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
  players: RoomPlayer[];
  history: RoomRoundResult[];
  winnerId: string | null;
  createdAt: number;
}

export type ServerMessage =
  | { type: 'welcome'; playerId: string; rooms: PublicRoomSummary[] }
  | { type: 'rooms:list'; rooms: PublicRoomSummary[] }
  | { type: 'room:state'; room: RoomSnapshot }
  | { type: 'room:left' }
  | { type: 'room:error'; message: string }
  | { type: 'room:round_feedback'; evaluation: SubmissionEvaluation; timeMs: number }
  | { type: 'pong'; serverTime: number };

export type ClientMessage =
  | { type: 'rooms:subscribe' }
  | { type: 'player:rename'; name: string }
  | {
      type: 'room:create';
      name: string;
      mode: MultiplayerMode;
      difficulty: Difficulty;
      roundsTotal: number;
      maxPlayers: number;
    }
  | { type: 'room:join'; code: string; name: string }
  | { type: 'room:leave' }
  | { type: 'room:start' }
  | { type: 'room:rematch' }
  | { type: 'room:progress'; noteCount: number; currentSum: number }
  | { type: 'room:submit'; selection: NoteSelection };

export type LeaderboardMode = 'solo_sprint' | 'solo_streak' | 'multiplayer_duel';

export interface LeaderboardEntry {
  id: string;
  uid: string;
  displayName: string;
  photoUrl: string | null;
  mode: LeaderboardMode;
  difficulty: Difficulty;
  score: number;
  bestStreak: number;
  optimalRate: number;
  roundsCleared: number;
  updatedAt: unknown;
}

export interface MatchRecord {
  id: string;
  ownerId: string;
  mode: LeaderboardMode;
  difficulty: Difficulty;
  score: number;
  roundsCleared: number;
  optimalRounds: number;
  bestStreak: number;
  outcome: 'completed' | 'victory' | 'defeat' | 'draw';
  opponentName: string | null;
  createdAt: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  photoUrl: string | null;
  totalScore: number;
  matchesPlayed: number;
  optimalClears: number;
  bestStreak: number;
  duelWins: number;
  updatedAt: unknown;
}

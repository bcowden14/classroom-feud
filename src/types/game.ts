export interface AnswerSlot {
  text: string;
  points: number;
}

export interface GameRound {
  id: string;
  prompt: string;
  answers: AnswerSlot[]; // Up to 8 items, typically sorted high-to-low
}

export interface FastMoneyQuestion {
  question: string;
  sampleAnswers: string; // Host cheat-sheet hint
}

export interface FastMoneyEntry {
  answer: string;
  points: number;
  answerRevealed: boolean;
  pointsRevealed: boolean;
}

export interface FastMoneyState {
  p1Name: string;
  p2Name: string;
  timerSeconds: number;
  timerRunning: boolean;
  maskP1ForP2: boolean;
  questions: FastMoneyQuestion[]; // Length 5
  p1Entries: FastMoneyEntry[]; // Length 5
  p2Entries: FastMoneyEntry[]; // Length 5
}

export type TeamControlStatus =
  | 'faceoff'
  | 'team1'
  | 'team2'
  | 'steal_team1'
  | 'steal_team2';

export interface GameState {
  rounds: GameRound[];
  currentRoundIndex: number;
  revealedSlots: boolean[]; // Length 8
  strikes: number; // 0 to 3
  team1Name: string;
  team2Name: string;
  team1Score: number;
  team2Score: number;
  multiplier: 1 | 2 | 3;
  questionVisibleOnBoard: boolean;
  teamControl: TeamControlStatus;
  gameMode: 'main' | 'fastmoney';
  fastMoney: FastMoneyState;
  lastUpdated: number;
}

export type AppMode = 'launcher' | 'control' | 'board';

export type AudioCueKey =
  | 'ding'
  | 'buzzer'
  | 'repeat'
  | 'zero'
  | 'faceoff'
  | 'timesUp'
  | 'win'
  | 'theme';

export interface CustomAudioClipMeta {
  key: AudioCueKey;
  fileName: string;
  mimeType: string;
  size: number;
  updatedAt: number;
}

export interface CustomAudioClipRecord extends CustomAudioClipMeta {
  dataUrl: string;
}

export interface SavedDeck {
  id: string;
  title: string;
  rounds: GameRound[];
  fastMoneyQuestions: FastMoneyQuestion[];
  updatedAt: number;
}

export type SyncEvent =
  | { type: 'PLAY_SFX'; cue: AudioCueKey | 'tick' }
  | { type: 'TOGGLE_THEME'; themePlaying: boolean }
  | { type: 'TRIGGER_STRIKE'; strikeCount: number }
  | { type: 'TRIGGER_CONFETTI'; confettiReason: 'round' | 'fastmoney' };

export type LocalSyncMessage =
  | { type: 'STATE_SYNC'; state: GameState }
  | { type: 'PLAY_SFX'; cue: AudioCueKey | 'tick' }
  | { type: 'TOGGLE_THEME'; playing: boolean }
  | { type: 'TRIGGER_STRIKE'; count: number }
  | { type: 'TRIGGER_CONFETTI'; reason: 'round' | 'fastmoney' }
  | { type: 'CUSTOM_AUDIO_RELOAD' }
  | { type: 'CUSTOM_AUDIO_SYNC'; clips: CustomAudioClipRecord[] }
  | { type: 'PING_BOARD' }
  | { type: 'PONG_BOARD' }
  | { type: 'REQUEST_INITIAL_STATE' };

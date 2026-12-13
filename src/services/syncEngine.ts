import type {
  AudioCueKey,
  CustomAudioClipRecord,
  GameState,
  LocalSyncMessage,
  SavedDeck,
  SyncEvent,
} from '../types/game';

const CHANNEL_NAME = 'classroom_family_feud_dual_screen';
export const STORAGE_KEY = 'classroom_family_feud_state_v2';
const LOCAL_DECKS_KEY = 'classroom_feud_local_decks_v1';

export function loadPersistedState(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (parsed && Array.isArray(parsed.rounds)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function persistStateLocally(state: GameState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function listSavedDecks(): SavedDeck[] {
  try {
    const raw = localStorage.getItem(LOCAL_DECKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedDeck[];
    return Array.isArray(parsed)
      ? parsed.sort((a, b) => b.updatedAt - a.updatedAt)
      : [];
  } catch {
    return [];
  }
}

export function saveDeckLocally(deck: SavedDeck): SavedDeck {
  const saved: SavedDeck = { ...deck, updatedAt: Date.now() };
  const existing = listSavedDecks().filter((d) => d.id !== saved.id);
  localStorage.setItem(LOCAL_DECKS_KEY, JSON.stringify([saved, ...existing]));
  return saved;
}

export function deleteDeckLocally(deckId: string): void {
  const next = listSavedDecks().filter((d) => d.id !== deckId);
  localStorage.setItem(LOCAL_DECKS_KEY, JSON.stringify(next));
}

export interface SyncCallbacks {
  onStateSync?: (state: GameState) => void;
  onPlaySfx?: (cue: AudioCueKey | 'tick') => void;
  onToggleTheme?: (playing: boolean) => void;
  onTriggerStrike?: (count: number) => void;
  onTriggerConfetti?: (reason: 'round' | 'fastmoney') => void;
  onCustomAudioSync?: (clips: CustomAudioClipRecord[]) => void;
  onCustomAudioReload?: () => void;
  onBoardConnected?: () => void;
  onRequestInitialState?: () => void;
}

export class DualScreenSync {
  private channel: BroadcastChannel | null = null;
  private role: 'control' | 'board';
  private popupWindow: Window | null = null;
  private callbacks: SyncCallbacks;
  private boundStorageHandler: (e: StorageEvent) => void;
  private boundPostMessageHandler: (e: MessageEvent) => void;

  constructor(role: 'control' | 'board', callbacks: SyncCallbacks) {
    this.role = role;
    this.callbacks = callbacks;

    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      this.channel.onmessage = (event: MessageEvent<LocalSyncMessage>) => {
        this.handleMessage(event.data);
      };
    }

    this.boundStorageHandler = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as GameState;
          this.callbacks.onStateSync?.(parsed);
        } catch {
          // Ignore malformed JSON
        }
      }
    };
    window.addEventListener('storage', this.boundStorageHandler);

    this.boundPostMessageHandler = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const data = e.data as LocalSyncMessage;
      if (data && typeof data === 'object' && 'type' in data) {
        this.handleMessage(data);
      }
    };
    window.addEventListener('message', this.boundPostMessageHandler);
  }

  attachPopupWindow(win: Window | null) {
    this.popupWindow = win;
  }

  private handleMessage(msg: LocalSyncMessage) {
    if (!msg) return;
    switch (msg.type) {
      case 'STATE_SYNC':
        this.callbacks.onStateSync?.(msg.state);
        break;
      case 'PLAY_SFX':
        this.callbacks.onPlaySfx?.(msg.cue);
        break;
      case 'TOGGLE_THEME':
        this.callbacks.onToggleTheme?.(msg.playing);
        break;
      case 'TRIGGER_STRIKE':
        this.callbacks.onTriggerStrike?.(msg.count);
        break;
      case 'TRIGGER_CONFETTI':
        this.callbacks.onTriggerConfetti?.(msg.reason);
        break;
      case 'CUSTOM_AUDIO_SYNC':
        this.callbacks.onCustomAudioSync?.(msg.clips);
        break;
      case 'CUSTOM_AUDIO_RELOAD':
        this.callbacks.onCustomAudioReload?.();
        break;
      case 'PING_BOARD':
        if (this.role === 'board') {
          this.send({ type: 'PONG_BOARD' });
        }
        break;
      case 'PONG_BOARD':
        this.callbacks.onBoardConnected?.();
        break;
      case 'REQUEST_INITIAL_STATE':
        this.callbacks.onRequestInitialState?.();
        break;
    }
  }

  send(msg: LocalSyncMessage) {
    try {
      this.channel?.postMessage(msg);
    } catch {
      // Ignore closed channel
    }
    try {
      if (this.popupWindow && !this.popupWindow.closed) {
        this.popupWindow.postMessage(msg, window.location.origin);
      }
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage(msg, window.location.origin);
      }
    } catch {
      // Ignore cross-origin postMessage errors
    }
  }

  publishState(state: GameState, event?: SyncEvent) {
    persistStateLocally(state);
    this.send({ type: 'STATE_SYNC', state });

    if (event) {
      if (event.type === 'PLAY_SFX') {
        this.send({ type: 'PLAY_SFX', cue: event.cue });
      } else if (event.type === 'TOGGLE_THEME') {
        this.send({ type: 'TOGGLE_THEME', playing: event.themePlaying });
      } else if (event.type === 'TRIGGER_STRIKE') {
        this.send({ type: 'TRIGGER_STRIKE', count: event.strikeCount });
      } else if (event.type === 'TRIGGER_CONFETTI') {
        this.send({ type: 'TRIGGER_CONFETTI', reason: event.confettiReason });
      }
    }
  }

  destroy() {
    this.channel?.close();
    window.removeEventListener('storage', this.boundStorageHandler);
    window.removeEventListener('message', this.boundPostMessageHandler);
  }
}

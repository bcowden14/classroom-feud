import { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import type {
  AppMode,
  AudioCueKey,
  FastMoneyQuestion,
  GameRound,
  GameState,
  SyncEvent,
} from './types/game';
import { createInitialGameState } from './data/defaultDeck';
import { customAudioStore } from './audio/customAudioStore';
import { soundEngine } from './audio/soundEngine';
import { DualScreenSync, loadPersistedState } from './services/syncEngine';
import { RoleLauncher } from './components/RoleLauncher';
import { BigBoardView } from './components/BigBoardView';
import { ControlBoardView } from './components/ControlBoardView';
import { EditorModal } from './components/EditorModal';
import { AudioPackModal } from './components/AudioPackModal';
import { DualScreenHelpModal } from './components/DualScreenHelpModal';

function getInitialMode(): AppMode {
  const params = new URLSearchParams(window.location.search);
  const modeParam = params.get('mode');
  return modeParam === 'board' || modeParam === 'control'
    ? modeParam
    : 'launcher';
}

function updateModeUrl(mode: AppMode) {
  const pathname = window.location.pathname.startsWith('/')
    ? window.location.pathname
    : '/';
  const nextUrl = mode === 'launcher' ? pathname : `${pathname}?mode=${mode}`;
  window.history.replaceState({}, '', nextUrl);
}

export default function App() {
  const [mode, setMode] = useState<AppMode>(getInitialMode);
  const [gameState, setGameState] = useState<GameState>(
    () => loadPersistedState() ?? createInitialGameState()
  );
  const [boardConnected, setBoardConnected] = useState(false);
  const [strikeOverlayCount, setStrikeOverlayCount] = useState<number | null>(
    null
  );
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [themePlaying, setThemePlaying] = useState(false);

  // Modals & Split-Screen Preview
  const [showEditor, setShowEditor] = useState(false);
  const [showAudioPack, setShowAudioPack] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showSplitBoard, setShowSplitBoard] = useState(false);

  const syncRef = useRef<DualScreenSync | null>(null);
  const stateRef = useRef<GameState>(gameState);
  stateRef.current = gameState;
  const strikeTimerRef = useRef<number | null>(null);

  const fireConfetti = useCallback((reason: 'round' | 'fastmoney') => {
    const particleCount = reason === 'fastmoney' ? 140 : 85;
    confetti({
      particleCount,
      spread: 75,
      origin: { y: 0.62 },
      colors: ['#fbbf24', '#fef08a', '#3b82f6', '#10b981', '#ffffff'],
    });
  }, []);

  const flashStrikeOverlay = useCallback((count: number) => {
    setStrikeOverlayCount(Math.max(1, Math.min(3, count)));
    if (strikeTimerRef.current !== null) {
      window.clearTimeout(strikeTimerRef.current);
    }
    strikeTimerRef.current = window.setTimeout(() => {
      setStrikeOverlayCount(null);
    }, 1500);
  }, []);

  // Init IndexedDB audio store
  useEffect(() => {
    customAudioStore.init();
  }, []);

  // Dual-Monitor Window Sync Lifecycle
  useEffect(() => {
    if (mode === 'launcher') {
      syncRef.current?.destroy();
      syncRef.current = null;
      return;
    }

    const engine = new DualScreenSync(mode, {
      onStateSync: (incoming) => {
        setGameState((prev) =>
          incoming.lastUpdated >= prev.lastUpdated ? incoming : prev
        );
      },
      onPlaySfx: (cue) => {
        if (mode === 'board') {
          soundEngine.play(cue);
        }
      },
      onToggleTheme: (playing) => {
        setThemePlaying(playing);
        if (mode === 'board') {
          soundEngine.toggleTheme(playing);
        }
      },
      onTriggerStrike: (count) => {
        if (mode === 'board') {
          flashStrikeOverlay(count);
          soundEngine.play('buzzer');
        }
      },
      onTriggerConfetti: (reason) => {
        if (mode === 'board') {
          fireConfetti(reason);
        }
      },
      onCustomAudioSync: async (clips) => {
        await customAudioStore.importSyncedClips(clips);
      },
      onCustomAudioReload: async () => {
        await customAudioStore.reloadFromDb();
      },
      onBoardConnected: () => {
        setBoardConnected(true);
      },
      onRequestInitialState: () => {
        if (mode === 'control') {
          engine.send({ type: 'STATE_SYNC', state: stateRef.current });
          const clips = customAudioStore.getAllClips();
          if (clips.length > 0) {
            engine.send({ type: 'CUSTOM_AUDIO_SYNC', clips });
          }
        }
      },
    });

    syncRef.current = engine;

    if (mode === 'board') {
      engine.send({ type: 'PONG_BOARD' });
      engine.send({ type: 'REQUEST_INITIAL_STATE' });
    } else if (mode === 'control') {
      engine.send({ type: 'PING_BOARD' });
      engine.publishState(stateRef.current);
    }

    return () => {
      engine.destroy();
      syncRef.current = null;
    };
  }, [mode, flashStrikeOverlay, fireConfetti]);

  const updateState = useCallback(
    (updater: (prev: GameState) => GameState, event?: SyncEvent) => {
      setGameState((prev) => {
        const next: GameState = {
          ...updater(prev),
          lastUpdated: Date.now(),
        };
        syncRef.current?.publishState(next, event);
        return next;
      });
    },
    []
  );

  // Fast Money Countdown Timer (driven by Host Control)
  useEffect(() => {
    if (mode !== 'control' || !gameState.fastMoney.timerRunning) return;
    const interval = window.setInterval(() => {
      setGameState((prev) => {
        if (!prev.fastMoney.timerRunning) return prev;
        const nextSec = Math.max(0, prev.fastMoney.timerSeconds - 1);
        const reachedZero = nextSec === 0;
        const next: GameState = {
          ...prev,
          fastMoney: {
            ...prev.fastMoney,
            timerSeconds: nextSec,
            timerRunning: !reachedZero,
          },
          lastUpdated: Date.now(),
        };
        if (reachedZero) {
          soundEngine.play('timesUp');
          syncRef.current?.publishState(next, {
            type: 'PLAY_SFX',
            cue: 'timesUp',
          });
        } else if (nextSec <= 5) {
          soundEngine.play('tick');
          syncRef.current?.publishState(next, {
            type: 'PLAY_SFX',
            cue: 'tick',
          });
        } else {
          syncRef.current?.publishState(next);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [mode, gameState.fastMoney.timerRunning]);

  const handlePlaySfx = useCallback((cue: AudioCueKey) => {
    soundEngine.play(cue);
    syncRef.current?.publishState(stateRef.current, {
      type: 'PLAY_SFX',
      cue,
    });
  }, []);

  const handleToggleTheme = useCallback(() => {
    const nextPlaying = !themePlaying;
    setThemePlaying(nextPlaying);
    soundEngine.toggleTheme(nextPlaying);
    syncRef.current?.publishState(stateRef.current, {
      type: 'TOGGLE_THEME',
      themePlaying: nextPlaying,
    });
  }, [themePlaying]);

  const handleTriggerStrike = useCallback((increment: boolean) => {
    soundEngine.play('buzzer');
    if (increment) {
      setGameState((prev) => {
        const nextStrikes = Math.min(3, prev.strikes + 1);
        const next: GameState = {
          ...prev,
          strikes: nextStrikes,
          lastUpdated: Date.now(),
        };
        syncRef.current?.publishState(next, {
          type: 'TRIGGER_STRIKE',
          strikeCount: nextStrikes,
        });
        return next;
      });
    } else {
      syncRef.current?.publishState(stateRef.current, {
        type: 'TRIGGER_STRIKE',
        strikeCount: 1,
      });
    }
  }, []);

  const handleTriggerConfetti = useCallback(
    (reason: 'round' | 'fastmoney') => {
      syncRef.current?.publishState(stateRef.current, {
        type: 'TRIGGER_CONFETTI',
        confettiReason: reason,
      });
    },
    []
  );

  // Keyboard shortcuts (1-8 toggle slots, X triggers strike)
  useEffect(() => {
    if (mode !== 'control') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (showEditor || showAudioPack || showHelp) return;

      if (
        e.key >= '1' &&
        e.key <= '8' &&
        stateRef.current.gameMode === 'main'
      ) {
        const idx = Number(e.key) - 1;
        const round =
          stateRef.current.rounds[stateRef.current.currentRoundIndex];
        if (!round?.answers[idx]) return;
        const willReveal = !stateRef.current.revealedSlots[idx];
        updateState(
          (prev) => {
            const nextSlots = [...prev.revealedSlots];
            nextSlots[idx] = !nextSlots[idx];
            return { ...prev, revealedSlots: nextSlots };
          },
          willReveal ? { type: 'PLAY_SFX', cue: 'ding' } : undefined
        );
        if (willReveal) {
          soundEngine.play('ding');
        }
      } else if (
        e.key.toLowerCase() === 'x' &&
        stateRef.current.gameMode === 'main'
      ) {
        handleTriggerStrike(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    mode,
    showEditor,
    showAudioPack,
    showHelp,
    updateState,
    handleTriggerStrike,
  ]);

  const handleSelectMode = (nextMode: AppMode) => {
    setMode(nextMode);
    updateModeUrl(nextMode);
    window.scrollTo(0, 0);
  };

  const handleOpenBigBoardPopup = () => {
    const pathname = window.location.pathname.startsWith('/')
      ? window.location.pathname
      : '/';
    const boardUrl = `${pathname}?mode=board`;
    const popup = window.open(
      boardUrl,
      'classroom_feud_big_board',
      'width=1280,height=800,menubar=no,toolbar=no,location=no,status=no'
    );
    if (popup) {
      syncRef.current?.attachPopupWindow(popup);
      window.setTimeout(() => {
        syncRef.current?.send({ type: 'STATE_SYNC', state: stateRef.current });
        const clips = customAudioStore.getAllClips();
        if (clips.length > 0) {
          syncRef.current?.send({ type: 'CUSTOM_AUDIO_SYNC', clips });
        }
      }, 800);
    }
  };

  const handleLaunchDualWindow = () => {
    handleSelectMode('control');
    handleOpenBigBoardPopup();
  };

  const handleUnlockBoardAudio = async () => {
    const ok = await soundEngine.unlock();
    setAudioUnlocked(ok);
    soundEngine.play('ding');
  };

  const handleSaveEditor = (
    rounds: GameRound[],
    fastMoneyQuestions: FastMoneyQuestion[]
  ) => {
    updateState((prev) => ({
      ...prev,
      rounds,
      currentRoundIndex: Math.min(prev.currentRoundIndex, rounds.length - 1),
      revealedSlots: Array(8).fill(false),
      strikes: 0,
      fastMoney: {
        ...prev.fastMoney,
        questions: fastMoneyQuestions,
      },
    }));
  };

  const handleAudioClipsChanged = () => {
    const clips = customAudioStore.getAllClips();
    syncRef.current?.send({ type: 'CUSTOM_AUDIO_SYNC', clips });
    syncRef.current?.send({ type: 'CUSTOM_AUDIO_RELOAD' });
  };

  return (
    <>
      {mode === 'launcher' && (
        <RoleLauncher
          onSelectMode={(m) => handleSelectMode(m)}
          onLaunchDualWindow={handleLaunchDualWindow}
          onOpenHelp={() => setShowHelp(true)}
        />
      )}

      {mode === 'board' && (
        <BigBoardView
          gameState={gameState}
          strikeOverlayCount={strikeOverlayCount}
          audioUnlocked={audioUnlocked}
          onUnlockAudio={handleUnlockBoardAudio}
          onSwitchToLauncher={() => handleSelectMode('launcher')}
        />
      )}

      {mode === 'control' && (
        <>
          {showSplitBoard && (
            <div
              style={{
                borderBottom: '3px solid #fbbf24',
                maxHeight: '52vh',
                overflowY: 'auto',
              }}
            >
              <BigBoardView
                gameState={gameState}
                strikeOverlayCount={strikeOverlayCount}
                audioUnlocked={audioUnlocked}
                onUnlockAudio={handleUnlockBoardAudio}
                onSwitchToLauncher={() => setShowSplitBoard(false)}
              />
            </div>
          )}
          <ControlBoardView
            gameState={gameState}
            boardConnected={boardConnected}
            themePlaying={themePlaying}
            showSplitBoard={showSplitBoard}
            onToggleSplitBoard={() => setShowSplitBoard((v) => !v)}
            onUpdateState={updateState}
            onPlaySfx={handlePlaySfx}
            onToggleTheme={handleToggleTheme}
            onTriggerStrike={(inc) => {
              handleTriggerStrike(inc);
              if (showSplitBoard) {
                flashStrikeOverlay(
                  inc ? Math.min(3, gameState.strikes + 1) : 1
                );
              }
            }}
            onTriggerConfetti={(reason) => {
              handleTriggerConfetti(reason);
              if (showSplitBoard) {
                fireConfetti(reason);
              }
            }}
            onOpenBigBoardPopup={handleOpenBigBoardPopup}
            onOpenEditor={() => setShowEditor(true)}
            onOpenAudioPack={() => setShowAudioPack(true)}
            onOpenHelp={() => setShowHelp(true)}
            onSwitchToLauncher={() => handleSelectMode('launcher')}
          />
        </>
      )}

      {showEditor && (
        <EditorModal
          gameState={gameState}
          onSaveToGame={handleSaveEditor}
          onClose={() => setShowEditor(false)}
        />
      )}

      {showAudioPack && (
        <AudioPackModal
          onClipsChanged={handleAudioClipsChanged}
          onClose={() => setShowAudioPack(false)}
        />
      )}

      {showHelp && <DualScreenHelpModal onClose={() => setShowHelp(false)} />}
    </>
  );
}

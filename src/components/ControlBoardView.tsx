import React from 'react';
import {
  Monitor,
  Volume2,
  Music,
  Edit3,
  HelpCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  XCircle,
  RotateCcw,
  Trophy,
  Play,
  Pause,
  Sparkles,
  Upload,
} from 'lucide-react';
import type {
  AudioCueKey,
  GameState,
  SyncEvent,
  TeamControlStatus,
} from '../types/game';
import {
  calculateFastMoneyTotal,
  calculateRoundPot,
} from '../data/defaultDeck';

interface ControlBoardViewProps {
  gameState: GameState;
  boardConnected: boolean;
  themePlaying: boolean;
  showSplitBoard: boolean;
  onToggleSplitBoard: () => void;
  onUpdateState: (
    updater: (prev: GameState) => GameState,
    event?: SyncEvent
  ) => void;
  onPlaySfx: (cue: AudioCueKey) => void;
  onToggleTheme: () => void;
  onTriggerStrike: (increment: boolean) => void;
  onTriggerConfetti: (reason: 'round' | 'fastmoney') => void;
  onOpenBigBoardPopup: () => void;
  onOpenEditor: () => void;
  onOpenAudioPack: () => void;
  onOpenHelp: () => void;
  onSwitchToLauncher: () => void;
}

export const ControlBoardView: React.FC<ControlBoardViewProps> = ({
  gameState,
  boardConnected,
  themePlaying,
  showSplitBoard,
  onToggleSplitBoard,
  onUpdateState,
  onPlaySfx,
  onToggleTheme,
  onTriggerStrike,
  onTriggerConfetti,
  onOpenBigBoardPopup,
  onOpenEditor,
  onOpenAudioPack,
  onOpenHelp,
  onSwitchToLauncher,
}) => {
  const currentRound = gameState.rounds[gameState.currentRoundIndex];
  const roundPot = calculateRoundPot(gameState);
  const fastMoneyTotal = calculateFastMoneyTotal(gameState);
  const fm = gameState.fastMoney;

  const toggleSlot = (idx: number) => {
    const isCurrentlyRevealed = gameState.revealedSlots[idx];
    onUpdateState(
      (prev) => {
        const nextRevealed = [...prev.revealedSlots];
        nextRevealed[idx] = !nextRevealed[idx];
        return { ...prev, revealedSlots: nextRevealed };
      },
      !isCurrentlyRevealed ? { type: 'PLAY_SFX', cue: 'ding' } : undefined
    );
  };

  const switchRound = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= gameState.rounds.length) return;
    onUpdateState((prev) => ({
      ...prev,
      currentRoundIndex: nextIdx,
      revealedSlots: Array(8).fill(false),
      strikes: 0,
      teamControl: 'faceoff',
    }));
  };

  const awardPot = (team: 1 | 2) => {
    if (roundPot <= 0) return;
    onUpdateState(
      (prev) => ({
        ...prev,
        team1Score: team === 1 ? prev.team1Score + roundPot : prev.team1Score,
        team2Score: team === 2 ? prev.team2Score + roundPot : prev.team2Score,
      }),
      { type: 'PLAY_SFX', cue: 'win' }
    );
    onTriggerConfetti('round');
  };

  const revealAllSlots = () => {
    onUpdateState((prev) => ({
      ...prev,
      revealedSlots: Array(8).fill(true),
    }));
  };

  const hideAllSlots = () => {
    onUpdateState((prev) => ({
      ...prev,
      revealedSlots: Array(8).fill(false),
      strikes: 0,
    }));
  };

  const setTeamControl = (status: TeamControlStatus) => {
    onUpdateState((prev) => ({ ...prev, teamControl: status }));
  };

  const updateFmEntry = (
    player: 'p1' | 'p2',
    index: number,
    patch: Partial<GameState['fastMoney']['p1Entries'][number]>,
    sfx?: AudioCueKey
  ) => {
    onUpdateState(
      (prev) => {
        const key = player === 'p1' ? 'p1Entries' : 'p2Entries';
        const nextEntries = prev.fastMoney[key].map((item, i) =>
          i === index ? { ...item, ...patch } : item
        );
        return {
          ...prev,
          fastMoney: { ...prev.fastMoney, [key]: nextEntries },
        };
      },
      sfx ? { type: 'PLAY_SFX', cue: sfx } : undefined
    );
  };

  const resetFastMoney = () => {
    onUpdateState((prev) => ({
      ...prev,
      fastMoney: {
        ...prev.fastMoney,
        timerSeconds: 20,
        timerRunning: false,
        maskP1ForP2: false,
        p1Entries: prev.fastMoney.p1Entries.map(() => ({
          answer: '',
          points: 0,
          answerRevealed: false,
          pointsRevealed: false,
        })),
        p2Entries: prev.fastMoney.p2Entries.map(() => ({
          answer: '',
          points: 0,
          answerRevealed: false,
          pointsRevealed: false,
        })),
      },
    }));
  };

  return (
    <div className="control-shell" id="controlBoardView">
      {/* Sticky Host Top Bar */}
      <header className="control-header">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onSwitchToLauncher}
            title="Back to Start Screen"
          >
            <ArrowLeft size={15} />
          </button>
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.25rem',
              letterSpacing: '0.04em',
              color: '#fde047',
              textTransform: 'uppercase',
            }}
          >
            Host Console
          </span>
          {boardConnected && (
            <span className="badge badge-green">Big Board Connected</span>
          )}
        </div>

        {/* Mode Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <button
            id="switchMainModeBtn"
            type="button"
            className={`btn btn-sm ${
              gameState.gameMode === 'main' ? 'btn-gold' : 'btn-ghost'
            }`}
            onClick={() =>
              onUpdateState((prev) => ({ ...prev, gameMode: 'main' }))
            }
          >
            Main Game
          </button>
          <button
            id="switchFastMoneyModeBtn"
            type="button"
            className={`btn btn-sm ${
              gameState.gameMode === 'fastmoney' ? 'btn-gold' : 'btn-ghost'
            }`}
            onClick={() =>
              onUpdateState((prev) => ({ ...prev, gameMode: 'fastmoney' }))
            }
          >
            Fast Money
          </button>
        </div>

        {/* Action Buttons */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            flexWrap: 'wrap',
          }}
        >
          <button
            id="toggleSplitBoardBtn"
            type="button"
            className={`btn btn-sm ${showSplitBoard ? 'btn-gold' : 'btn-ghost'}`}
            onClick={onToggleSplitBoard}
            title="Show live Big Board preview right inside this window"
          >
            <Monitor size={14} />{' '}
            {showSplitBoard ? 'Hide Preview' : 'Split Preview'}
          </button>
          <button
            id="openBigBoardPopupBtn"
            type="button"
            className="btn btn-success btn-sm"
            onClick={onOpenBigBoardPopup}
          >
            <Monitor size={14} /> Open Big Board
          </button>
          <button
            id="openEditorBtn"
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onOpenEditor}
          >
            <Edit3 size={14} /> Questions &amp; Decks
          </button>
          <button
            id="openAudioPackBtn"
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onOpenAudioPack}
          >
            <Upload size={14} /> Audio Clips
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onOpenHelp}
            title="Two-Monitor Setup Help"
          >
            <HelpCircle size={14} />
          </button>
        </div>
      </header>

      {/* MAIN GAME HOST WORKSPACE */}
      {gameState.gameMode === 'main' ? (
        <main className="control-main" id="cbMainGamePanel">
          {/* Left Column: Round & Secret Answer Key */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            {/* Round Navigator & Prompt */}
            <section className="control-panel">
              <div className="panel-heading">
                <h2>
                  Round {gameState.currentRoundIndex + 1} of{' '}
                  {gameState.rounds.length}
                </h2>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={gameState.currentRoundIndex <= 0}
                    onClick={() => switchRound(gameState.currentRoundIndex - 1)}
                  >
                    <ChevronLeft size={15} /> Prev
                  </button>
                  <select
                    aria-label="Select Round"
                    className="select"
                    style={{ width: 'auto', padding: '0.35rem 0.65rem' }}
                    value={gameState.currentRoundIndex}
                    onChange={(e) => switchRound(Number(e.target.value))}
                  >
                    {gameState.rounds.map((r, i) => (
                      <option key={r.id} value={i}>
                        Round {i + 1}: {r.prompt.slice(0, 38)}
                        {r.prompt.length > 38 ? '…' : ''}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={
                      gameState.currentRoundIndex >= gameState.rounds.length - 1
                    }
                    onClick={() => switchRound(gameState.currentRoundIndex + 1)}
                  >
                    Next <ChevronRight size={15} />
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${
                      gameState.questionVisibleOnBoard ? 'btn-gold' : 'btn-ghost'
                    }`}
                    onClick={() =>
                      onUpdateState((prev) => ({
                        ...prev,
                        questionVisibleOnBoard: !prev.questionVisibleOnBoard,
                      }))
                    }
                  >
                    {gameState.questionVisibleOnBoard ? (
                      <>
                        <Eye size={14} /> Prompt Visible
                      </>
                    ) : (
                      <>
                        <EyeOff size={14} /> Prompt Hidden
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div
                style={{
                  background: '#091224',
                  border: '1px solid rgba(251, 191, 36, 0.35)',
                  borderRadius: '0.75rem',
                  padding: '0.85rem 1rem',
                  fontSize: '1.08rem',
                  fontWeight: 600,
                }}
              >
                {currentRound?.prompt || 'No prompt set for this round.'}
              </div>

              {/* Team Control / Face-Off / Steal Selector */}
              <div>
                <div
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.07em',
                    color: '#94a3b8',
                    marginBottom: '0.4rem',
                  }}
                >
                  Board Control Indicator (Highlights on Big Board)
                </div>
                <div className="control-status-pills">
                  <button
                    type="button"
                    className={`status-pill-btn ${
                      gameState.teamControl === 'faceoff' ? 'active' : ''
                    }`}
                    onClick={() => setTeamControl('faceoff')}
                  >
                    Face-Off
                  </button>
                  <button
                    type="button"
                    className={`status-pill-btn ${
                      gameState.teamControl === 'team1' ? 'active' : ''
                    }`}
                    onClick={() => setTeamControl('team1')}
                  >
                    ★ {gameState.team1Name} Control
                  </button>
                  <button
                    type="button"
                    className={`status-pill-btn ${
                      gameState.teamControl === 'team2' ? 'active' : ''
                    }`}
                    onClick={() => setTeamControl('team2')}
                  >
                    ★ {gameState.team2Name} Control
                  </button>
                  <button
                    type="button"
                    className={`status-pill-btn ${
                      gameState.teamControl === 'steal_team1'
                        ? 'active-steal'
                        : ''
                    }`}
                    onClick={() => setTeamControl('steal_team1')}
                  >
                    ⚡ {gameState.team1Name} Steal
                  </button>
                  <button
                    type="button"
                    className={`status-pill-btn ${
                      gameState.teamControl === 'steal_team2'
                        ? 'active-steal'
                        : ''
                    }`}
                    onClick={() => setTeamControl('steal_team2')}
                  >
                    ⚡ {gameState.team2Name} Steal
                  </button>
                </div>
              </div>
            </section>

            {/* Secret Answer Key */}
            <section className="control-panel">
              <div className="panel-heading">
                <h2>Secret Answer Key (Shortcuts: Keys 1–8)</h2>
                <div style={{ display: 'flex', gap: '0.45rem' }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={revealAllSlots}
                  >
                    Reveal All
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={hideAllSlots}
                  >
                    <RotateCcw size={13} /> Reset Round
                  </button>
                </div>
              </div>

              <div className="host-answers-grid">
                {Array.from({ length: 8 }).map((_, idx) => {
                  const ans = currentRound?.answers[idx];
                  const revealed = Boolean(ans && gameState.revealedSlots[idx]);
                  return (
                    <button
                      key={idx}
                      id={`hostSlotBtn-${idx + 1}`}
                      type="button"
                      disabled={!ans}
                      className={`host-answer-btn ${
                        revealed ? 'is-revealed' : ''
                      }`}
                      onClick={() => toggleSlot(idx)}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.6rem',
                          minWidth: 0,
                        }}
                      >
                        <span className="host-answer-num">{idx + 1}</span>
                        <span
                          style={{
                            fontWeight: 600,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {ans ? ans.text : '— Empty Slot —'}
                        </span>
                      </div>
                      <span className="host-answer-pts">
                        {ans ? ans.points : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Column: Strikes, Pot/Multiplier, Scores, Soundboard */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            {/* Strikes & Round Pot */}
            <section className="control-panel">
              <div className="panel-heading">
                <h2>Strikes &amp; Round Pot</h2>
                <span className="badge badge-gold">
                  Pot: {roundPot} pts ({gameState.multiplier}×)
                </span>
              </div>

              {/* Strikes */}
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  id="addStrikeBtn"
                  type="button"
                  className="btn btn-danger"
                  style={{ flex: 1 }}
                  onClick={() => onTriggerStrike(true)}
                >
                  <XCircle size={16} /> Strike X ({gameState.strikes}/3) [Key X]
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  title="Flash a single X overlay without changing strike count (great for Face-Offs & Steals)"
                  onClick={() => onTriggerStrike(false)}
                >
                  Flash 1× X
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() =>
                    onUpdateState((prev) => ({ ...prev, strikes: 0 }))
                  }
                >
                  Clear X
                </button>
              </div>

              {/* Multiplier */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span
                  style={{
                    fontSize: '0.82rem',
                    color: '#94a3b8',
                    fontWeight: 600,
                  }}
                >
                  Multiplier:
                </span>
                {([1, 2, 3] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`btn btn-sm ${
                      gameState.multiplier === m ? 'btn-gold' : 'btn-ghost'
                    }`}
                    onClick={() =>
                      onUpdateState((prev) => ({ ...prev, multiplier: m }))
                    }
                  >
                    {m}× Points
                  </button>
                ))}
              </div>

              {/* Award Pot */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.55rem',
                }}
              >
                <button
                  type="button"
                  className="btn btn-success"
                  disabled={roundPot <= 0}
                  onClick={() => awardPot(1)}
                >
                  <Trophy size={15} /> Award {roundPot} to {gameState.team1Name}
                </button>
                <button
                  type="button"
                  className="btn btn-success"
                  disabled={roundPot <= 0}
                  onClick={() => awardPot(2)}
                >
                  <Trophy size={15} /> Award {roundPot} to {gameState.team2Name}
                </button>
              </div>
            </section>

            {/* Team Names & Scores */}
            <section className="control-panel">
              <div className="panel-heading">
                <h2>Teams &amp; Scores</h2>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    onUpdateState((prev) => ({
                      ...prev,
                      team1Score: 0,
                      team2Score: 0,
                    }))
                  }
                >
                  Zero Scores
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.75rem',
                }}
              >
                {/* Team 1 */}
                <div
                  style={{
                    background: '#091224',
                    padding: '0.75rem',
                    borderRadius: '0.75rem',
                    border: '1px solid rgba(148,163,184,0.2)',
                  }}
                >
                  <input
                    aria-label="Team 1 Name"
                    className="input"
                    value={gameState.team1Name}
                    onChange={(e) =>
                      onUpdateState((prev) => ({
                        ...prev,
                        team1Name: e.target.value,
                      }))
                    }
                  />
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      marginTop: '0.55rem',
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        onUpdateState((prev) => ({
                          ...prev,
                          team1Score: Math.max(0, prev.team1Score - 10),
                        }))
                      }
                    >
                      -10
                    </button>
                    <input
                      aria-label="Team 1 Score"
                      type="number"
                      className="input"
                      style={{ textAlign: 'center', fontWeight: 700 }}
                      value={gameState.team1Score}
                      onChange={(e) =>
                        onUpdateState((prev) => ({
                          ...prev,
                          team1Score: Number(e.target.value) || 0,
                        }))
                      }
                    />
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        onUpdateState((prev) => ({
                          ...prev,
                          team1Score: prev.team1Score + 10,
                        }))
                      }
                    >
                      +10
                    </button>
                  </div>
                </div>

                {/* Team 2 */}
                <div
                  style={{
                    background: '#091224',
                    padding: '0.75rem',
                    borderRadius: '0.75rem',
                    border: '1px solid rgba(148,163,184,0.2)',
                  }}
                >
                  <input
                    aria-label="Team 2 Name"
                    className="input"
                    value={gameState.team2Name}
                    onChange={(e) =>
                      onUpdateState((prev) => ({
                        ...prev,
                        team2Name: e.target.value,
                      }))
                    }
                  />
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      marginTop: '0.55rem',
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        onUpdateState((prev) => ({
                          ...prev,
                          team2Score: Math.max(0, prev.team2Score - 10),
                        }))
                      }
                    >
                      -10
                    </button>
                    <input
                      aria-label="Team 2 Score"
                      type="number"
                      className="input"
                      style={{ textAlign: 'center', fontWeight: 700 }}
                      value={gameState.team2Score}
                      onChange={(e) =>
                        onUpdateState((prev) => ({
                          ...prev,
                          team2Score: Number(e.target.value) || 0,
                        }))
                      }
                    />
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        onUpdateState((prev) => ({
                          ...prev,
                          team2Score: prev.team2Score + 10,
                        }))
                      }
                    >
                      +10
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Soundboard */}
            <section className="control-panel">
              <div className="panel-heading">
                <h2>
                  <Volume2 size={16} /> Studio Soundboard
                </h2>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onTriggerConfetti('round')}
                >
                  <Sparkles size={13} /> Confetti
                </button>
              </div>
              <div className="soundboard-grid">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onPlaySfx('ding')}
                >
                  🔔 Ding (Correct)
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onPlaySfx('buzzer')}
                >
                  ❌ Strike Buzzer
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onPlaySfx('faceoff')}
                >
                  🎺 Face-Off Hit
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onPlaySfx('win')}
                >
                  🏆 Win Fanfare
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onPlaySfx('repeat')}
                >
                  🔁 Repeat Buzz
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onPlaySfx('zero')}
                >
                  0️⃣ Zero Thud
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onPlaySfx('timesUp')}
                >
                  ⏰ Time&apos;s Up Horn
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    themePlaying ? 'btn-gold' : 'btn-ghost'
                  }`}
                  onClick={onToggleTheme}
                >
                  <Music size={14} />{' '}
                  {themePlaying ? 'Stop Theme' : 'Play Theme'}
                </button>
              </div>
            </section>
          </div>
        </main>
      ) : (
        /* FAST MONEY HOST WORKSPACE */
        <main
          className="control-main"
          style={{ gridTemplateColumns: '1fr' }}
          id="cbFastMoneyPanel"
        >
          {/* Fast Money Timer & Controls */}
          <section className="control-panel">
            <div className="panel-heading">
              <h2>Fast Money Operator Console</h2>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  flexWrap: 'wrap',
                }}
              >
                <span className="badge badge-gold">
                  Total: {fastMoneyTotal} / 200
                </span>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    fm.maskP1ForP2 ? 'btn-gold' : 'btn-ghost'
                  }`}
                  onClick={() =>
                    onUpdateState((prev) => ({
                      ...prev,
                      fastMoney: {
                        ...prev.fastMoney,
                        maskP1ForP2: !prev.fastMoney.maskP1ForP2,
                      },
                    }))
                  }
                >
                  {fm.maskP1ForP2 ? (
                    <>
                      <EyeOff size={14} /> P1 Masked (Unmask)
                    </>
                  ) : (
                    <>
                      <Eye size={14} /> Mask P1 for P2
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => onPlaySfx('repeat')}
                >
                  🔁 Duplicate Answer Buzz
                </button>
                <button
                  type="button"
                  className="btn btn-success btn-sm"
                  onClick={() => {
                    onPlaySfx('win');
                    onTriggerConfetti('fastmoney');
                  }}
                >
                  <Sparkles size={14} /> Celebrate 200+ Win
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={resetFastMoney}
                >
                  <RotateCcw size={14} /> Reset Board
                </button>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '0.85rem',
                background: '#091224',
                padding: '0.85rem 1rem',
                borderRadius: '0.75rem',
              }}
            >
              <div
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '2.1rem',
                    fontWeight: 700,
                    color: fm.timerSeconds <= 5 ? '#f87171' : '#fde047',
                    minWidth: '58px',
                    textAlign: 'center',
                  }}
                >
                  {fm.timerSeconds}s
                </span>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    fm.timerRunning ? 'btn-danger' : 'btn-success'
                  }`}
                  onClick={() =>
                    onUpdateState((prev) => ({
                      ...prev,
                      fastMoney: {
                        ...prev.fastMoney,
                        timerRunning: !prev.fastMoney.timerRunning,
                      },
                    }))
                  }
                >
                  {fm.timerRunning ? (
                    <>
                      <Pause size={14} /> Pause
                    </>
                  ) : (
                    <>
                      <Play size={14} /> Start Timer
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    onUpdateState((prev) => ({
                      ...prev,
                      fastMoney: {
                        ...prev.fastMoney,
                        timerSeconds: 20,
                        timerRunning: false,
                      },
                    }))
                  }
                >
                  Set 20s (P1)
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    onUpdateState((prev) => ({
                      ...prev,
                      fastMoney: {
                        ...prev.fastMoney,
                        timerSeconds: 25,
                        timerRunning: false,
                      },
                    }))
                  }
                >
                  Set 25s (P2)
                </button>
              </div>

              <div
                style={{
                  display: 'flex',
                  gap: '0.6rem',
                  flex: 1,
                  minWidth: '240px',
                }}
              >
                <input
                  aria-label="Player 1 Name"
                  className="input"
                  value={fm.p1Name}
                  onChange={(e) =>
                    onUpdateState((prev) => ({
                      ...prev,
                      fastMoney: { ...prev.fastMoney, p1Name: e.target.value },
                    }))
                  }
                  placeholder="Player 1 Name"
                />
                <input
                  aria-label="Player 2 Name"
                  className="input"
                  value={fm.p2Name}
                  onChange={(e) =>
                    onUpdateState((prev) => ({
                      ...prev,
                      fastMoney: { ...prev.fastMoney, p2Name: e.target.value },
                    }))
                  }
                  placeholder="Player 2 Name"
                />
              </div>
            </div>
          </section>

          {/* 5 Fast Money Questions & Live P1/P2 Typing */}
          <section className="control-panel">
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.85rem',
              }}
            >
              {fm.questions.map((q, idx) => {
                const p1 = fm.p1Entries[idx];
                const p2 = fm.p2Entries[idx];
                return (
                  <div
                    key={idx}
                    style={{
                      background: '#091224',
                      border: '1px solid rgba(148,163,184,0.2)',
                      borderRadius: '0.8rem',
                      padding: '0.85rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.6rem',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '0.5rem',
                      }}
                    >
                      <strong style={{ color: '#fef08a' }}>
                        Q{idx + 1}: {q.question}
                      </strong>
                      <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                        Cheat Sheet: {q.sampleAnswers}
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns:
                          'repeat(auto-fit, minmax(280px, 1fr))',
                        gap: '0.75rem',
                      }}
                    >
                      {/* Player 1 Row */}
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 68px auto auto',
                          gap: '0.4rem',
                          alignItems: 'center',
                        }}
                      >
                        <input
                          className="input"
                          placeholder={`${fm.p1Name} answer...`}
                          value={p1.answer}
                          onChange={(e) =>
                            updateFmEntry('p1', idx, { answer: e.target.value })
                          }
                        />
                        <input
                          type="number"
                          className="input"
                          style={{ textAlign: 'center' }}
                          value={p1.points}
                          onChange={(e) =>
                            updateFmEntry('p1', idx, {
                              points: Number(e.target.value) || 0,
                            })
                          }
                        />
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            p1.answerRevealed ? 'btn-success' : 'btn-ghost'
                          }`}
                          onClick={() =>
                            updateFmEntry('p1', idx, {
                              answerRevealed: !p1.answerRevealed,
                            })
                          }
                        >
                          Ans
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            p1.pointsRevealed ? 'btn-gold' : 'btn-ghost'
                          }`}
                          onClick={() => {
                            const willReveal = !p1.pointsRevealed;
                            updateFmEntry(
                              'p1',
                              idx,
                              { pointsRevealed: willReveal },
                              willReveal
                                ? p1.points > 0
                                  ? 'ding'
                                  : 'zero'
                                : undefined
                            );
                          }}
                        >
                          Pts
                        </button>
                      </div>

                      {/* Player 2 Row */}
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 68px auto auto',
                          gap: '0.4rem',
                          alignItems: 'center',
                        }}
                      >
                        <input
                          className="input"
                          placeholder={`${fm.p2Name} answer...`}
                          value={p2.answer}
                          onChange={(e) =>
                            updateFmEntry('p2', idx, { answer: e.target.value })
                          }
                        />
                        <input
                          type="number"
                          className="input"
                          style={{ textAlign: 'center' }}
                          value={p2.points}
                          onChange={(e) =>
                            updateFmEntry('p2', idx, {
                              points: Number(e.target.value) || 0,
                            })
                          }
                        />
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            p2.answerRevealed ? 'btn-success' : 'btn-ghost'
                          }`}
                          onClick={() =>
                            updateFmEntry('p2', idx, {
                              answerRevealed: !p2.answerRevealed,
                            })
                          }
                        >
                          Ans
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            p2.pointsRevealed ? 'btn-gold' : 'btn-ghost'
                          }`}
                          onClick={() => {
                            const willReveal = !p2.pointsRevealed;
                            updateFmEntry(
                              'p2',
                              idx,
                              { pointsRevealed: willReveal },
                              willReveal
                                ? p2.points > 0
                                  ? 'ding'
                                  : 'zero'
                                : undefined
                            );
                          }}
                        >
                          Pts
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </main>
      )}
    </div>
  );
};

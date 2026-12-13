import React, { useEffect, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  ArrowLeft,
  EyeOff,
} from 'lucide-react';
import type { GameState } from '../types/game';
import {
  calculateFastMoneyTotal,
  calculateRoundPot,
} from '../data/defaultDeck';

interface BigBoardViewProps {
  gameState: GameState;
  strikeOverlayCount: number | null;
  audioUnlocked: boolean;
  onUnlockAudio: () => void;
  onSwitchToLauncher: () => void;
}

export const BigBoardView: React.FC<BigBoardViewProps> = ({
  gameState,
  strikeOverlayCount,
  audioUnlocked,
  onUnlockAudio,
  onSwitchToLauncher,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const currentRound = gameState.rounds[gameState.currentRoundIndex];
  const roundPot = calculateRoundPot(gameState);
  const fastMoneyTotal = calculateFastMoneyTotal(gameState);
  const fm = gameState.fastMoney;

  const team1Active = gameState.teamControl === 'team1';
  const team2Active = gameState.teamControl === 'team2';
  const team1Steal = gameState.teamControl === 'steal_team1';
  const team2Steal = gameState.teamControl === 'steal_team2';

  return (
    <div className="big-board-shell" id="bigBoardView">
      {/* Subtle Top Utility Bar */}
      <header className="bb-topbar">
        <div className="bb-brand">
          <h1>Classroom Family Feud</h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            id="bbAudioUnlockBtn"
            type="button"
            className={`btn btn-sm ${audioUnlocked ? 'btn-success' : 'btn-gold'}`}
            onClick={onUnlockAudio}
            title="Click once to unlock game show sound effects on the projector"
          >
            {audioUnlocked ? <Volume2 size={15} /> : <VolumeX size={15} />}
            {audioUnlocked ? 'Audio On (Test Bell)' : 'Click to Enable Audio'}
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={toggleFullscreen}
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onSwitchToLauncher}
            title="Exit Big Board"
          >
            <ArrowLeft size={15} /> Exit
          </button>
        </div>
      </header>

      {/* MAIN GAME STAGE */}
      {gameState.gameMode === 'main' ? (
        <main className="bb-stage" id="bbMainGameStage">
          {/* Scoreboard + Round Pot */}
          <section className="bb-scoreboard-row" aria-label="Scoreboard">
            <div
              className={`bb-team-box ${team1Active ? 'active-control' : ''} ${
                team1Steal ? 'steal-alert' : ''
              }`}
            >
              <div>
                <div className="bb-team-name">{gameState.team1Name}</div>
                <div className="bb-team-status">
                  {team1Active
                    ? '★ In Control'
                    : team1Steal
                    ? '⚡ Steal Attempt!'
                    : gameState.teamControl === 'faceoff'
                    ? 'Face-Off'
                    : '\u00A0'}
                </div>
              </div>
              <div className="bb-team-score">{gameState.team1Score}</div>
            </div>

            <div className="bb-pot-box">
              <div className="bb-pot-label">
                Round {gameState.currentRoundIndex + 1} Pot{' '}
                {gameState.multiplier > 1 ? `(${gameState.multiplier}×)` : ''}
              </div>
              <div className="bb-pot-value">{roundPot}</div>
            </div>

            <div
              className={`bb-team-box ${team2Active ? 'active-control' : ''} ${
                team2Steal ? 'steal-alert' : ''
              }`}
            >
              <div>
                <div className="bb-team-name">{gameState.team2Name}</div>
                <div className="bb-team-status">
                  {team2Active
                    ? '★ In Control'
                    : team2Steal
                    ? '⚡ Steal Attempt!'
                    : gameState.teamControl === 'faceoff'
                    ? 'Face-Off'
                    : '\u00A0'}
                </div>
              </div>
              <div className="bb-team-score">{gameState.team2Score}</div>
            </div>
          </section>

          {/* Optional Question Prompt */}
          {gameState.questionVisibleOnBoard && currentRound && (
            <div className="bb-prompt-banner">{currentRound.prompt}</div>
          )}

          {/* 8-Slot Marquee Flip Board */}
          <section className="marquee-frame" aria-label="Survey Answers Board">
            <div className="bb-board-grid">
              {Array.from({ length: 8 }).map((_, idx) => {
                const answer = currentRound?.answers[idx];
                const isRevealed = Boolean(answer && gameState.revealedSlots[idx]);
                return (
                  <div
                    key={idx}
                    className={`flip-card ${isRevealed ? 'is-flipped' : ''} ${
                      !answer ? 'empty-slot' : ''
                    }`}
                  >
                    <div className="flip-card-inner">
                      <div className="flip-card-front">
                        {answer ? (
                          <div className="flip-card-oval">{idx + 1}</div>
                        ) : (
                          <div
                            style={{
                              width: '52%',
                              height: '4px',
                              borderRadius: '999px',
                              background: 'rgba(147, 197, 253, 0.25)',
                            }}
                          />
                        )}
                      </div>

                      <div className="flip-card-back">
                        <div className="flip-card-answer-text">
                          {answer?.text ?? ''}
                        </div>
                        <div className="flip-card-points">
                          {answer?.points ?? 0}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Strike Indicators */}
          <div className="bb-strikes-bar" aria-label="Strikes">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className={`bb-strike-pill ${
                  gameState.strikes >= n ? 'is-active' : ''
                }`}
              >
                X
              </div>
            ))}
          </div>
        </main>
      ) : (
        /* FAST MONEY STAGE */
        <main className="bb-stage" id="bbFastMoneyStage">
          <div className="fm-board-header">
            <div>
              <span className="badge badge-gold" style={{ fontSize: '0.85rem' }}>
                FAST MONEY BONUS ROUND
              </span>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.5rem',
                  marginTop: '0.25rem',
                  color: '#cbd5e1',
                }}
              >
                GOAL: 200 POINTS TO WIN
              </div>
            </div>

            <div
              className={`fm-clock ${
                fm.timerSeconds <= 5 && fm.timerSeconds > 0 ? 'is-urgent' : ''
              }`}
            >
              {String(fm.timerSeconds).padStart(2, '0')}
            </div>

            <div style={{ textAlign: 'right' }}>
              <div
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  letterSpacing: '0.12em',
                  color: '#fde68a',
                }}
              >
                COMBINED TOTAL
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '3.2rem',
                  fontWeight: 700,
                  lineHeight: 1,
                  color: fastMoneyTotal >= 200 ? '#34d399' : '#ffffff',
                }}
              >
                {fastMoneyTotal} / 200
              </div>
            </div>
          </div>

          <section className="marquee-frame">
            <div className="fm-columns">
              {/* Player 1 Column */}
              <div className="fm-column">
                <div className="fm-player-heading">{fm.p1Name}</div>
                {fm.maskP1ForP2 ? (
                  <div className="fm-masked-overlay">
                    <EyeOff size={42} />
                    <div>Player 1 Answers Hidden</div>
                    <div
                      style={{
                        fontSize: '0.95rem',
                        fontFamily: 'var(--font-ui)',
                        color: '#cbd5e1',
                        textTransform: 'none',
                      }}
                    >
                      Player 2 is up!
                    </div>
                  </div>
                ) : (
                  fm.p1Entries.map((entry, idx) => (
                    <div key={idx} className="fm-slot-row">
                      <div className="fm-answer-cell">
                        {entry.answerRevealed ? entry.answer || '—' : ''}
                      </div>
                      <div className="fm-points-cell">
                        {entry.pointsRevealed ? entry.points : ''}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Player 2 Column */}
              <div className="fm-column">
                <div className="fm-player-heading">{fm.p2Name}</div>
                {fm.p2Entries.map((entry, idx) => (
                  <div key={idx} className="fm-slot-row">
                    <div className="fm-answer-cell">
                      {entry.answerRevealed ? entry.answer || '—' : ''}
                    </div>
                    <div className="fm-points-cell">
                      {entry.pointsRevealed ? entry.points : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </main>
      )}

      {/* Animated Full-Screen Big Red X Overlay */}
      {strikeOverlayCount !== null && strikeOverlayCount > 0 && (
        <div className="big-red-x-overlay" id="bigRedXOverlay" role="alert">
          {Array.from({ length: Math.min(3, strikeOverlayCount) }).map((_, i) => (
            <div key={i} className="big-red-x">
              X
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

import React from 'react';
import { Monitor, Sliders, Sparkles, HelpCircle } from 'lucide-react';

interface RoleLauncherProps {
  onSelectMode: (mode: 'control' | 'board') => void;
  onLaunchDualWindow: () => void;
  onOpenHelp: () => void;
}

export const RoleLauncher: React.FC<RoleLauncherProps> = ({
  onSelectMode,
  onLaunchDualWindow,
  onOpenHelp,
}) => {
  return (
    <main className="launcher-shell" id="roleLauncherModal">
      <div className="launcher-card">
        <header className="launcher-header">
          <h1 className="launcher-title">Classroom Family Feud</h1>
          <p className="launcher-subtitle">
            Dual-monitor, projector-ready classroom trivia game show. Keep the
            secret answer key and soundboard on your main screen while
            projecting the 3D flip Big Board on your second monitor.
          </p>
        </header>

        {/* 3 Launch Cards */}
        <div className="launcher-grid">
          <section className="mode-tile mode-tile-featured">
            <div>
              <span className="badge badge-gold">Best for Two Monitors</span>
              <h2>
                <Sparkles
                  size={19}
                  style={{ verticalAlign: '-3px', marginRight: '6px' }}
                />
                1-Click Dual Launch
              </h2>
              <p>
                Opens the Big Board in a second window to drag onto your
                projector or SmartBoard, and turns this window into your Host
                Control Board.
              </p>
            </div>
            <button
              id="launchDualBtn"
              type="button"
              className="btn btn-gold btn-lg"
              onClick={onLaunchDualWindow}
            >
              Launch Host + Big Board
            </button>
          </section>

          <section className="mode-tile">
            <div>
              <span className="badge badge-blue">Monitor 1 (Teacher)</span>
              <h2>
                <Sliders
                  size={19}
                  style={{ verticalAlign: '-3px', marginRight: '6px' }}
                />
                Host Control Board
              </h2>
              <p>
                Private operator console with secret answer key, 1–8 flip
                shortcuts, score &amp; multiplier controls, Fast Money typing,
                question editor, and soundboard.
              </p>
            </div>
            <button
              id="launchControlBtn"
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => onSelectMode('control')}
            >
              Open Host Control
            </button>
          </section>

          <section className="mode-tile">
            <div>
              <span className="badge badge-green">Monitor 2 (Projector)</span>
              <h2>
                <Monitor
                  size={19}
                  style={{ verticalAlign: '-3px', marginRight: '6px' }}
                />
                Big Board Display
              </h2>
              <p>
                Clean audience-only TV game show board with marquee lights, 3D
                flipping answer cards, animated Red X strikes, Fast Money timer,
                and celebration confetti.
              </p>
            </div>
            <button
              id="launchBoardBtn"
              type="button"
              className="btn btn-success btn-lg"
              onClick={() => onSelectMode('board')}
            >
              Open Big Board
            </button>
          </section>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onOpenHelp}
          >
            <HelpCircle size={15} /> How to Set Up Two Monitors
          </button>
        </div>
      </div>
    </main>
  );
};

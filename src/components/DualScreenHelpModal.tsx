import React from 'react';
import { X, Monitor, Keyboard } from 'lucide-react';

interface DualScreenHelpModalProps {
  onClose: () => void;
}

export const DualScreenHelpModal: React.FC<DualScreenHelpModalProps> = ({
  onClose,
}) => {
  return (
    <div
      className="modal-backdrop"
      id="dualScreenHelpModal"
      role="dialog"
      aria-modal="true"
    >
      <div className="modal-window" style={{ maxWidth: '640px' }}>
        <div className="modal-header">
          <h2>Two-Monitor Classroom Setup Guide</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close Help"
          >
            <X size={16} />
          </button>
        </div>

        <div
          className="modal-body"
          style={{ lineHeight: 1.55, color: '#cbd5e1', fontSize: '0.92rem' }}
        >
          <section>
            <h3
              style={{
                color: '#fde047',
                margin: '0 0 0.35rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              <Monitor size={18} /> Extended Display Setup (1 Computer + 2
              Monitors)
            </h3>
            <ol style={{ margin: 0, paddingLeft: '1.25rem' }}>
              <li>
                Set your projector or second monitor to{' '}
                <strong>Extend Display</strong> (Windows:{' '}
                <code>Win + P → Extend</code>; Mac:{' '}
                <code>System Settings → Displays → Use as Extended Display</code>
                ).
              </li>
              <li>
                Click <strong>Launch Host + Big Board</strong>. Drag the Big
                Board window over to your projector/second monitor and click the{' '}
                <strong>Fullscreen</strong> icon.
              </li>
              <li>
                Click <strong>Click to Enable Audio</strong> once on the Big
                Board so classroom speakers play sound effects cleanly.
              </li>
              <li>
                Keep the <strong>Host Console</strong> on your primary monitor
                — every card flip, strike, score, and sound effect updates the
                Big Board automatically.
              </li>
            </ol>
          </section>

          <section>
            <h3
              style={{
                color: '#fde047',
                margin: '0 0 0.35rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              <Keyboard size={18} /> Host Keyboard Shortcuts
            </h3>
            <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
              <li>
                Keys <code>1</code> – <code>8</code>: Flip / unflip survey
                answer slots 1 through 8.
              </li>
              <li>
                Key <code>X</code>: Trigger the animated Big Red X strike
                overlay + buzzer.
              </li>
            </ul>
          </section>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-gold" onClick={onClose}>
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};

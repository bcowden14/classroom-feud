import React, { useEffect, useRef, useState } from 'react';
import { X, Upload, Play, Trash2, FolderUp, Volume2 } from 'lucide-react';
import type { AudioCueKey, CustomAudioClipMeta } from '../types/game';
import {
  AUDIO_CUE_DEFINITIONS,
  customAudioStore,
} from '../audio/customAudioStore';
import { soundEngine } from '../audio/soundEngine';

interface AudioPackModalProps {
  onClipsChanged: () => void;
  onClose: () => void;
}

export const AudioPackModal: React.FC<AudioPackModalProps> = ({
  onClipsChanged,
  onClose,
}) => {
  const [meta, setMeta] = useState<
    Record<AudioCueKey, CustomAudioClipMeta | null>
  >(() => customAudioStore.getAllMeta());
  const [notice, setNotice] = useState<string | null>(null);
  const bulkInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    customAudioStore.init().then(() => {
      setMeta(customAudioStore.getAllMeta());
    });
  }, []);

  const handleSingleUpload = async (
    key: AudioCueKey,
    file: File | undefined
  ) => {
    if (!file) return;
    await customAudioStore.saveClip(key, file);
    setMeta(customAudioStore.getAllMeta());
    setNotice(`Uploaded "${file.name}" for ${key}. Synced to Big Board.`);
    onClipsChanged();
  };

  const handleBulkUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const { matched, unmatched } = await customAudioStore.bulkImportAudioFiles(
      e.target.files
    );
    setMeta(customAudioStore.getAllMeta());
    setNotice(
      `Auto-matched ${matched.length} clip(s)${
        unmatched.length ? ` • Unmatched: ${unmatched.join(', ')}` : ''
      }.`
    );
    onClipsChanged();
    e.target.value = '';
  };

  const handleRemove = async (key: AudioCueKey) => {
    await customAudioStore.removeClip(key);
    setMeta(customAudioStore.getAllMeta());
    onClipsChanged();
  };

  const handleClearAll = async () => {
    await customAudioStore.clearAll();
    setMeta(customAudioStore.getAllMeta());
    setNotice('Cleared all custom clips. Using built-in Web Audio synthesizer.');
    onClipsChanged();
  };

  return (
    <div className="modal-backdrop" id="audioPackModal" role="dialog" aria-modal="true">
      <div className="modal-window">
        <div className="modal-header">
          <h2>
            <Volume2 size={20} style={{ verticalAlign: '-3px', marginRight: '8px' }} />
            Custom Game Show Audio Clips
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close Audio Pack Manager"
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <p style={{ margin: 0, color: '#cbd5e1', fontSize: '0.9rem', lineHeight: 1.5 }}>
            Upload your own <code>.mp3</code> or <code>.wav</code> game-show
            clips. Clips are stored locally in IndexedDB and synced to your Big
            Board window. Any empty slot automatically uses the built-in Web
            Audio API synthesizer.
          </p>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => bulkInputRef.current?.click()}
            >
              <FolderUp size={16} /> Bulk Auto-Match Upload
            </button>
            <input
              ref={bulkInputRef}
              type="file"
              accept="audio/*"
              multiple
              style={{ display: 'none' }}
              onChange={handleBulkUpload}
            />
            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleClearAll}
            >
              <Trash2 size={15} /> Reset All to Synthesizer
            </button>
          </div>

          {notice && (
            <div
              style={{
                background: 'rgba(59, 130, 246, 0.16)',
                border: '1px solid rgba(59, 130, 246, 0.4)',
                color: '#bfdbfe',
                padding: '0.65rem 0.9rem',
                borderRadius: '0.6rem',
                fontSize: '0.86rem',
              }}
            >
              {notice}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {AUDIO_CUE_DEFINITIONS.map((def) => {
              const clip = meta[def.key];
              return (
                <div
                  key={def.key}
                  style={{
                    background: '#111a2e',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '0.75rem',
                    padding: '0.8rem 1rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <strong>{def.label}</strong>
                      {clip ? (
                        <span className="badge badge-green">{clip.fileName}</span>
                      ) : (
                        <span className="badge badge-blue">Built-in Synth</span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '0.15rem' }}>
                      {def.description}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => soundEngine.play(def.key)}
                    >
                      <Play size={13} /> Test
                    </button>
                    <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
                      <Upload size={13} /> Upload
                      <input
                        type="file"
                        accept="audio/*"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          handleSingleUpload(def.key, e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {clip && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleRemove(def.key)}
                        title="Revert to synthesizer"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-gold" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

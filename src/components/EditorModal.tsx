import React, { useRef, useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Download,
  Upload,
  RotateCcw,
  Save,
  FolderOpen,
  ArrowDownWideNarrow,
} from 'lucide-react';
import type {
  FastMoneyQuestion,
  GameRound,
  GameState,
  SavedDeck,
} from '../types/game';
import {
  DEFAULT_FAST_MONEY_QUESTIONS,
  DEFAULT_ROUNDS,
} from '../data/defaultDeck';
import {
  deleteDeckLocally,
  listSavedDecks,
  saveDeckLocally,
} from '../services/syncEngine';

interface EditorModalProps {
  gameState: GameState;
  onSaveToGame: (
    rounds: GameRound[],
    fastMoneyQuestions: FastMoneyQuestion[]
  ) => void;
  onClose: () => void;
}

export const EditorModal: React.FC<EditorModalProps> = ({
  gameState,
  onSaveToGame,
  onClose,
}) => {
  const [tab, setTab] = useState<'rounds' | 'fastmoney' | 'decks'>('rounds');
  const [rounds, setRounds] = useState<GameRound[]>(() =>
    structuredClone(gameState.rounds)
  );
  const [fmQuestions, setFmQuestions] = useState<FastMoneyQuestion[]>(() =>
    structuredClone(gameState.fastMoney.questions)
  );
  const [deckTitle, setDeckTitle] = useState('My Classroom Deck');
  const [savedDecks, setSavedDecks] = useState<SavedDeck[]>(() =>
    listSavedDecks()
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const addRound = () => {
    setRounds((prev) => [
      ...prev,
      {
        id: `round-${Date.now()}`,
        prompt: 'New Survey Question...',
        answers: [
          { text: 'Top Answer', points: 40 },
          { text: 'Second Answer', points: 30 },
          { text: 'Third Answer', points: 20 },
          { text: 'Fourth Answer', points: 10 },
        ],
      },
    ]);
  };

  const removeRound = (idx: number) => {
    if (rounds.length <= 1) return;
    setRounds((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateRoundPrompt = (idx: number, prompt: string) => {
    setRounds((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, prompt } : r))
    );
  };

  const updateAnswer = (
    roundIdx: number,
    ansIdx: number,
    field: 'text' | 'points',
    val: string | number
  ) => {
    setRounds((prev) =>
      prev.map((r, i) => {
        if (i !== roundIdx) return r;
        const nextAns = r.answers.map((a, j) =>
          j === ansIdx ? { ...a, [field]: val } : a
        );
        return { ...r, answers: nextAns };
      })
    );
  };

  const addAnswerSlot = (roundIdx: number) => {
    setRounds((prev) =>
      prev.map((r, i) => {
        if (i !== roundIdx || r.answers.length >= 8) return r;
        return {
          ...r,
          answers: [...r.answers, { text: '', points: 0 }],
        };
      })
    );
  };

  const removeAnswerSlot = (roundIdx: number, ansIdx: number) => {
    setRounds((prev) =>
      prev.map((r, i) => {
        if (i !== roundIdx || r.answers.length <= 1) return r;
        return {
          ...r,
          answers: r.answers.filter((_, j) => j !== ansIdx),
        };
      })
    );
  };

  const sortRoundAnswers = (roundIdx: number) => {
    setRounds((prev) =>
      prev.map((r, i) =>
        i === roundIdx
          ? {
              ...r,
              answers: [...r.answers].sort((a, b) => b.points - a.points),
            }
          : r
      )
    );
  };

  const handleExportJson = () => {
    const payload = {
      title: deckTitle,
      rounds,
      fastMoneyQuestions: fmQuestions,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${deckTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'classroom-feud-deck'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed.rounds) && parsed.rounds.length > 0) {
        setRounds(parsed.rounds);
      }
      if (
        Array.isArray(parsed.fastMoneyQuestions) &&
        parsed.fastMoneyQuestions.length === 5
      ) {
        setFmQuestions(parsed.fastMoneyQuestions);
      }
      if (parsed.title) setDeckTitle(String(parsed.title));
      setStatusMsg(
        'Deck imported successfully! Click "Apply to Live Game" to use it.'
      );
    } catch {
      setStatusMsg('Could not parse JSON file. Please check the file format.');
    }
    e.target.value = '';
  };

  const handleSaveDeckToLibrary = () => {
    const title = deckTitle.trim() || 'Untitled Deck';
    saveDeckLocally({
      id: `deck-${Date.now()}`,
      title,
      rounds,
      fastMoneyQuestions: fmQuestions,
      updatedAt: Date.now(),
    });
    setSavedDecks(listSavedDecks());
    setStatusMsg(`Saved "${title}" to your Saved Decks library.`);
  };

  const handleLoadDeck = (deck: SavedDeck) => {
    setRounds(structuredClone(deck.rounds));
    if (deck.fastMoneyQuestions?.length === 5) {
      setFmQuestions(structuredClone(deck.fastMoneyQuestions));
    }
    setDeckTitle(deck.title);
    setStatusMsg(
      `Loaded "${deck.title}". Click "Apply to Live Game" when ready.`
    );
    setTab('rounds');
  };

  const handleDeleteDeck = (deckId: string) => {
    deleteDeckLocally(deckId);
    setSavedDecks(listSavedDecks());
  };

  const handleResetSample = () => {
    setRounds(structuredClone(DEFAULT_ROUNDS));
    setFmQuestions(structuredClone(DEFAULT_FAST_MONEY_QUESTIONS));
    setDeckTitle('Sample Classroom Deck');
    setStatusMsg('Reset to default classroom sample deck.');
  };

  return (
    <div
      className="modal-backdrop"
      id="editorModal"
      role="dialog"
      aria-modal="true"
    >
      <div className="modal-window">
        <div className="modal-header">
          <h2>Question &amp; Deck Editor</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close Editor"
          >
            <X size={16} />
          </button>
        </div>

        {/* Sub-nav Tabs & JSON tools */}
        <div
          style={{
            padding: '0.75rem 1.35rem',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.6rem',
            background: '#0b1326',
          }}
        >
          <div style={{ display: 'flex', gap: '0.45rem' }}>
            <button
              type="button"
              className={`btn btn-sm ${
                tab === 'rounds' ? 'btn-gold' : 'btn-ghost'
              }`}
              onClick={() => setTab('rounds')}
            >
              Main Rounds ({rounds.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${
                tab === 'fastmoney' ? 'btn-gold' : 'btn-ghost'
              }`}
              onClick={() => setTab('fastmoney')}
            >
              Fast Money (5)
            </button>
            <button
              type="button"
              className={`btn btn-sm ${
                tab === 'decks' ? 'btn-gold' : 'btn-ghost'
              }`}
              onClick={() => setTab('decks')}
            >
              <FolderOpen size={14} /> Saved Decks ({savedDecks.length})
            </button>
          </div>

          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleExportJson}
            >
              <Download size={14} /> Export JSON
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={14} /> Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              style={{ display: 'none' }}
              onChange={handleImportJson}
            />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleResetSample}
            >
              <RotateCcw size={14} /> Sample Deck
            </button>
          </div>
        </div>

        <div className="modal-body">
          {statusMsg && (
            <div
              style={{
                background: 'rgba(16, 185, 129, 0.14)',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                color: '#a7f3d0',
                padding: '0.65rem 0.9rem',
                borderRadius: '0.6rem',
                fontSize: '0.88rem',
              }}
            >
              {statusMsg}
            </div>
          )}

          {tab === 'rounds' && (
            <>
              {rounds.map((round, rIdx) => (
                <div
                  key={round.id}
                  style={{
                    background: '#111a2e',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '0.85rem',
                    padding: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.7rem',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                    }}
                  >
                    <strong style={{ color: '#fde047' }}>
                      Round {rIdx + 1}
                    </strong>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => sortRoundAnswers(rIdx)}
                        title="Sort answers high-to-low by points"
                      >
                        <ArrowDownWideNarrow size={14} /> Sort High→Low
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={rounds.length <= 1}
                        onClick={() => removeRound(rIdx)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <input
                    className="input"
                    value={round.prompt}
                    onChange={(e) => updateRoundPrompt(rIdx, e.target.value)}
                    placeholder="Survey prompt question..."
                  />

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.45rem',
                    }}
                  >
                    {round.answers.map((ans, aIdx) => (
                      <div
                        key={aIdx}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '32px 1fr 84px auto',
                          gap: '0.45rem',
                          alignItems: 'center',
                        }}
                      >
                        <span
                          style={{
                            color: '#94a3b8',
                            fontWeight: 700,
                            textAlign: 'center',
                          }}
                        >
                          #{aIdx + 1}
                        </span>
                        <input
                          className="input"
                          value={ans.text}
                          onChange={(e) =>
                            updateAnswer(rIdx, aIdx, 'text', e.target.value)
                          }
                          placeholder="Answer text..."
                        />
                        <input
                          type="number"
                          className="input"
                          style={{ textAlign: 'center' }}
                          value={ans.points}
                          onChange={(e) =>
                            updateAnswer(
                              rIdx,
                              aIdx,
                              'points',
                              Number(e.target.value) || 0
                            )
                          }
                        />
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          disabled={round.answers.length <= 1}
                          onClick={() => removeAnswerSlot(rIdx, aIdx)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>

                  {round.answers.length < 8 && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ alignSelf: 'flex-start' }}
                      onClick={() => addAnswerSlot(rIdx)}
                    >
                      <Plus size={14} /> Add Answer Slot ({round.answers.length}
                      /8)
                    </button>
                  )}
                </div>
              ))}

              <button
                type="button"
                className="btn btn-primary"
                onClick={addRound}
              >
                <Plus size={16} /> Add New Round
              </button>
            </>
          )}

          {tab === 'fastmoney' && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.85rem',
              }}
            >
              {fmQuestions.map((q, idx) => (
                <div
                  key={idx}
                  style={{
                    background: '#111a2e',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '0.8rem',
                    padding: '0.9rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                  }}
                >
                  <strong style={{ color: '#fde047' }}>
                    Fast Money Question {idx + 1}
                  </strong>
                  <input
                    className="input"
                    value={q.question}
                    onChange={(e) =>
                      setFmQuestions((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, question: e.target.value }
                            : item
                        )
                      )
                    }
                    placeholder="Fast Money question..."
                  />
                  <input
                    className="input"
                    value={q.sampleAnswers}
                    onChange={(e) =>
                      setFmQuestions((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, sampleAnswers: e.target.value }
                            : item
                        )
                      )
                    }
                    placeholder="Host cheat-sheet sample answers & points..."
                  />
                </div>
              ))}
            </div>
          )}

          {tab === 'decks' && (
            <div
              style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              <div
                style={{
                  background: '#111a2e',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '0.85rem',
                  padding: '1rem',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.65rem',
                  alignItems: 'center',
                }}
              >
                <input
                  className="input"
                  style={{ flex: 1, minWidth: '220px' }}
                  value={deckTitle}
                  onChange={(e) => setDeckTitle(e.target.value)}
                  placeholder="Name this question deck..."
                />
                <button
                  type="button"
                  className="btn btn-gold"
                  onClick={handleSaveDeckToLibrary}
                >
                  <Save size={15} /> Save Deck
                </button>
              </div>

              {savedDecks.length === 0 ? (
                <div
                  style={{
                    color: '#94a3b8',
                    textAlign: 'center',
                    padding: '2rem',
                  }}
                >
                  No saved decks yet. Give your deck a name above and click Save
                  Deck!
                </div>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.6rem',
                  }}
                >
                  {savedDecks.map((deck) => (
                    <div
                      key={deck.id}
                      style={{
                        background: '#111a2e',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '0.75rem',
                        padding: '0.85rem 1rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.75rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <strong>{deck.title}</strong>
                        <div
                          style={{
                            fontSize: '0.8rem',
                            color: '#94a3b8',
                            marginTop: '0.2rem',
                          }}
                        >
                          {deck.rounds.length} rounds • Saved{' '}
                          {new Date(deck.updatedAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.45rem' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleLoadDeck(deck)}
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteDeck(deck.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            id="saveEditorChangesBtn"
            type="button"
            className="btn btn-gold"
            onClick={() => {
              onSaveToGame(rounds, fmQuestions);
              onClose();
            }}
          >
            <Save size={15} /> Apply to Live Game
          </button>
        </div>
      </div>
    </div>
  );
};

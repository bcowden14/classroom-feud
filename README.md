# Classroom Family Feud

A dual-monitor, projector-ready classroom trivia game show web application built with **Vite + React + TypeScript**. Designed to run cleanly on **one computer with two monitors** — zero accounts, zero room codes, and zero cloud setup required.

## Features
- **Two-Monitor Architecture**:
  - **Host Control Board** (`?mode=control`): Secret answer key, `1`–`8` keyboard shortcuts, Team Face-Off / Control / Steal indicator, multiplier & pot controls, Fast Money live operator console, studio soundboard, and an optional **Split Preview** toggle.
  - **Big Board Display** (`?mode=board`): Projector-ready TV studio marquee, 3D vertical flip cards, animated full-screen Red `X` strikes, Fast Money 2-column countdown stage, and celebration confetti.
- **Automatic Window Sync**:
  - Host Control and Big Board windows stay in instant sync automatically on your computer via `BroadcastChannel`, `localStorage`, and `window.postMessage`.
- **Hybrid Audio Engine**:
  - Upload custom `.mp3`/`.wav` clips stored locally in IndexedDB with bulk filename auto-matching.
  - Automatic Web Audio API synthesized game-show cues for all 8 slots (`ding`, `buzzer`, `repeat`, `zero`, `faceoff`, `timesUp`, `win`, `theme`) when custom clips aren't uploaded.
- **Question & Deck Editor**:
  - Edit Main Rounds and Fast Money questions, save/load multiple decks locally in your browser, and export/import JSON files.

## Quick Start

```bash
npm install
npm run dev
```

1. Open the app in Chrome/Edge/Firefox on your computer.
2. Set your second monitor / projector to **Extend Display**.
3. Click **Launch Host + Big Board**, drag the Big Board window onto your second monitor, and click **Fullscreen**.

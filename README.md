# Chess trainer

[![Chess trainer home screen](docs/screenshot.jpg)](https://chess-trainer-iota-two.vercel.app)

A web app for learning chess, with Stockfish running in the browser.

**Live demo: [chess-trainer-iota-two.vercel.app](https://chess-trainer-iota-two.vercel.app)** · no account, nothing to install

## Why I built it

I built it for my own chess training: one opening per colour instead of a menu of twenty, then tricks, tactics, endgames and real games, with an engine to tell me what I got wrong. Everything runs in the browser, so there is no account to make.

## What is in it

- One opening for each colour, with lines tested against Stockfish.
- Tricks, tactics and endgames.
- Legendary games with live analysis.
- Puzzles from the Lichess database.
- My games: enter a Chess.com username and it pulls recent games and finds your mistakes.
- A full written guide (`public/Chess guide.pdf`).

## How it fits together

```mermaid
flowchart LR
  subgraph build["npm run build (esbuild)"]
    SRC["src/*.js and src/data<br/>lessons, openings, games"]
    NM["node_modules<br/>Stockfish WASM, chessground CSS, Archivo font"]
    PUB["public/<br/>app.js, sf/, board.css, index.html"]
    SRC --> PUB
    NM --> PUB
  end
  subgraph browser["Browser"]
    MAIN["main.js<br/>router and views"]
    LIB["lib.js<br/>chess.js rules, chessground board"]
    SF["Web Worker<br/>Stockfish 19 lite WASM"]
    LS[("localStorage<br/>progress")]
    MAIN --> LIB
    LIB --> SF
    MAIN --> LS
  end
  PUB -->|served by Vercel or server.mjs| MAIN
  PZ["puzzles.json<br/>from the Lichess database"] --> LIB
  AN["analysis.json<br/>engine lines for legendary games"] --> MAIN
  CC["Chess.com public API"] -->|"review.js, mistakes.js: your recent games"| MAIN
  CHECK["npm run check<br/>tools/check-openings.mjs"] -.->|"plays every opening line against Stockfish"| SRC
```

## Choices and trade-offs

- **Engine in the browser.** Stockfish 19 (lite, single-threaded WebAssembly) runs on the user's device. It needs no backend, but it is weaker than a full desktop engine.
- **Local progress.** Progress is saved in the browser. "Save a copy" in My games moves it to another device. There are no accounts to manage.
- **Checked lessons.** Lessons live in `src/data`. `npm run check` tests the opening lines with Stockfish, so a typo in a line fails the check instead of reaching a learner.
- **Built site is committed.** `public` holds the built site and Vercel serves it directly, so run `npm run build` and commit before you push.

## Stack

Vanilla JavaScript, esbuild, chessground (board), chess.js (rules), Stockfish (WebAssembly), Node for the local server, Vercel for hosting.

## Quickstart

```bash
git clone https://github.com/claydash/chess-trainer.git
cd chess-trainer
npm install
npm run build    # bundles src/ into public/ and copies the Stockfish WASM
npm start        # serves public/ at http://localhost:4321
```

On a Mac you can double-click `Start Chess.command` instead. `npm run check` replays every opening line against Stockfish (slow, run it after editing `src/data`). Needs Node 18+.

## Licence and credits

GPL-3.0-or-later. Stockfish and chessground (GPL-3.0), chess.js (BSD-2-Clause), Archivo (OFL), puzzles from the Lichess database (CC0).

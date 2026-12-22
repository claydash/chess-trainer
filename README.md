# Chess trainer

![Screenshot](docs/screenshot.jpg)

A web app for learning chess, with Stockfish running in the browser. Live at https://chess-trainer-iota-two.vercel.app

## Why I built it

I built it for my own chess training: one opening per colour instead of a menu of twenty, then tricks, tactics, endgames and real games, with an engine to tell me what I got wrong. Everything runs in the browser, so there is no account to make.

## What is in it

- One opening for each colour, with lines tested against Stockfish.
- Tricks, tactics and endgames.
- Legendary games with live analysis.
- Puzzles from the Lichess database.
- My games: enter a Chess.com username and it pulls recent games and finds your mistakes.
- A full written guide (`public/Chess guide.pdf`).

## Choices and trade-offs

- **Engine in the browser.** Stockfish 19 (lite, single-threaded WebAssembly) runs on the user's device. It needs no backend, but it is weaker than a full desktop engine.
- **Local progress.** Progress is saved in the browser. "Save a copy" in My games moves it to another device. There are no accounts to manage.
- **Checked lessons.** Lessons live in `src/data`. `npm run check` tests the opening lines with Stockfish, so a typo in a line fails the check instead of reaching a learner.
- **Built site is committed.** `public` holds the built site and Vercel serves it directly, so run `npm run build` and commit before you push.

## Stack

Vanilla JavaScript, esbuild, chessground (board), chess.js (rules), Stockfish (WebAssembly), Node for the local server, Vercel for hosting.

## Run it

```
npm install
npm run build
npm start
```

Then open http://localhost:4321. On a Mac you can double-click `Start Chess.command`.

## Licence and credits

GPL-3.0-or-later. Stockfish and chessground (GPL-3.0), chess.js (BSD-2-Clause), Archivo (OFL), puzzles from the Lichess database (CC0).

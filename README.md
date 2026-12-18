# Chess trainer

A web app for learning chess with Stockfish in the browser: one opening for each colour, tricks, tactics, endgames, legendary games with live analysis, puzzles from your own Chess.com games, and a full guide.

## Run it

```
npm install
npm run build
npm start
```

Then open http://localhost:4321. On a Mac you can double-click `Start Chess.command`.

Lessons are in `src/data`. `npm run check` tests the opening lines with Stockfish. `public` holds the built site, so run `npm run build` and commit it before you push.

Progress is saved in the browser. Use "Save a copy" in My games to move it to another device.

## Credits

Stockfish and chessground (GPL-3.0), chess.js (BSD-2-Clause), Archivo (OFL), puzzles from the Lichess database (CC0).

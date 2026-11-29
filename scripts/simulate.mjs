// simulate.mjs — stress test for the game engine (run: npm run simulate).
// Plays many complete games where every seat is driven by the bot AI (seat 0
// plays random legal moves) and checks rule invariants after every move.
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// The app source uses extension-less imports (Metro style); copy to .mjs for Node.
const src = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'game');
const out = mkdtempSync(join(tmpdir(), 'game502-'));
for (const f of ['deck', 'engine', 'ai']) {
  const code = readFileSync(join(src, f + '.js'), 'utf8').replace(/from '\.\/(\w+)'/g, "from './$1.mjs'");
  writeFileSync(join(out, f + '.mjs'), code);
}
const E = await import(pathToFileURL(join(out, 'engine.mjs')));
const { chooseBotMove } = await import(pathToFileURL(join(out, 'ai.mjs')));

const GAMES = Number(process.argv[2] || 2000);
let rounds = 0, moves = 0, stalemates = 0, sevenWins = 0;
const assert = (cond, msg, s) => { if (!cond) { console.error('FAIL:', msg, JSON.stringify(s?.log?.slice(0, 5))); process.exit(1); } };

function countCards(s) {
  return s.drawPile.length + s.discardPile.length + s.players.reduce((n, p) => n + p.hand.length, 0);
}

for (let g = 0; g < GAMES; g++) {
  let s = E.createGame({ playerName: 'Tester', botCount: 1 + (g % 5) });
  let guard = 0;
  while (s.phase !== 'gameOver') {
    assert(guard++ < 200000, 'game did not finish', s);
    if (s.phase === 'roundOver') { s = E.nextRound(s); rounds++; continue; }
    assert(countCards(s) === 52, 'card count is ' + countCards(s), s);
    assert(!s.players[s.current].eliminated, 'eliminated player has the turn', s);

    let move;
    if (s.current === 0) {
      // random legal move for seat 0 (exercises unusual choices like drawing on purpose)
      const legal = E.playableCards(s, 0).map((c) => ({ type: 'play', cardId: c.id, suit: 'D' }));
      legal.push(s.pending ? { type: 'accept' } : { type: 'draw' });
      move = legal[Math.floor(Math.random() * legal.length)];
    } else move = chooseBotMove(s);

    // An illegal move must be rejected
    if (s.pending) {
      let threw = false;
      try { E.applyMove(s, s.current, { type: 'draw' }); } catch { threw = true; }
      assert(threw, 'draw allowed while a penalty is pending', s);
    }
    const before = s;
    s = E.applyMove(s, s.current, move);
    assert(before !== s, 'state was not copied', s);
    moves++;
    if (s.phase !== 'playing') {
      if (s.winMethod === 'stalemate') stalemates++;
      if (s.winMethod === 'sevenHearts') sevenWins++;
      const winner = s.players.find((p) => p.id === s.roundWinner);
      assert(!winner.eliminated || s.phase === 'gameOver', 'round winner eliminated', s);
      if (s.winMethod === 'emptyHand') assert(winner.hand.length === 0 && winner.lastRoundPoints === 0, 'empty-hand winner scored points', s);
      s.players.forEach((p) => assert(p.eliminated === (p.total >= 502 && p.id !== s.roundWinner) || p.eliminatedInRound < s.round || (p.eliminated && p.eliminatedInRound === s.round), 'elimination mismatch', s));
    }
  }
  const alive = s.players.filter((p) => !p.eliminated);
  assert(alive.length <= 1, 'game over with more than one survivor', s);
  assert(s.championId, 'no champion', s);
}
console.log(`OK — ${GAMES} games, ${rounds + GAMES} rounds, ${moves} moves, ${sevenWins} 7♥ finishes, ${stalemates} stalemates`);

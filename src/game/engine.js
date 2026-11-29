// engine.js — the complete rules of 502 as pure functions.
//
// Every exported "action" function takes the current game state and returns a
// brand-new state object (the old one is never modified). The React screen
// only stores the state and calls these functions; it never decides rules.
//
// Rules summary (from the reference game):
//  - Match the top card by suit or value, or draw one card (turn ends).
//  - Jack: wild, the player names a suit the next player must follow.
//  - 7♥: wild, ends the round immediately; its player wins the round.
//  - 2: next player draws 2 — or stacks another 2 (penalty grows by 2).
//  - A♠: next player draws 5 — or passes it on with any Ace (stays 5).
//  - 8: next player is skipped — or answers with their own 8.
//  - A pending penalty can ONLY be answered with the matching card type.
//  - Cards left in hand are penalty points. 502+ = eliminated.
//  - The round winner is never eliminated in the round they won.
//  - Last player under 502 wins the game.

import {
  createDeck,
  shuffle,
  isNeutralStartCard,
  isSevenOfHearts,
  isAceOfSpades,
  isJack,
  handPoints,
  cardLabel,
  SUIT_NAME,
} from './deck';

export const HAND_SIZE = 7;
export const ELIMINATION_SCORE = 502;
export const ACE_PENALTY = 5;
export const TWO_PENALTY_STEP = 2;

const BOT_NAMES = ['Nova', 'Bishop', 'Zara', 'Kite', 'Orion'];

// ---------------------------------------------------------------- helpers

// Deep copy so we never mutate the previous state (state is plain JSON).
const clone = (state) => JSON.parse(JSON.stringify(state));

export const topCard = (state) => state.discardPile[state.discardPile.length - 1];
export const activePlayers = (state) => state.players.filter((p) => !p.eliminated);

function addLog(state, text) {
  state.logId += 1;
  state.log = [{ id: state.logId, text }, ...state.log].slice(0, 40);
}

// Index of the next player still in the game (play always goes one way).
export function nextActiveIndex(state, fromIndex) {
  const n = state.players.length;
  for (let step = 1; step <= n; step++) {
    const i = (fromIndex + step) % n;
    if (!state.players[i].eliminated) return i;
  }
  return fromIndex;
}

// Draw `count` cards for a player. If the draw pile runs out, every card in the
// discard pile except the top card is shuffled into a new draw pile.
// Returns how many cards were actually drawn (can be fewer if all cards are in hands).
function drawCards(state, playerIndex, count) {
  let drawn = 0;
  for (let k = 0; k < count; k++) {
    if (state.drawPile.length === 0) {
      if (state.discardPile.length <= 1) break; // nothing left to recycle
      const top = state.discardPile.pop();
      state.drawPile = shuffle(state.discardPile);
      state.discardPile = [top];
      addLog(state, 'Draw pile empty — discard pile reshuffled.');
    }
    state.players[playerIndex].hand.push(state.drawPile.pop());
    drawn++;
  }
  return drawn;
}

// ---------------------------------------------------------------- setup

export function createGame({ playerName = 'You', botCount = 3 } = {}) {
  const bots = Math.max(1, Math.min(5, botCount)); // 2–6 players total
  const players = [
    { id: 'p0', name: playerName, isBot: false },
    ...BOT_NAMES.slice(0, bots).map((name, i) => ({ id: 'p' + (i + 1), name, isBot: true })),
  ].map((p) => ({ ...p, hand: [], total: 0, lastRoundPoints: 0, eliminated: false, eliminatedInRound: null }));

  const state = {
    players,
    drawPile: [],
    discardPile: [],
    current: 0,
    activeSuit: null, // suit named by a Jack (null when no Jack is on top)
    pending: null, // { type: 'two' | 'ace' | 'skip', count }
    phase: 'playing', // 'playing' | 'roundOver' | 'gameOver'
    round: 0,
    starter: 0, // first round: the first player to join (the human) starts
    roundWinner: null,
    winMethod: null, // 'emptyHand' | 'sevenHearts' | 'stalemate'
    roundResults: [],
    championId: null,
    passStreak: 0, // turns in a row with no card played and none drawn (stalemate guard)
    lastMove: null, // used by the UI to animate the last action
    moveId: 0,
    log: [],
    logId: 0,
    history: [], // per-round results, saved to Firebase at the end
  };
  return startRound(state);
}

export function startRound(prev) {
  const state = clone(prev);
  state.round += 1;
  state.phase = 'playing';
  state.activeSuit = null;
  state.pending = null;
  state.roundWinner = null;
  state.winMethod = null;
  state.roundResults = [];
  state.passStreak = 0;
  state.lastMove = null;

  let deck = shuffle(createDeck());
  state.players.forEach((p) => (p.hand = []));

  // Deal 7 cards to every player still in the game.
  for (let k = 0; k < HAND_SIZE; k++) {
    state.players.forEach((p) => {
      if (!p.eliminated) p.hand.push(deck.pop());
    });
  }

  // Turn up a neutral starting card; special cards go to the bottom of the deck.
  let start = deck.pop();
  while (!isNeutralStartCard(start)) {
    deck.unshift(start);
    start = deck.pop();
  }
  state.discardPile = [start];
  state.drawPile = deck;

  state.current = state.players[state.starter].eliminated ? nextActiveIndex(state, state.starter) : state.starter;
  addLog(state, `Round ${state.round} starts on ${cardLabel(start)}. ${state.players[state.current].name} goes first.`);
  return state;
}

// ---------------------------------------------------------------- legality

// Can this card be played right now by the current player?
export function canPlayCard(state, card) {
  if (state.phase !== 'playing') return false;
  const pending = state.pending;
  // Penalties come first: only the matching card type may answer them.
  if (pending) {
    if (pending.type === 'two') return card.rank === '2';
    if (pending.type === 'ace') return card.rank === 'A';
    if (pending.type === 'skip') return card.rank === '8';
  }
  if (isJack(card) || isSevenOfHearts(card)) return true; // wild cards
  if (state.activeSuit) return card.suit === state.activeSuit; // a Jack named a suit
  const top = topCard(state);
  return card.suit === top.suit || card.rank === top.rank;
}

export function playableCards(state, playerIndex = state.current) {
  return state.players[playerIndex].hand.filter((c) => canPlayCard(state, c));
}

// Returns an error message for an illegal move, or null when the move is fine.
export function validateMove(state, playerIndex, move) {
  if (state.phase !== 'playing') return 'The round is not in progress.';
  if (playerIndex !== state.current) return 'Wait for your turn.';
  const player = state.players[playerIndex];

  if (move.type === 'play') {
    const card = player.hand.find((c) => c.id === move.cardId);
    if (!card) return 'That card is not in your hand.';
    if (!canPlayCard(state, card)) {
      if (state.pending?.type === 'two') return 'You owe cards: answer with a 2 or take the penalty.';
      if (state.pending?.type === 'ace') return 'You owe 5 cards: answer with an Ace or take the penalty.';
      if (state.pending?.type === 'skip') return 'You are skipped: answer with an 8 or accept the skip.';
      if (state.activeSuit) return `A Jack asked for ${SUIT_NAME[state.activeSuit]}. Play that suit, a Jack or 7♥.`;
      return `${cardLabel(card)} does not match the top card.`;
    }
    return null;
  }
  if (move.type === 'draw') {
    if (state.pending) return 'Resolve the penalty first.';
    return null;
  }
  if (move.type === 'accept') {
    if (!state.pending) return 'There is no penalty to accept.';
    return null;
  }
  return 'Unknown move.';
}

// ---------------------------------------------------------------- moves

// Single entry point used by both the human and the bots.
export function applyMove(prev, playerIndex, move) {
  const error = validateMove(prev, playerIndex, move);
  if (error) throw new Error(error);

  const state = clone(prev);
  state.moveId += 1;
  if (move.type === 'play') return playCard(state, playerIndex, move.cardId, move.suit);
  if (move.type === 'draw') return drawOne(state, playerIndex);
  return acceptPenalty(state, playerIndex);
}

function playCard(state, idx, cardId, chosenSuit) {
  const player = state.players[idx];
  const card = player.hand.find((c) => c.id === cardId);
  player.hand = player.hand.filter((c) => c.id !== cardId);
  state.discardPile.push(card);
  state.activeSuit = null;
  state.passStreak = 0;
  state.lastMove = { id: state.moveId, playerId: player.id, type: 'play', card };
  const answeredPending = state.pending;

  // 7♥ ends the round instantly; the player wins even with cards left.
  if (isSevenOfHearts(card)) {
    addLog(state, `${player.name} played 7♥ and ends the round!`);
    state.pending = null;
    return endRound(state, idx, 'sevenHearts');
  }

  // Work out the penalty this card creates for the next player.
  if (card.rank === '2') {
    const count = (answeredPending?.type === 'two' ? answeredPending.count : 0) + TWO_PENALTY_STEP;
    state.pending = { type: 'two', count };
    addLog(state, `${player.name} played ${cardLabel(card)} — next player owes ${count}.`);
  } else if (card.rank === 'A' && (isAceOfSpades(card) || answeredPending?.type === 'ace')) {
    state.pending = { type: 'ace', count: ACE_PENALTY };
    addLog(
      state,
      answeredPending?.type === 'ace'
        ? `${player.name} passed the 5-card penalty on with ${cardLabel(card)}.`
        : `${player.name} played A♠ — next player owes 5.`
    );
  } else if (card.rank === '8') {
    state.pending = { type: 'skip', count: 0 };
    addLog(state, `${player.name} played ${cardLabel(card)} — next player is skipped.`);
  } else {
    state.pending = null;
    if (isJack(card)) {
      state.activeSuit = chosenSuit || mostCommonSuit(player.hand) || card.suit;
      addLog(state, `${player.name} played ${cardLabel(card)} and named ${SUIT_NAME[state.activeSuit]}.`);
    } else {
      addLog(state, `${player.name} played ${cardLabel(card)}.`);
    }
  }

  // Emptying your hand wins the round. A final 2 or A♠ still makes the next
  // player draw the penalty (with no chance to answer) before scoring.
  if (player.hand.length === 0) {
    if (state.pending && state.pending.type !== 'skip') {
      const victim = nextActiveIndex(state, idx);
      const n = drawCards(state, victim, state.pending.count);
      addLog(state, `${state.players[victim].name} must draw ${n} before scoring.`);
    }
    state.pending = null;
    addLog(state, `${player.name} emptied their hand!`);
    return endRound(state, idx, 'emptyHand');
  }

  state.current = nextActiveIndex(state, idx);
  return state;
}

function drawOne(state, idx) {
  const player = state.players[idx];
  const n = drawCards(state, idx, 1);
  state.lastMove = { id: state.moveId, playerId: player.id, type: 'draw', count: n };
  if (n === 0) {
    state.passStreak += 1;
    addLog(state, `${player.name} could not draw (no cards left) and passes.`);
  } else {
    state.passStreak = 0;
    addLog(state, `${player.name} drew a card.`);
  }
  state.current = nextActiveIndex(state, idx);
  return checkStalemate(state);
}

function acceptPenalty(state, idx) {
  const player = state.players[idx];
  const { type, count } = state.pending;
  state.pending = null;
  if (type === 'skip') {
    state.lastMove = { id: state.moveId, playerId: player.id, type: 'skip' };
    state.passStreak += 1;
    addLog(state, `${player.name} is skipped.`);
  } else {
    const n = drawCards(state, idx, count);
    state.passStreak = n > 0 ? 0 : state.passStreak + 1;
    state.lastMove = { id: state.moveId, playerId: player.id, type: 'penalty', count: n };
    addLog(state, `${player.name} draws ${n} penalty card${n === 1 ? '' : 's'}.`);
  }
  state.current = nextActiveIndex(state, idx);
  return checkStalemate(state);
}

// Safety net (not in the paper rules): if every card is stuck in players' hands
// and nobody can play for two full laps, end the round. The player holding the
// fewest points wins it. Prevents the app from ever looping forever.
function checkStalemate(state) {
  if (state.passStreak < activePlayers(state).length * 2) return state;
  let best = state.current;
  state.players.forEach((p, i) => {
    if (!p.eliminated && handPoints(p.hand) < handPoints(state.players[best].hand)) best = i;
  });
  addLog(state, 'No one can move — round ends in a stalemate.');
  return endRound(state, best, 'stalemate');
}

// ---------------------------------------------------------------- scoring

function endRound(state, winnerIndex, method) {
  state.roundWinner = state.players[winnerIndex].id;
  state.winMethod = method;
  state.pending = null;
  state.activeSuit = null;

  // Everyone adds the cards left in their hand to their total.
  state.roundResults = [];
  state.players.forEach((p, i) => {
    if (p.eliminated) return;
    const points = handPoints(p.hand);
    p.lastRoundPoints = points;
    p.total += points;
    // 502 or more = out, except the round winner (checked again next round).
    const out = p.total >= ELIMINATION_SCORE && i !== winnerIndex;
    state.roundResults.push({ id: p.id, name: p.name, points, total: p.total, eliminatedNow: out, cardsLeft: p.hand.length });
  });
  state.roundResults.forEach((r) => {
    if (r.eliminatedNow) {
      const p = state.players.find((x) => x.id === r.id);
      p.eliminated = true;
      p.eliminatedInRound = state.round;
      addLog(state, `${p.name} reached ${p.total} and is eliminated.`);
    }
  });

  state.history.push({
    round: state.round,
    winner: state.players[winnerIndex].name,
    method,
    results: state.roundResults.map(({ name, points, total }) => ({ name, points, total })),
  });

  const survivors = activePlayers(state);
  if (survivors.length <= 1) {
    // Last player under 502 wins. Tie-break: if nobody survived, lowest total wins.
    const champion =
      survivors[0] ||
      state.players
        .filter((p) => p.eliminatedInRound === state.round)
        .reduce((a, b) => (b.total < a.total ? b : a));
    state.championId = champion.id;
    state.phase = 'gameOver';
    addLog(state, `${champion.name} wins the game!`);
    return state;
  }

  // Next round: whoever took the fewest points this round starts
  // (ties go to the round winner, then to seat order).
  let starter = winnerIndex;
  state.players.forEach((p, i) => {
    if (!p.eliminated && p.lastRoundPoints < state.players[starter].lastRoundPoints) starter = i;
  });
  state.starter = starter;
  state.phase = 'roundOver';
  return state;
}

export function nextRound(state) {
  if (state.phase !== 'roundOver') throw new Error('The round is not over yet.');
  return startRound(state);
}

// ---------------------------------------------------------------- utils

export function mostCommonSuit(hand) {
  const counts = {};
  hand.filter((c) => !isJack(c)).forEach((c) => (counts[c.suit] = (counts[c.suit] || 0) + 1));
  let best = null;
  Object.keys(counts).forEach((s) => {
    if (!best || counts[s] > counts[best]) best = s;
  });
  return best;
}

export const humanPlayer = (state) => state.players[0];
export const isHumanTurn = (state) => state.phase === 'playing' && state.current === 0;
export const championName = (state) => state.players.find((p) => p.id === state.championId)?.name;

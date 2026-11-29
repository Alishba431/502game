// ai.js — how the computer opponents choose a move.
// The bot only picks a move; the engine checks it and applies it like any other.

import { cardPoints, handPoints, isJack, isSevenOfHearts, isAceOfSpades } from './deck';
import { playableCards, mostCommonSuit, nextActiveIndex } from './engine';

export function chooseBotMove(state) {
  const me = state.current;
  const hand = state.players[me].hand;
  const options = playableCards(state, me);

  // 1) A penalty is waiting: answer it if we can, otherwise accept it.
  if (state.pending) {
    if (options.length === 0) return { type: 'accept' };
    // Prefer answering with the cheapest card (keeps the A♠ for later if possible).
    const card = options.slice().sort((a, b) => cardPoints(a) - cardPoints(b))[0];
    return { type: 'play', cardId: card.id };
  }

  // 2) Nothing playable: draw.
  if (options.length === 0) return { type: 'draw' };

  // 3) Last card in hand and it is playable: go out.
  if (hand.length === 1) return { type: 'play', cardId: options[0].id, suit: options[0].suit };

  const next = state.players[nextActiveIndex(state, me)];
  const someoneClose = state.players.some((p, i) => i !== me && !p.eliminated && p.hand.length <= 2);

  // 4) 7♥ ends the round. Use it when the rest of our hand is cheap
  //    or an opponent is about to go out.
  const seven = options.find(isSevenOfHearts);
  if (seven) {
    const restPoints = handPoints(hand) - 100;
    if (restPoints <= 40 || someoneClose) return { type: 'play', cardId: seven.id };
  }

  // 5) Attack a player who is close to going out with a penalty card.
  if (next.hand.length <= 2) {
    const attack = options.find((c) => c.rank === '2' || isAceOfSpades(c) || c.rank === '8');
    if (attack) return { type: 'play', cardId: attack.id };
  }

  // 6) Normal play: shed the most expensive ordinary card; keep Jacks and 7♥ as last resort.
  const ordinary = options.filter((c) => !isJack(c) && !isSevenOfHearts(c));
  if (ordinary.length > 0) {
    const card = ordinary.sort((a, b) => cardPoints(b) - cardPoints(a))[0];
    return { type: 'play', cardId: card.id };
  }

  const jack = options.find(isJack);
  if (jack) {
    const rest = hand.filter((c) => c.id !== jack.id);
    return { type: 'play', cardId: jack.id, suit: mostCommonSuit(rest) || jack.suit };
  }

  // Only the 7♥ is playable and we held it back — still better than drawing.
  return { type: 'play', cardId: seven.id };
}

// deck.js — everything about a single card and the 52-card deck.
// Pure functions only: no React, no UI. This makes the rules easy to test.

export const SUITS = ['S', 'H', 'D', 'C']; // Spades, Hearts, Diamonds, Clubs
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export const SUIT_SYMBOL = { S: '♠', H: '♥', D: '♦', C: '♣' };
export const SUIT_NAME = { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' };
export const isRedSuit = (suit) => suit === 'H' || suit === 'D';

// A card is a small object, e.g. { id: '7H', rank: '7', suit: 'H' }
export function makeCard(rank, suit) {
  return { id: rank + suit, rank, suit };
}

export function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) deck.push(makeCard(rank, suit));
  }
  return deck;
}

// Fisher–Yates shuffle. Returns a NEW array, the input is not changed.
export function shuffle(cards) {
  const a = cards.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Special-card helpers
export const isSevenOfHearts = (c) => c.rank === '7' && c.suit === 'H';
export const isAceOfSpades = (c) => c.rank === 'A' && c.suit === 'S';
export const isJack = (c) => c.rank === 'J';

// A round must start on a neutral card: not a 2, Jack, any Ace or the 7♥.
export function isNeutralStartCard(c) {
  return !(c.rank === '2' || c.rank === 'J' || c.rank === 'A' || isSevenOfHearts(c));
}

// Penalty points for a card left in hand at the end of a round.
export function cardPoints(c) {
  if (isSevenOfHearts(c) || isAceOfSpades(c)) return 100;
  if (c.rank === '2' || c.rank === '8' || c.rank === 'J') return 30;
  if (c.rank === 'A') return 20; // A♥, A♦, A♣
  if (c.rank === '10' || c.rank === 'Q' || c.rank === 'K') return 10;
  return 5; // 3, 4, 5, 6, 9 and the other 7s
}

export function handPoints(hand) {
  return hand.reduce((sum, c) => sum + cardPoints(c), 0);
}

export function cardLabel(c) {
  return c.rank + SUIT_SYMBOL[c.suit];
}

// Order used by the "sort hand" button: by suit, then by rank.
export function sortHand(hand) {
  return hand
    .slice()
    .sort(
      (a, b) =>
        SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit) || RANKS.indexOf(a.rank) - RANKS.indexOf(b.rank)
    );
}

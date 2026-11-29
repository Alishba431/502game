# 502 — React Native card game

A mobile version of the **502** shedding card game (reference: the 502 game on SuitSaga Arena),
built with **React Native + Expo**. You play against 1–5 computer opponents. The rules match the
reference game; the interface is an original design.

## How to play

- Everyone gets 7 cards. On your turn, **play one card that matches the top card by suit or value**, or **draw one card** (your turn ends).
- Empty your hand to win the round. Cards left in your hand are **penalty points**.
- Reach **502 points** and you are eliminated. The **last player under 502 wins**.

| Card | Power |
|------|-------|
| Jack | Wild — play on anything and name the suit the next player must follow |
| 7♥ | Wild — ends the round instantly; you win it (your remaining cards still count) |
| 2 | Next player draws 2, or stacks another 2 (+2 each time) |
| A♠ | Next player draws 5, or passes it on with any Ace (stays 5) |
| 8 | Next player is skipped, or answers with their own 8 |

A pending penalty can only be answered with the same kind of card (not a Jack or the 7♥).
Points: 7♥ / A♠ = 100 · 2, 8, J = 30 · other Aces = 20 · 10, Q, K = 10 · everything else = 5.

## Run it

```bash
npm install
npx expo start        # scan the QR code with Expo Go (Android/iOS)
npx expo start --web  # or open in a browser
npm run simulate      # stress-test the rules engine (2000 bot games)
```

## Bonus: game history in Firebase Firestore

Finished games are saved to the Firestore collection `gameHistory` and shown on the **Game history** screen.

1. Create a Firebase project → **Build → Firestore Database → Create database**.
2. Project settings → *Your apps* → add a **Web app** and copy its config.
3. Copy `.env.example` to `.env.local` and fill in the values. Restart `npx expo start`.
4. Firestore rules used for this project (Firestore → Rules):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /gameHistory/{gameId} {
      allow read: if true;
      allow create: if request.resource.data.keys().hasAll(['deviceId', 'playedAt', 'won', 'yourScore'])
                    && request.resource.data.yourScore is int;
      allow update, delete: if false;
    }
  }
}
```

Without Firebase keys (or when offline) the app still works and keeps the history on the device (AsyncStorage).

## Project structure

```
src/
  app/                     Screens (Expo Router: every file is a screen)
    _layout.js             Root Stack navigator + theme
    index.js               Home: name, number of bots, start / history / card powers
    game.js                Game table: opponents, piles, your hand, actions
    history.js             Past games loaded from Firestore (bonus)
    rules.js               Card powers and points reference
  game/                    Pure game logic, no React
    deck.js                Cards, deck, shuffle, card points
    engine.js              All 502 rules: turns, penalties, scoring, elimination
    ai.js                  How the bots choose a move
  hooks/
    useGame502.js          Connects the engine to React; runs bot turns; saves results
    useGoHome.js           Safe "back to home" navigation
  components/
    PlayingCard.js         A card (face up/down) with lift + shake animations
    OpponentSeat.js        Bot avatar, card count, score bar, turn pulse
    SuitPicker.js          "Name a suit" modal after a Jack
    RoundSummary.js        Round / game-over scoreboard
    GameButton.js          Animated button
  services/
    firebase.js            Firebase initialisation from .env values
    history.js             Save/load games (Firestore + on-device fallback)
  theme.js                 Colours, spacing, fonts
scripts/simulate.mjs       Plays thousands of games to check the rules never break
```

Animations use **react-native-reanimated** (springs, layout animations such as `ZoomIn` and `FadeInDown`).

## Edge cases handled

- Illegal taps (wrong card, not your turn, ignoring a penalty) are rejected with a message and a card shake, so the game never crashes.
- Draw pile runs out: the discard pile (except the top card) is reshuffled.
- Going out on a 2 or A♠: the next player still draws the penalty before scoring.
- The round winner can't be eliminated in the round they won (7♥ finish).
- Several players eliminated at once. If everyone else is out, the last player wins (tie-break: lowest total).
- If you are eliminated, "See who wins" lets the bots finish the game instantly.
- If every card is stuck in hands and nobody can move for two full laps, the round ends (safety net).
- Restart / Play again at any time; quitting asks for confirmation.

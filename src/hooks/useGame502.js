// useGame502.js — the bridge between the pure engine and the React screen.
//
// Holds the game state, runs the bots' turns on a timer, turns invalid moves
// into friendly messages instead of crashes, and saves the finished game.
import { useCallback, useEffect, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { applyMove, createGame, nextRound, isHumanTurn } from '../game/engine';
import { chooseBotMove } from '../game/ai';
import { saveGame } from '../services/history';

const BOT_DELAY_MS = 850; // so the player can follow what the bots do
const MAX_FINISH_STEPS = 100000;

// Haptics are not available everywhere (e.g. web) — never let that crash the game.
const buzz = (kind) => {
  try {
    if (kind === 'error') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    else if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {}
};

export function useGame502({ playerName, botCount }) {
  const [state, setState] = useState(() => createGame({ playerName, botCount }));
  const [message, setMessage] = useState(null); // { text, kind, id }
  const [saveStatus, setSaveStatus] = useState(null);
  const savedFor = useRef(null); // prevents saving the same game twice

  const notify = useCallback((text, kind = 'info') => setMessage({ text, kind, id: Date.now() }), []);

  // ---- human actions ----------------------------------------------------
  // Returns true if the move was accepted.
  const humanMove = useCallback(
    (move) => {
      try {
        const next = applyMove(state, 0, move);
        setState(next);
        buzz('tap');
        return true;
      } catch (e) {
        notify(e.message, 'error');
        buzz('error');
        return false;
      }
    },
    [state, notify]
  );

  const startNextRound = useCallback(() => {
    try {
      setState((s) => nextRound(s));
    } catch (e) {
      notify(e.message, 'error');
    }
  }, [notify]);

  const restart = useCallback(() => {
    savedFor.current = null;
    setSaveStatus(null);
    setMessage(null);
    setState(createGame({ playerName, botCount }));
  }, [playerName, botCount]);

  // When the human is eliminated, the bots play the rest of the game instantly.
  const finishWithBots = useCallback(() => {
    setState((start) => {
      let s = start;
      for (let i = 0; i < MAX_FINISH_STEPS && s.phase !== 'gameOver'; i++) {
        s = s.phase === 'roundOver' ? nextRound(s) : applyMove(s, s.current, chooseBotMove(s));
      }
      return s;
    });
  }, []);

  // ---- bot turns ----------------------------------------------------------
  useEffect(() => {
    if (state.phase !== 'playing' || isHumanTurn(state)) return undefined;
    const timer = setTimeout(() => {
      setState((s) => {
        if (s.phase !== 'playing' || isHumanTurn(s)) return s;
        try {
          return applyMove(s, s.current, chooseBotMove(s));
        } catch (e) {
          // Should never happen, but a bot must never freeze the game: draw/accept instead.
          console.warn('Bot move rejected:', e.message);
          return applyMove(s, s.current, s.pending ? { type: 'accept' } : { type: 'draw' });
        }
      });
    }, BOT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [state]);

  // ---- save finished game (bonus: Firebase) -----------------------------
  useEffect(() => {
    if (state.phase !== 'gameOver' || savedFor.current === state) return;
    savedFor.current = state;
    buzz(state.championId === 'p0' ? 'success' : 'error');
    setSaveStatus('Saving result…');
    saveGame(state)
      .then(({ cloud }) => setSaveStatus(cloud ? '✓ Result saved to Firebase' : '✓ Result saved on this device (offline)'))
      .catch(() => setSaveStatus('Could not save this result.'));
  }, [state]);

  return { state, message, saveStatus, humanMove, startNextRound, restart, finishWithBots, clearMessage: () => setMessage(null) };
}

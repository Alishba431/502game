// history.js — save and load finished games (bonus task).
//
// Where results go:
//  1. Cloud Firestore, collection "gameHistory" (when Firebase is configured).
//  2. AsyncStorage on the phone, always — so history still works offline.
// Each install gets a random deviceId so a phone only sees its own games.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { addDoc, collection, getDocs, query, where, limit } from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';

const LOCAL_KEY = 'game502:history';
const DEVICE_KEY = 'game502:deviceId';
const COLLECTION = 'gameHistory';
const NETWORK_TIMEOUT_MS = 8000;
const MAX_LOCAL = 100;

// Reject a promise if it takes too long (e.g. phone is offline).
function withTimeout(promise, ms = NETWORK_TIMEOUT_MS) {
  return Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('Network timeout')), ms))]);
}

export async function getDeviceId() {
  let id = await AsyncStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = 'dev-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    await AsyncStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

// Build the record we store, from the final engine state.
export function buildGameRecord(state) {
  const human = state.players[0];
  const champion = state.players.find((p) => p.id === state.championId);
  return {
    playedAt: new Date().toISOString(),
    playerName: human.name,
    won: champion?.id === human.id,
    winner: champion?.name ?? '—',
    rounds: state.round,
    playerCount: state.players.length,
    yourScore: human.total,
    standings: state.players
      .map((p) => ({ name: p.name, total: p.total, bot: p.isBot, eliminatedInRound: p.eliminatedInRound }))
      .sort((a, b) => a.total - b.total),
    roundsDetail: state.history,
  };
}

async function readLocal() {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return []; // corrupted storage should never crash the app
  }
}

// Returns { cloud: boolean, error?: string }
export async function saveGame(state) {
  const deviceId = await getDeviceId();
  const record = { ...buildGameRecord(state), deviceId };

  const local = await readLocal();
  const localRecord = { ...record, id: 'local-' + Date.now(), synced: false };

  let cloud = false;
  let error;
  if (isFirebaseConfigured && db) {
    try {
      const ref = await withTimeout(addDoc(collection(db, COLLECTION), record));
      localRecord.id = ref.id;
      localRecord.synced = true;
      cloud = true;
    } catch (e) {
      error = e?.message || 'Could not reach Firebase';
    }
  } else {
    error = 'Firebase not configured';
  }

  await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify([localRecord, ...local].slice(0, MAX_LOCAL)));
  return { cloud, error };
}

// Returns { games, source: 'cloud' | 'device', error? } — newest first.
export async function loadHistory() {
  const local = await readLocal();
  if (isFirebaseConfigured && db) {
    try {
      const deviceId = await getDeviceId();
      const q = query(collection(db, COLLECTION), where('deviceId', '==', deviceId), limit(200));
      const snap = await withTimeout(getDocs(q));
      const cloudGames = snap.docs.map((d) => ({ id: d.id, ...d.data(), synced: true }));
      // Add games that were saved while offline (not yet in the cloud).
      const unsynced = local.filter((g) => !g.synced);
      const games = [...cloudGames, ...unsynced].sort((a, b) => b.playedAt.localeCompare(a.playedAt));
      return { games, source: 'cloud' };
    } catch (e) {
      return { games: local, source: 'device', error: e?.message || 'Could not reach Firebase' };
    }
  }
  return { games: local, source: 'device', error: 'Firebase not configured' };
}

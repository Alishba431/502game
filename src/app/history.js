// history.js — History screen (bonus task): past games loaded from Firebase Firestore.
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { useGoHome } from '../hooks/useGoHome';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { loadHistory } from '../services/history';
import GameButton from '../components/GameButton';
import { colors, radius } from '../theme';

function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) +
    ' · ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

function GameRow({ game, index }) {
  const [open, setOpen] = useState(false);
  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 10) * 60)}>
      <Pressable onPress={() => setOpen((o) => !o)} style={styles.card} accessibilityRole="button">
        <View style={styles.cardTop}>
          <View style={[styles.result, game.won ? styles.win : styles.loss]}>
            <Text style={styles.resultText}>{game.won ? 'WIN' : 'LOSS'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.winner}>{game.won ? 'You outlasted everyone' : `${game.winner} won`}</Text>
            <Text style={styles.meta}>{formatDate(game.playedAt)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.score}>{game.yourScore}</Text>
            <Text style={styles.meta}>your pts</Text>
          </View>
        </View>
        <Text style={styles.meta}>
          {game.playerCount} players · {game.rounds} rounds · {game.synced ? '☁ Firebase' : '📱 device only'}
        </Text>

        {open && Array.isArray(game.standings) ? (
          <View style={styles.standings}>
            {game.standings.map((p, i) => (
              <View key={p.name + i} style={styles.standRow}>
                <Text style={styles.standName}>
                  {i + 1}. {p.name}
                  {p.bot ? '' : ' (you)'}
                </Text>
                <Text style={styles.standPts}>{p.total} pts</Text>
              </View>
            ))}
          </View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

export default function HistoryScreen() {
  const goHome = useGoHome();
  const [games, setGames] = useState([]);
  const [source, setSource] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await loadHistory();
      setGames(res.games);
      setSource(res.source);
    } catch {
      setGames([]);
      setSource('device');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Reload every time the screen is opened.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const wins = games.filter((g) => g.won).length;
  const best = games.length ? Math.min(...games.map((g) => g.yourScore ?? Infinity)) : null;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <GameButton title="‹ Back" variant="ghost" small onPress={() => goHome()} />
        <Text style={styles.title}>Game history</Text>
        <View style={{ width: 70 }} />
      </View>

      {source ? (
        <Text style={styles.source}>
          {source === 'cloud' ? '☁ Synced with Firebase Firestore' : '📱 Offline — showing results saved on this device'}
        </Text>
      ) : null}

      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statNum}>{games.length}</Text>
          <Text style={styles.statLabel}>Games</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statNum}>{wins}</Text>
          <Text style={styles.statLabel}>Wins</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statNum}>{games.length ? Math.round((wins / games.length) * 100) : 0}%</Text>
          <Text style={styles.statLabel}>Win rate</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statNum}>{best ?? '—'}</Text>
          <Text style={styles.statLabel}>Best score</Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.accent} size="large" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={games}
          keyExtractor={(g) => g.id}
          renderItem={({ item, index }) => <GameRow game={item} index={index} />}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor={colors.accent}
              onRefresh={() => {
                setRefreshing(true);
                load();
              }}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>🂠</Text>
              <Text style={styles.emptyText}>No finished games yet.</Text>
              <Text style={styles.meta}>Finish a game and its result will appear here.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 6 },
  title: { color: colors.text, fontSize: 20, fontWeight: '900' },
  source: { color: colors.textDim, textAlign: 'center', marginTop: 8, fontSize: 12, fontWeight: '600' },
  stats: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginTop: 14 },
  stat: { flex: 1, backgroundColor: colors.panel, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center' },
  statNum: { color: colors.accent, fontSize: 20, fontWeight: '900' },
  statLabel: { color: colors.textDim, fontSize: 11, fontWeight: '700', marginTop: 2 },
  list: { padding: 16, gap: 10, flexGrow: 1 },
  card: { backgroundColor: colors.panel, borderRadius: radius.md, padding: 14, gap: 8 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  result: { borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 6, minWidth: 50, alignItems: 'center' },
  win: { backgroundColor: colors.mint },
  loss: { backgroundColor: colors.danger },
  resultText: { color: '#0B1A1D', fontWeight: '900', fontSize: 12 },
  winner: { color: colors.text, fontWeight: '800', fontSize: 15 },
  meta: { color: colors.textDim, fontSize: 12, fontWeight: '600' },
  score: { color: colors.text, fontWeight: '900', fontSize: 18 },
  standings: { borderTopWidth: 1, borderTopColor: colors.feltEdge, paddingTop: 8, gap: 4 },
  standRow: { flexDirection: 'row', justifyContent: 'space-between' },
  standName: { color: colors.text, fontWeight: '600' },
  standPts: { color: colors.textDim, fontWeight: '700' },
  empty: { alignItems: 'center', marginTop: 50, gap: 6 },
  emptyIcon: { fontSize: 60, color: colors.textDim },
  emptyText: { color: colors.text, fontWeight: '800', fontSize: 16 },
});

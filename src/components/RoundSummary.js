// RoundSummary.js — scoreboard shown at the end of every round and at game over.
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { ELIMINATION_SCORE } from '../game/engine';
import { colors, radius } from '../theme';
import GameButton from './GameButton';

const METHOD_TEXT = {
  emptyHand: 'emptied their hand',
  sevenHearts: 'played the 7♥',
  stalemate: 'held the fewest points when no one could move',
};

export default function RoundSummary({ state, onNextRound, onPlayAgain, onHome, onFinishWithBots, saveStatus }) {
  const visible = state.phase === 'roundOver' || state.phase === 'gameOver';
  if (!visible) return null;

  const gameOver = state.phase === 'gameOver';
  const winner = state.players.find((p) => p.id === state.roundWinner);
  const champion = state.players.find((p) => p.id === state.championId);
  const human = state.players[0];
  const humanOut = human.eliminated && !gameOver;

  const rows = state.players
    .slice()
    .sort((a, b) => Number(a.eliminated) - Number(b.eliminated) || a.total - b.total);

  return (
    <Modal transparent visible animationType="fade" onRequestClose={() => {}}>
      <View style={styles.backdrop}>
        <Animated.View entering={ZoomIn.springify().damping(14)} style={styles.sheet}>
          {gameOver ? (
            <>
              <Text style={styles.trophy}>{champion?.id === human.id ? '🏆' : '🃏'}</Text>
              <Text style={styles.title}>{champion?.id === human.id ? 'You win the game!' : `${champion?.name} wins!`}</Text>
              <Text style={styles.sub}>Last player standing under {ELIMINATION_SCORE} after {state.round} rounds.</Text>
            </>
          ) : (
            <>
              <Text style={styles.title}>Round {state.round} over</Text>
              <Text style={styles.sub}>
                {winner?.name} {METHOD_TEXT[state.winMethod]}.
              </Text>
            </>
          )}

          <ScrollView style={styles.table} contentContainerStyle={{ paddingBottom: 4 }}>
            <View style={[styles.row, styles.headRow]}>
              <Text style={[styles.cell, styles.nameCell, styles.head]}>Player</Text>
              <Text style={[styles.cell, styles.head]}>Round</Text>
              <Text style={[styles.cell, styles.head]}>Total</Text>
            </View>
            {rows.map((p, i) => {
              const result = state.roundResults.find((r) => r.id === p.id);
              const outNow = result?.eliminatedNow;
              return (
                <Animated.View
                  key={p.id}
                  entering={FadeInDown.delay(80 * i)}
                  style={[styles.row, p.id === state.roundWinner && styles.winnerRow]}
                >
                  <Text style={[styles.cell, styles.nameCell]} numberOfLines={1}>
                    {p.id === state.roundWinner ? '★ ' : ''}
                    {p.name}
                    {p.id === human.id ? ' (you)' : ''}
                  </Text>
                  <Text style={styles.cell}>{result ? `+${result.points}` : '—'}</Text>
                  <Text style={[styles.cell, p.eliminated && { color: colors.danger }]}>
                    {p.total}
                    {outNow ? ' OUT' : p.eliminated ? ' ✕' : ''}
                  </Text>
                </Animated.View>
              );
            })}
          </ScrollView>

          {gameOver && saveStatus ? <Text style={styles.save}>{saveStatus}</Text> : null}

          <View style={styles.actions}>
            {gameOver ? (
              <>
                <GameButton title="Play again" onPress={onPlayAgain} />
                <GameButton title="Home" variant="ghost" onPress={onHome} />
              </>
            ) : humanOut ? (
              <>
                <Text style={styles.outNote}>You reached {human.total} and are out.</Text>
                <GameButton title="See who wins" onPress={onFinishWithBots} />
                <GameButton title="Restart" variant="ghost" onPress={onPlayAgain} />
              </>
            ) : (
              <GameButton title={`Start round ${state.round + 1}`} onPress={onNextRound} />
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center', padding: 18 },
  sheet: { backgroundColor: colors.panel, borderRadius: radius.lg, padding: 20, width: '100%', maxWidth: 420, maxHeight: '90%' },
  trophy: { fontSize: 54, textAlign: 'center' },
  title: { color: colors.text, fontSize: 24, fontWeight: '900', textAlign: 'center' },
  sub: { color: colors.textDim, textAlign: 'center', marginTop: 4, marginBottom: 12 },
  table: { flexGrow: 0, marginBottom: 12 },
  row: { flexDirection: 'row', paddingVertical: 9, paddingHorizontal: 8, borderRadius: radius.sm },
  headRow: { borderBottomWidth: 1, borderBottomColor: colors.feltEdge, borderRadius: 0 },
  winnerRow: { backgroundColor: 'rgba(255,181,71,0.15)' },
  cell: { flex: 1, color: colors.text, fontWeight: '700', textAlign: 'right' },
  nameCell: { flex: 2, textAlign: 'left' },
  head: { color: colors.textDim, fontSize: 12, textTransform: 'uppercase' },
  actions: { gap: 10 },
  outNote: { color: colors.danger, textAlign: 'center', fontWeight: '700' },
  save: { color: colors.textDim, textAlign: 'center', fontSize: 12, marginBottom: 10 },
});

// SuitPicker.js — modal shown after the player chooses a Jack, to name the next suit.
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { SUITS, SUIT_NAME, SUIT_SYMBOL, isRedSuit } from '../game/deck';
import { colors, radius } from '../theme';
import GameButton from './GameButton';

export default function SuitPicker({ visible, onPick, onCancel }) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <Animated.View entering={ZoomIn.springify()} style={styles.sheet}>
          <Text style={styles.title}>Name a suit</Text>
          <Text style={styles.sub}>The next player must follow it (or play a Jack / 7♥).</Text>
          <View style={styles.grid}>
            {SUITS.map((s) => (
              <Pressable
                key={s}
                onPress={() => onPick(s)}
                style={({ pressed }) => [styles.suit, pressed && { transform: [{ scale: 0.93 }] }]}
                accessibilityRole="button"
                accessibilityLabel={SUIT_NAME[s]}
              >
                <Text style={[styles.symbol, { color: isRedSuit(s) ? colors.red : colors.black }]}>
                  {SUIT_SYMBOL[s]}
                </Text>
                <Text style={styles.suitName}>{SUIT_NAME[s]}</Text>
              </Pressable>
            ))}
          </View>
          <GameButton title="Cancel" variant="ghost" small onPress={onCancel} />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  sheet: { backgroundColor: colors.panel, borderRadius: radius.lg, padding: 20, width: '100%', maxWidth: 360, alignItems: 'center' },
  title: { color: colors.text, fontSize: 22, fontWeight: '900' },
  sub: { color: colors.textDim, textAlign: 'center', marginTop: 4, marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginBottom: 16 },
  suit: {
    width: 130,
    paddingVertical: 14,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    alignItems: 'center',
  },
  symbol: { fontSize: 40, fontWeight: '700' },
  suitName: { color: colors.black, fontWeight: '800', marginTop: 2 },
});

// rules.js — quick reference of card powers and points, opened from the Home screen.
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGoHome } from '../hooks/useGoHome';
import Animated, { FadeInDown } from 'react-native-reanimated';
import GameButton from '../components/GameButton';
import PlayingCard from '../components/PlayingCard';
import { colors, radius } from '../theme';

const POWERS = [
  { card: { id: 'JC', rank: 'J', suit: 'C' }, text: 'Wild. Play on anything and name the next suit.' },
  { card: { id: '7H', rank: '7', suit: 'H' }, text: 'Wild. Ends the round at once — you win it.' },
  { card: { id: '2D', rank: '2', suit: 'D' }, text: 'Next player draws 2. Stack 2s to grow it (+2 each).' },
  { card: { id: 'AS', rank: 'A', suit: 'S' }, text: 'Next player draws 5. Pass it on with any Ace.' },
  { card: { id: '8S', rank: '8', suit: 'S' }, text: 'Skip the next player. They can reply with an 8.' },
];

const POINTS = [
  ['7♥, A♠', 100],
  ['2, 8, Jack', 30],
  ['A♥ A♦ A♣', 20],
  ['10, Q, K', 10],
  ['3–7, 9', 5],
];

export default function RulesScreen() {
  const goHome = useGoHome();
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Card powers</Text>
        <Text style={styles.lead}>
          Match the top card by suit or value, or draw one. Empty your hand to win the round. Cards left in hand are
          penalty points — reach 502 and you are out.
        </Text>

        {POWERS.map((p, i) => (
          <Animated.View key={p.card.id} entering={FadeInDown.delay(i * 70)} style={styles.power}>
            <PlayingCard card={p.card} size="sm" />
            <Text style={styles.powerText}>{p.text}</Text>
          </Animated.View>
        ))}
        <Text style={styles.note}>A waiting penalty can only be answered by the same type of card.</Text>

        <Text style={[styles.title, { fontSize: 20, marginTop: 18 }]}>Points left in hand</Text>
        <View style={styles.pointsBox}>
          {POINTS.map(([label, pts]) => (
            <View key={label} style={styles.pointsRow}>
              <Text style={styles.pointsLabel}>{label}</Text>
              <Text style={styles.pointsValue}>{pts}</Text>
            </View>
          ))}
        </View>

        <GameButton title="Got it" onPress={() => goHome()} style={{ marginTop: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20, maxWidth: 520, width: '100%', alignSelf: 'center' },
  title: { color: colors.accent, fontSize: 26, fontWeight: '900' },
  lead: { color: colors.textDim, marginTop: 6, marginBottom: 16, lineHeight: 20 },
  power: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.panel, borderRadius: radius.md, padding: 10, marginBottom: 8 },
  powerText: { color: colors.text, flex: 1, fontWeight: '600', lineHeight: 20 },
  note: { color: colors.textDim, fontStyle: 'italic', marginTop: 4 },
  pointsBox: { backgroundColor: colors.panel, borderRadius: radius.md, padding: 12, marginTop: 10 },
  pointsRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  pointsLabel: { color: colors.text, fontWeight: '700' },
  pointsValue: { color: colors.accent, fontWeight: '900' },
});

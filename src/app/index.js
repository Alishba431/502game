// index.js — Home screen: enter your name, choose how many bots, start a game.
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import PlayingCard from '../components/PlayingCard';
import GameButton from '../components/GameButton';
import { colors, radius } from '../theme';

const NAME_KEY = 'game502:playerName';
const MAX_NAME = 14;
const HERO_CARDS = [
  { id: '7H', rank: '7', suit: 'H' },
  { id: 'JS', rank: 'J', suit: 'S' },
  { id: 'AS', rank: 'A', suit: 'S' },
  { id: '2D', rank: '2', suit: 'D' },
];

// One card of the fanned-out logo; it swings into place when the screen opens.
function FanCard({ card, index }) {
  const angle = useSharedValue(0);
  useEffect(() => {
    angle.value = withDelay(150 * index, withSpring((index - 1.5) * 16, { damping: 9 }));
  }, [angle, index]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: 110 }, { rotate: `${angle.value}deg` }, { translateY: -110 }],
  }));
  return (
    <Animated.View style={[styles.fanCard, style]}>
      <PlayingCard card={card} size="lg" />
    </Animated.View>
  );
}

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [bots, setBots] = useState(3);

  // Remember the last name used on this phone.
  useEffect(() => {
    AsyncStorage.getItem(NAME_KEY)
      .then((saved) => saved && setName(saved))
      .catch(() => {});
  }, []);

  const startGame = () => {
    // Clean the name: remove symbols/control characters, collapse spaces, fall back to "You".
    const clean =
      name
        .replace(/[<>{}[\]\\/"'`~|^*=+$#@%&;:!?\u0000-\u001F]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, MAX_NAME) || 'You';
    AsyncStorage.setItem(NAME_KEY, clean).catch(() => {});
    router.push({ pathname: '/game', params: { name: clean, bots: String(bots) } });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.fan}>
            {HERO_CARDS.map((c, i) => (
              <FanCard key={c.id} card={c} index={i} />
            ))}
          </View>

          <Animated.Text entering={FadeInDown.delay(300)} style={styles.title}>
            FIVE · O · TWO
          </Animated.Text>
          <Animated.Text entering={FadeInDown.delay(400)} style={styles.tagline}>
            Shed your cards. Stay under 502. Outlast everyone.
          </Animated.Text>

          <Animated.View entering={FadeInDown.delay(500)} style={styles.panel}>
            <Text style={styles.label}>Your name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Enter a display name"
              placeholderTextColor={colors.textDim}
              maxLength={MAX_NAME}
              style={styles.input}
              returnKeyType="done"
              autoCorrect={false}
            />

            <Text style={[styles.label, { marginTop: 18 }]}>Opponents (AI bots)</Text>
            <View style={styles.chips}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable
                  key={n}
                  onPress={() => setBots(n)}
                  style={[styles.chip, bots === n && styles.chipOn]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: bots === n }}
                >
                  <Text style={[styles.chipText, bots === n && styles.chipTextOn]}>{n}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.hint}>{bots + 1} players at the table</Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(650)} style={styles.buttons}>
            <GameButton title="Deal the cards" onPress={startGame} />
            <View style={styles.row}>
              <GameButton title="Game history" variant="secondary" onPress={() => router.push('/history')} style={{ flex: 1 }} />
              <GameButton title="Card powers" variant="secondary" onPress={() => router.push('/rules')} style={{ flex: 1 }} />
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20, alignItems: 'center', flexGrow: 1, justifyContent: 'center' },
  fan: { height: 170, width: 260, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  fanCard: { position: 'absolute' },
  title: { color: colors.accent, fontSize: 34, fontWeight: '900', letterSpacing: 3 },
  tagline: { color: colors.textDim, marginTop: 6, marginBottom: 22, textAlign: 'center' },
  panel: { width: '100%', maxWidth: 420, backgroundColor: colors.panel, borderRadius: radius.lg, padding: 18 },
  label: { color: colors.text, fontWeight: '800', marginBottom: 8 },
  input: {
    backgroundColor: colors.bgDeep,
    color: colors.text,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: colors.feltEdge,
  },
  chips: { flexDirection: 'row', gap: 10 },
  chip: {
    flex: 1,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.bgDeep,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.feltEdge,
  },
  chipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.text, fontWeight: '800', fontSize: 16 },
  chipTextOn: { color: '#2A1A00' },
  hint: { color: colors.textDim, marginTop: 8, fontSize: 12 },
  buttons: { width: '100%', maxWidth: 420, marginTop: 22, gap: 12 },
  row: { flexDirection: 'row', gap: 12 },
});

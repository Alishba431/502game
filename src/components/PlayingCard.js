// PlayingCard.js — draws one card (face up or face down) using plain Views and Text.
// Animations (react-native-reanimated):
//  - the card springs up when it is playable, and is dimmed when it is not
//  - it shakes when the player taps a card that cannot be played
import { forwardRef, useEffect, useImperativeHandle } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SUIT_SYMBOL, isRedSuit } from '../game/deck';
import { colors, radius } from '../theme';

const SIZES = {
  sm: { w: 44, h: 62, rank: 14, suit: 18 },
  md: { w: 64, h: 92, rank: 18, suit: 30 },
  lg: { w: 84, h: 120, rank: 22, suit: 42 },
};

const PlayingCard = forwardRef(function PlayingCard(
  { card, faceDown = false, size = 'md', playable = false, dimmed = false, onPress, style },
  ref
) {
  const s = SIZES[size];
  const lift = useSharedValue(0);
  const shakeX = useSharedValue(0);

  useEffect(() => {
    lift.value = withSpring(playable ? -12 : 0, { damping: 12, stiffness: 180 });
  }, [playable, lift]);

  // Parent can call ref.current.shake() to signal an invalid move.
  useImperativeHandle(ref, () => ({
    shake() {
      shakeX.value = withSequence(
        withTiming(-8, { duration: 50 }),
        withTiming(8, { duration: 50 }),
        withTiming(-6, { duration: 50 }),
        withTiming(6, { duration: 50 }),
        withTiming(0, { duration: 50 })
      );
    },
  }));

  const animated = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.value }, { translateX: shakeX.value }],
  }));

  const body = faceDown ? (
    <View style={[styles.card, styles.back, { width: s.w, height: s.h }]}>
      <View style={styles.backInner}>
        <Text style={[styles.backText, { fontSize: s.suit * 0.6 }]}>502</Text>
      </View>
    </View>
  ) : (
    <View
      style={[
        styles.card,
        { width: s.w, height: s.h },
        playable && styles.playable,
        dimmed && styles.dimmed,
      ]}
    >
      <Text style={[styles.rank, { fontSize: s.rank, color: suitColor(card.suit) }]}>{card.rank}</Text>
      <Text style={[styles.centerSuit, { fontSize: s.suit, color: suitColor(card.suit) }]}>
        {SUIT_SYMBOL[card.suit]}
      </Text>
      <Text style={[styles.rankBottom, { fontSize: s.rank * 0.8, color: suitColor(card.suit) }]}>
        {SUIT_SYMBOL[card.suit]}
      </Text>
    </View>
  );

  return (
    <Animated.View style={[animated, style]}>
      {onPress ? (
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={faceDown ? 'Face-down card' : `${card.rank} of ${card.suit}`}
          hitSlop={4}
        >
          {body}
        </Pressable>
      ) : (
        body
      )}
    </Animated.View>
  );
});

export default PlayingCard;

const suitColor = (suit) => (isRedSuit(suit) ? colors.red : colors.black);

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.cardEdge,
    padding: 5,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  playable: { borderColor: colors.mint, borderWidth: 2.5 },
  dimmed: { opacity: 0.45 },
  rank: { fontWeight: '900' },
  centerSuit: { textAlign: 'center', fontWeight: '700' },
  rankBottom: { alignSelf: 'flex-end', fontWeight: '800' },
  back: { backgroundColor: colors.back1, borderColor: colors.back2, padding: 4 },
  backInner: {
    flex: 1,
    borderRadius: radius.sm - 3,
    borderWidth: 1.5,
    borderColor: colors.back2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { color: '#E9E1FF', fontWeight: '900' },
});

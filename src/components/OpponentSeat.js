// OpponentSeat.js — one bot at the top of the table: avatar, card count and
// a progress bar showing how close they are to 502. The active player's seat glows.
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  cancelAnimation,
} from 'react-native-reanimated';
import { ELIMINATION_SCORE } from '../game/engine';
import { colors, radius } from '../theme';

const AVATAR_COLORS = ['#FF8C61', '#5EE6C0', '#8D72E1', '#F7C948', '#4EA8DE'];

export default function OpponentSeat({ player, index, isTurn }) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (isTurn) {
      pulse.value = withRepeat(withSequence(withTiming(1.08, { duration: 450 }), withTiming(1, { duration: 450 })), -1);
    } else {
      cancelAnimation(pulse);
      pulse.value = withTiming(1);
    }
  }, [isTurn, pulse]);

  const avatarStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const progress = Math.min(1, player.total / ELIMINATION_SCORE);

  return (
    <View style={[styles.seat, isTurn && styles.seatActive, player.eliminated && styles.out]}>
      <Animated.View style={[styles.avatar, { backgroundColor: AVATAR_COLORS[index % 5] }, avatarStyle]}>
        <Text style={styles.avatarText}>{player.name[0]}</Text>
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{player.hand.length}</Text>
        </View>
      </Animated.View>
      <Text style={styles.name} numberOfLines={1}>
        {player.name}
      </Text>
      {player.eliminated ? (
        <Text style={styles.outText}>OUT</Text>
      ) : (
        <>
          <View style={styles.bar}>
            <View
              style={[
                styles.barFill,
                { width: `${progress * 100}%`, backgroundColor: progress > 0.75 ? colors.danger : colors.mint },
              ]}
            />
          </View>
          <Text style={styles.score}>{player.total}</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  seat: {
    width: 74,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: radius.md,
    backgroundColor: colors.panel,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  seatActive: { borderColor: colors.accent },
  out: { opacity: 0.4 },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 20, fontWeight: '900', color: '#1D2B36' },
  countBadge: {
    position: 'absolute',
    right: -8,
    bottom: -4,
    backgroundColor: colors.bgDeep,
    borderRadius: 10,
    minWidth: 20,
    paddingHorizontal: 4,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.accent,
  },
  countText: { color: colors.text, fontSize: 11, fontWeight: '800' },
  name: { color: colors.text, fontSize: 12, fontWeight: '700', marginTop: 6, maxWidth: 68 },
  bar: { width: 56, height: 5, borderRadius: 3, backgroundColor: colors.bgDeep, marginTop: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3 },
  score: { color: colors.textDim, fontSize: 11, fontWeight: '700', marginTop: 2 },
  outText: { color: colors.danger, fontWeight: '900', fontSize: 12, marginTop: 6 },
});

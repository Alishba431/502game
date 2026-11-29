// GameButton.js — reusable button with a press "squish" animation.
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { colors, radius } from '../theme';

const VARIANTS = {
  primary: { bg: colors.accent, fg: '#2A1A00' },
  secondary: { bg: colors.panelLight, fg: colors.text },
  danger: { bg: colors.danger, fg: '#2B0000' },
  ghost: { bg: 'transparent', fg: colors.text },
};

export default function GameButton({ title, onPress, variant = 'primary', disabled = false, small = false, style }) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const v = VARIANTS[variant];

  return (
    <Animated.View style={[animated, style]}>
      <Pressable
        onPress={onPress}
        disabled={disabled}
        onPressIn={() => scale.set(withSpring(0.94))}
        onPressOut={() => scale.set(withSpring(1))}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        style={[
          styles.btn,
          small && styles.small,
          { backgroundColor: v.bg },
          variant === 'ghost' && styles.ghost,
          disabled && styles.disabled,
        ]}
      >
        <Text style={[styles.text, small && styles.smallText, { color: v.fg }]}>{title}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48, // comfortable touch target
  },
  small: { paddingVertical: 8, paddingHorizontal: 14, minHeight: 38 },
  ghost: { borderWidth: 1.5, borderColor: colors.feltEdge },
  disabled: { opacity: 0.4 },
  text: { fontSize: 16, fontWeight: '800', letterSpacing: 0.3 },
  smallText: { fontSize: 13 },
});

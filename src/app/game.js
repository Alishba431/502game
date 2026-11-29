// game.js — the table: opponents at the top, piles in the middle, your hand at the bottom.
// All rules live in src/game/engine.js; this screen only displays state and sends moves.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View, Pressable, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { useGoHome } from '../hooks/useGoHome';
import Animated, { FadeIn, FadeInUp, FadeOut, ZoomIn, LinearTransition } from 'react-native-reanimated';
import { useGame502 } from '../hooks/useGame502';
import { canPlayCard, isHumanTurn, topCard, ELIMINATION_SCORE } from '../game/engine';
import { SUIT_NAME, SUIT_SYMBOL, isRedSuit, sortHand } from '../game/deck';
import PlayingCard from '../components/PlayingCard';
import OpponentSeat from '../components/OpponentSeat';
import SuitPicker from '../components/SuitPicker';
import RoundSummary from '../components/RoundSummary';
import GameButton from '../components/GameButton';
import { colors, radius } from '../theme';

// Small yes/no dialog used for "Quit" and "Restart".
function ConfirmDialog({ visible, title, body, confirmText, onConfirm, onCancel }) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <Animated.View entering={ZoomIn} style={styles.dialog}>
          <Text style={styles.dialogTitle}>{title}</Text>
          <Text style={styles.dialogBody}>{body}</Text>
          <View style={styles.dialogRow}>
            <GameButton title="Cancel" variant="ghost" small onPress={onCancel} style={{ flex: 1 }} />
            <GameButton title={confirmText} variant="danger" small onPress={onConfirm} style={{ flex: 1 }} />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

export default function GameScreen() {
  const goHome = useGoHome();
  const params = useLocalSearchParams();
  // Never trust route params: clamp the bot count and default the name.
  const botCount = Math.min(5, Math.max(1, parseInt(params.bots, 10) || 3));
  const playerName = (typeof params.name === 'string' && params.name.trim()) || 'You';

  const { state, message, saveStatus, humanMove, startNextRound, restart, finishWithBots, clearMessage } = useGame502({
    playerName,
    botCount,
  });
  const { width } = useWindowDimensions();
  const [jackToPlay, setJackToPlay] = useState(null); // card id waiting for a suit choice
  const [sorted, setSorted] = useState(true);
  const [confirm, setConfirm] = useState(null); // 'quit' | 'restart' | null
  const cardRefs = useRef({});

  const me = state.players[0];
  const myTurn = isHumanTurn(state);
  const top = topCard(state);
  const current = state.players[state.current];
  const hand = useMemo(() => (sorted ? sortHand(me.hand) : me.hand), [sorted, me.hand]);
  const playableIds = useMemo(
    () => new Set(myTurn ? me.hand.filter((c) => canPlayCard(state, c)).map((c) => c.id) : []),
    [myTurn, me.hand, state]
  );
  const cardSize = width < 360 ? 'sm' : 'md';

  // Auto-hide toast messages.
  useEffect(() => {
    if (!message) return undefined;
    const t = setTimeout(clearMessage, 2600);
    return () => clearTimeout(t);
  }, [message]); // eslint-disable-line react-hooks/exhaustive-deps

  const onCardPress = (card) => {
    const shake = () => cardRefs.current[card.id]?.shake();
    if (!myTurn) {
      shake();
      humanMove({ type: 'play', cardId: card.id }); // engine replies "Wait for your turn."
      return;
    }
    if (!playableIds.has(card.id)) {
      shake();
      humanMove({ type: 'play', cardId: card.id }); // engine explains why it is not allowed
      return;
    }
    // A Jack needs a suit — unless it is our last card (the round ends anyway).
    if (card.rank === 'J' && me.hand.length > 1) {
      setJackToPlay(card.id);
      return;
    }
    humanMove({ type: 'play', cardId: card.id });
  };

  const pickSuit = (suit) => {
    const id = jackToPlay;
    setJackToPlay(null);
    if (id) humanMove({ type: 'play', cardId: id, suit });
  };

  // ---- status line ---------------------------------------------------------
  let status;
  if (state.phase !== 'playing') status = 'Round finished';
  else if (myTurn) {
    if (state.pending?.type === 'two') status = `Play a 2 or take ${state.pending.count} cards`;
    else if (state.pending?.type === 'ace') status = 'Play an Ace or take 5 cards';
    else if (state.pending?.type === 'skip') status = 'Play an 8 or accept the skip';
    else status = playableIds.size ? 'Your turn — tap a glowing card or draw' : 'No match — draw a card';
  } else status = `${current.name} is thinking…`;

  const pendingText =
    state.pending?.type === 'two'
      ? `+${state.pending.count} DRAW`
      : state.pending?.type === 'ace'
        ? '+5 DRAW (A♠)'
        : state.pending?.type === 'skip'
          ? 'SKIP'
          : null;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {/* ---- top bar ---- */}
      <View style={styles.topBar}>
        <GameButton title="✕ Quit" variant="ghost" small onPress={() => setConfirm('quit')} />
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.round}>Round {state.round}</Text>
          <Text style={styles.limit}>Out at {ELIMINATION_SCORE}</Text>
        </View>
        <GameButton title="↻ Restart" variant="ghost" small onPress={() => setConfirm('restart')} />
      </View>

      {/* ---- opponents ---- */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.opponentsScroll}
        contentContainerStyle={styles.opponents}
      >
        {state.players.slice(1).map((p, i) => (
          <OpponentSeat key={p.id} player={p} index={i} isTurn={state.phase === 'playing' && state.current === i + 1} />
        ))}
      </ScrollView>

      {/* ---- table ---- */}
      <View style={styles.table}>
        <View style={styles.piles}>
          <Pressable
            onPress={() => humanMove({ type: state.pending ? 'accept' : 'draw' })}
            disabled={!myTurn}
            accessibilityRole="button"
            accessibilityLabel="Draw pile"
            style={styles.pileWrap}
          >
            <View>
              <PlayingCard faceDown size="lg" style={styles.pileShadow} />
              <PlayingCard faceDown size="lg" style={styles.pileTop} />
            </View>
            <Text style={styles.pileLabel}>{state.drawPile.length} left</Text>
          </Pressable>

          <View style={styles.pileWrap}>
            {/* key = card id, so each new top card re-mounts and plays its entering animation */}
            <Animated.View key={top.id + state.discardPile.length} entering={ZoomIn.springify().damping(13)}>
              <PlayingCard card={top} size="lg" />
            </Animated.View>
            <Text style={styles.pileLabel}>Discard</Text>
          </View>
        </View>

        <View style={styles.badges}>
          {state.activeSuit ? (
            <Animated.View entering={FadeIn} style={styles.suitBadge}>
              <Text style={styles.badgeText}>Suit: </Text>
              <Text style={[styles.badgeSuit, { color: isRedSuit(state.activeSuit) ? '#FF8A8A' : colors.text }]}>
                {SUIT_SYMBOL[state.activeSuit]} {SUIT_NAME[state.activeSuit]}
              </Text>
            </Animated.View>
          ) : null}
          {pendingText ? (
            <Animated.View entering={ZoomIn} style={styles.pendingBadge}>
              <Text style={styles.pendingText}>{pendingText}</Text>
            </Animated.View>
          ) : null}
        </View>

        <View style={styles.logBox}>
          {state.log.slice(0, 2).map((l, i) => (
            <Animated.Text key={l.id} entering={FadeInUp} style={[styles.log, i > 0 && { opacity: 0.55 }]} numberOfLines={1}>
              {l.text}
            </Animated.Text>
          ))}
        </View>
      </View>

      {/* ---- status + actions ---- */}
      <View style={styles.statusRow}>
        <Text style={[styles.status, myTurn && { color: colors.accent }]}>{status}</Text>
      </View>
      <View style={styles.actions}>
        {state.pending ? (
          <GameButton
            title={state.pending.type === 'skip' ? 'Accept skip' : `Take ${state.pending.count} cards`}
            variant="danger"
            disabled={!myTurn}
            onPress={() => humanMove({ type: 'accept' })}
            style={{ flex: 1 }}
          />
        ) : (
          <GameButton title="Draw a card" disabled={!myTurn} onPress={() => humanMove({ type: 'draw' })} style={{ flex: 1 }} />
        )}
        <GameButton title={sorted ? 'Sorted' : 'Sort'} variant="secondary" small onPress={() => setSorted((s) => !s)} />
      </View>

      {/* ---- your hand ---- */}
      <View style={styles.handHeader}>
        <Text style={styles.handTitle}>
          {me.name} · {me.hand.length} cards
        </Text>
        <Text style={styles.handScore}>Score {me.total}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.handScroll} contentContainerStyle={styles.hand}>
        {hand.map((card) => (
          <Animated.View key={card.id} entering={FadeInUp.springify()} exiting={FadeOut} layout={LinearTransition}>
            <PlayingCard
              ref={(r) => (cardRefs.current[card.id] = r)}
              card={card}
              size={cardSize}
              playable={playableIds.has(card.id)}
              dimmed={myTurn && !playableIds.has(card.id)}
              onPress={() => onCardPress(card)}
            />
          </Animated.View>
        ))}
      </ScrollView>

      {/* ---- toast ---- */}
      {message ? (
        <Animated.View
          key={message.id}
          entering={FadeInUp}
          exiting={FadeOut}
          style={[styles.toast, message.kind === 'error' && styles.toastError, message.kind === 'warn' && styles.toastWarn]}
          pointerEvents="none"
        >
          <Text style={styles.toastText}>{message.text}</Text>
        </Animated.View>
      ) : null}

      <SuitPicker visible={jackToPlay !== null} onPick={pickSuit} onCancel={() => setJackToPlay(null)} />

      <RoundSummary
        state={state}
        saveStatus={saveStatus}
        onNextRound={startNextRound}
        onPlayAgain={restart}
        onFinishWithBots={finishWithBots}
        onHome={() => goHome()}
      />

      <ConfirmDialog
        visible={confirm === 'quit'}
        title="Leave the table?"
        body="This game will not be saved to your history."
        confirmText="Quit"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null);
          goHome();
        }}
      />
      <ConfirmDialog
        visible={confirm === 'restart'}
        title="Restart the game?"
        body="Scores go back to 0 and new cards are dealt."
        confirmText="Restart"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null);
          restart();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingTop: 6 },
  round: { color: colors.text, fontWeight: '900', fontSize: 18 },
  limit: { color: colors.textDim, fontSize: 11, fontWeight: '700' },
  opponentsScroll: { flexGrow: 0, flexShrink: 0 },
  opponents: { gap: 8, paddingHorizontal: 12, paddingVertical: 10, flexGrow: 1, justifyContent: 'center', alignItems: 'flex-start' },
  table: {
    flex: 1,
    marginHorizontal: 12,
    borderRadius: 70,
    backgroundColor: colors.felt,
    borderWidth: 6,
    borderColor: colors.feltEdge,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    minHeight: 220,
  },
  piles: { flexDirection: 'row', gap: 34, alignItems: 'center' },
  pileWrap: { alignItems: 'center' },
  pileShadow: { position: 'absolute', top: 4, left: 4 },
  pileTop: {},
  pileLabel: { color: colors.textDim, fontSize: 12, fontWeight: '700', marginTop: 6 },
  badges: { flexDirection: 'row', gap: 8, marginTop: 10, minHeight: 30 },
  suitBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bgDeep, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 5 },
  badgeText: { color: colors.textDim, fontWeight: '700' },
  badgeSuit: { fontWeight: '900' },
  pendingBadge: { backgroundColor: colors.danger, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 5 },
  pendingText: { color: '#2B0000', fontWeight: '900' },
  logBox: { marginTop: 6, paddingHorizontal: 24, alignItems: 'center', minHeight: 36 },
  log: { color: colors.text, fontSize: 12, fontWeight: '600', textAlign: 'center' },
  statusRow: { paddingHorizontal: 16, paddingTop: 10 },
  status: { color: colors.textDim, fontWeight: '800', textAlign: 'center', fontSize: 15 },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 10, alignItems: 'center' },
  handHeader: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 12 },
  handTitle: { color: colors.text, fontWeight: '800' },
  handScore: { color: colors.accent, fontWeight: '800' },
  handScroll: { flexGrow: 0, flexShrink: 0 },
  hand: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 14, gap: 6 },
  toast: {
    position: 'absolute',
    top: 200,
    alignSelf: 'center',
    maxWidth: '90%',
    backgroundColor: colors.panelLight,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.feltEdge,
  },
  toastError: { backgroundColor: '#5A1E28', borderColor: colors.danger },
  toastWarn: { backgroundColor: '#5A3B10', borderColor: colors.accent },
  toastText: { color: colors.text, fontWeight: '700', textAlign: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: { backgroundColor: colors.panel, borderRadius: radius.lg, padding: 20, width: '100%', maxWidth: 360 },
  dialogTitle: { color: colors.text, fontSize: 20, fontWeight: '900' },
  dialogBody: { color: colors.textDim, marginTop: 6, marginBottom: 18 },
  dialogRow: { flexDirection: 'row', gap: 10 },
});

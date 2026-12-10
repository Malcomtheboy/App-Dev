import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, Animated, Easing, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { adhkar, type DhikrCategory } from '@/data/adhkar';
import { useAdhkarProgress } from '@/hooks/use-adhkar-progress';
import { useTheme } from '@/theme/theme-context';

const categories: DhikrCategory[] = ['Morning', 'Evening', 'After prayer', 'Any time'];

export default function AdhkarScreen() {
  const { colors } = useTheme();
  const { progress, ready, offline, error, saveCount } = useAdhkarProgress();
  const [category, setCategory] = useState<(typeof categories)[number]>('Any time');
  const [selectedId, setSelectedId] = useState('free-tasbih');
  const selected = adhkar.find(item => item.id === selectedId) ?? adhkar[0];
  const count = progress[selected.id]?.count ?? 0;
  const latestCount = useRef({ id: selected.id, count });
  const [reduceMotion, setReduceMotion] = useState(true);
  if (latestCount.current.id !== selected.id) latestCount.current = { id: selected.id, count };
  else if (latestCount.current.count !== count) latestCount.current.count = count;
  const visible = useMemo(() => adhkar.filter(item => item.category === category), [category]);
  const beadCount = Math.min(selected.target, 33);
  const beadProgress = count === 0 ? 0 : ((count - 1) % beadCount) + 1;
  const beadScale = useRef(new Animated.Value(0.86 + 0.27 * beadProgress / beadCount)).current;
  const previousBeadProgress = useRef(beadProgress);
  const encouragement = count >= selected.target
    ? 'MashaAllah, you reached your goal. Keep going if it feels right.'
    : count >= selected.target * 0.8
      ? 'You’re nearly there. Keep going, one bead at a time.'
      : count >= selected.target * 0.5
        ? 'You’re halfway there. Keep going at your own pace.'
        : count >= selected.target * 0.25
          ? 'You’re finding your rhythm. Keep going gently.'
          : 'One bead, one remembrance. No rush.';
  const halfwayEncouragement = count >= selected.target * 0.5 && count < selected.target * 0.8
    ? 'You’ve made it halfway. Take a breath and keep going whenever you’re ready.'
    : null;
  const sequenceIndex = visible.findIndex(item => item.id === selected.id);
  const nextDhikr = visible[sequenceIndex + 1];

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(reduced => { if (mounted) setReduceMotion(reduced); }).catch(() => {});
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => { mounted = false; listener.remove(); };
  }, []);

  useEffect(() => {
    const previous = previousBeadProgress.current;
    previousBeadProgress.current = beadProgress;
    beadScale.stopAnimation();
    if (reduceMotion) {
      beadScale.setValue(0.86);
      return;
    }
    if (beadProgress === beadCount && previous !== beadCount) {
      Animated.sequence([
        Animated.timing(beadScale, { toValue: 1.2, duration: 130, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }),
        Animated.spring(beadScale, { toValue: 0.86, speed: 18, bounciness: 11, useNativeDriver: true }),
      ]).start();
      return;
    }
    const nextScale = 0.86 + (0.27 * beadProgress) / beadCount;
    Animated.spring(beadScale, { toValue: nextScale, speed: 20, bounciness: 3, useNativeDriver: true }).start();
  }, [beadCount, beadProgress, beadScale, reduceMotion]);

  const changeCount = (delta: number) => {
    if (!ready) return;
    const next = Math.max(0, latestCount.current.count + delta);
    latestCount.current.count = next;
    void saveCount(selected.id, next).catch(() => Alert.alert('Dhikr not saved', 'Check your connection and try again.'));
  };
  const openSource = () => {
    if (!selected.url) return;
    void Linking.openURL(selected.url).catch(() => Alert.alert('Could not open the source', 'Check your connection and try again.'));
  };
  const countTap = () => changeCount(1);
  const selectCategory = (item: DhikrCategory) => {
    setCategory(item);
    const first = adhkar.find(dhikr => dhikr.category === item);
    if (first) setSelectedId(first.id);
  };

  return <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]} edges={['top']}>
    <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <View style={s.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={[s.back, { backgroundColor: colors.surface, borderColor: colors.border }]}><Ionicons name="arrow-back" size={20} color={colors.textPrimary} /></TouchableOpacity>
        <View style={s.flex}><Text accessibilityRole="header" style={[s.heading, { color: colors.textPrimary }]}>Adhkar</Text><Text style={[s.subheading, { color: colors.textSecondary }]}>A moment for dhikr, whenever you’re ready.</Text></View>
      </View>

      <View style={[s.hero, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[s.eyebrow, { color: colors.accent }]}>{selected.id === 'free-tasbih' ? 'A MOMENT FOR DHIKR' : 'YOUR TASBIH'}</Text>
        {selected.arabic ? <Text style={[s.arabic, { color: colors.textPrimary }]}>{selected.arabic}</Text> : <View style={s.openTasbihCopy}><Text style={[s.translit, { color: colors.accent }]}>Count any dhikr you like</Text><Text style={[s.meaning, { color: colors.textSecondary }]}>Bring a phrase to mind and tap one bead for each remembrance.</Text></View>}
        {selected.transliteration && <Text style={[s.translit, { color: colors.accent }]}>{selected.transliteration}</Text>}
        {selected.meaning && <Text style={[s.meaning, { color: colors.textSecondary }]}>{selected.meaning}</Text>}
        {selected.source && <TouchableOpacity accessibilityRole="link" onPress={openSource} style={s.source}><Text style={[s.sourceText, { color: colors.textTertiary }]}>{selected.source}</Text><Ionicons name="open-outline" size={14} color={colors.textTertiary} /></TouchableOpacity>}
        <View style={s.tasbihStage}>
          <View pointerEvents="none" style={[s.beadTrack, { borderColor: colors.border }]} />
          {Array.from({ length: beadCount }, (_, index) => {
            const angle = (Math.PI * 2 * index / beadCount) - Math.PI / 2;
            const radius = 105;
            const active = index < beadProgress;
            return <View key={index} style={[
              s.bead,
              { left: 119 + Math.cos(angle) * radius - 5, top: 119 + Math.sin(angle) * radius - 5, backgroundColor: active ? colors.accent : colors.accentTint, borderColor: active ? colors.accent : colors.border },
              index === 0 && s.startBead,
            ]} />;
          })}
          <Animated.View style={{ transform: [{ scale: beadScale }] }}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Count ${selected.transliteration ?? 'your chosen dhikr'}; ${count} of ${selected.target}`} accessibilityHint="Tap the tasbih bead to count one remembrance" disabled={!ready} onPress={countTap} activeOpacity={1} style={[s.counter, { backgroundColor: colors.accent, opacity: ready ? 1 : 0.55 }]}>
              <Text style={s.count}>{count}</Text><Text style={s.target}>of {selected.target}</Text><Text style={s.tap}>TAP TO REMEMBER</Text>
            </TouchableOpacity>
          </Animated.View>
          <Text style={[s.startMarker, { color: colors.textTertiary }]}>START</Text>
        </View>
        <View style={[s.progressTrack, { backgroundColor: colors.accentTint }]}><View style={[s.progressFill, { backgroundColor: colors.accent, width: `${Math.min(100, count / selected.target * 100)}%` }]} /></View>
        <Text style={[s.beadHint, { color: colors.textPrimary }]}>{encouragement}</Text>
        {halfwayEncouragement && <Text style={[s.halfwayHint, { color: colors.textSecondary }]}>{halfwayEncouragement}</Text>}
        <View style={s.actions}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Reset count" disabled={!ready || count === 0} onPress={() => Alert.alert('Reset this count?', 'Your saved count for this dhikr will return to zero.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Reset', style: 'destructive', onPress: () => { latestCount.current.count = 0; void saveCount(selected.id, 0).catch(() => Alert.alert('Dhikr not saved', 'Check your connection and try again.')); } }])} style={[s.reset, { backgroundColor: colors.surface, borderColor: colors.border, opacity: count === 0 ? 0.45 : 1 }]}><Ionicons name="refresh-outline" size={17} color={colors.textSecondary} /><Text style={[s.controlText, { color: colors.textSecondary }]}>Reset</Text></TouchableOpacity>
          {count >= selected.target && nextDhikr && <TouchableOpacity accessibilityRole="button" onPress={() => setSelectedId(nextDhikr.id)} style={[s.nextButton, { backgroundColor: colors.accent }]}><Text style={[s.controlText, { color: colors.accentOn }]}>Next dhikr</Text><Ionicons name="arrow-forward" size={16} color={colors.accentOn} /></TouchableOpacity>}
        </View>
      </View>

      {error && <Text accessibilityRole="alert" style={[s.notice, { color: colors.negative }]}>{error}</Text>}
      {offline && <Text style={[s.notice, { color: colors.textSecondary }]}>Offline: progress will sync when you reconnect.</Text>}
      <Text style={[s.sectionTitle, { color: colors.textPrimary }]}>Choose your moment</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>{categories.map(item => <TouchableOpacity key={item} accessibilityRole="button" accessibilityState={{ selected: category === item }} onPress={() => selectCategory(item)} style={[s.filter, { backgroundColor: category === item ? colors.accent : colors.surface, borderColor: category === item ? colors.accent : colors.border }]}><Text style={[s.filterText, { color: category === item ? colors.accentOn : colors.textSecondary }]}>{item}</Text></TouchableOpacity>)}</ScrollView>
      {visible.map(item => {
        const active = item.id === selected.id;
        const itemCount = progress[item.id]?.count ?? 0;
        return <TouchableOpacity key={item.id} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => setSelectedId(item.id)} style={[s.row, { backgroundColor: colors.surface, borderColor: active ? colors.accent : colors.border }]}>
          <View style={[s.rowIcon, { backgroundColor: colors.accentTint }]}><Ionicons name={active ? 'checkmark' : 'sparkles-outline'} size={18} color={colors.accent} /></View>
          <View style={s.flex}><Text style={[s.rowTitle, { color: colors.textPrimary }]}>{item.title}</Text><Text style={[s.rowSub, { color: colors.textSecondary }]}>{item.category} · {itemCount}/{item.target}</Text></View>
          <Ionicons name="chevron-forward" size={17} color={colors.textTertiary} />
        </TouchableOpacity>;
      })}
      <Text style={[s.footer, { color: colors.textTertiary }]}>Your counts are saved to your Rihla account. The counter is a personal aid; you can continue beyond the suggested count.</Text>
    </ScrollView>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  safe: { flex: 1 }, content: { padding: 18, paddingBottom: 48, maxWidth: 600, width: '100%', alignSelf: 'center' }, header: { flexDirection: 'row', alignItems: 'center', gap: 13, marginBottom: 20 }, back: { height: 42, width: 42, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, flex: { flex: 1 }, heading: { fontSize: 23, fontWeight: '800' }, subheading: { fontSize: 12, marginTop: 3 }, hero: { borderRadius: 24, padding: 20, borderWidth: 1, alignItems: 'center' }, eyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1.5 }, arabic: { fontSize: 35, lineHeight: 60, textAlign: 'center', marginTop: 16 }, openTasbihCopy: { alignItems: 'center', marginTop: 16 }, translit: { fontSize: 17, fontWeight: '700', marginTop: 5 }, meaning: { fontSize: 13, textAlign: 'center', marginTop: 7 }, source: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 }, sourceText: { fontSize: 10 }, tasbihStage: { width: 238, height: 238, marginTop: 14, alignItems: 'center', justifyContent: 'center' }, beadTrack: { position: 'absolute', width: 212, height: 212, borderRadius: 106, borderWidth: 1 }, bead: { position: 'absolute', width: 10, height: 10, borderRadius: 5, borderWidth: 1 }, startBead: { width: 13, height: 13, borderRadius: 7, borderWidth: 2, marginLeft: -1.5, marginTop: -1.5 }, counter: { width: 158, height: 158, borderRadius: 79, alignItems: 'center', justifyContent: 'center', borderWidth: 7, borderColor: 'rgba(255,255,255,0.2)', shadowColor: '#0B5C3F', shadowOpacity: 0.3, shadowRadius: 18, shadowOffset: { width: 0, height: 9 }, elevation: 8 }, count: { color: '#FFF', fontSize: 46, fontWeight: '800', lineHeight: 52 }, target: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '600' }, tap: { color: '#FFF', fontSize: 9, letterSpacing: 1.3, fontWeight: '800', marginTop: 9 }, startMarker: { position: 'absolute', top: -2, alignSelf: 'center', fontSize: 8, fontWeight: '800', letterSpacing: 1.1 }, progressTrack: { width: '100%', height: 5, borderRadius: 4, overflow: 'hidden', marginTop: 12 }, progressFill: { height: '100%', borderRadius: 4 }, beadHint: { fontSize: 15, fontWeight: '700', lineHeight: 21, textAlign: 'center', maxWidth: 340, marginTop: 12 }, halfwayHint: { fontSize: 13, lineHeight: 19, textAlign: 'center', maxWidth: 340, marginTop: 5 }, actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 13 }, reset: { minWidth: 110, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 14, borderWidth: 1 }, nextButton: { minWidth: 130, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 14 }, controlText: { fontSize: 12, fontWeight: '700' }, notice: { fontSize: 12, lineHeight: 18, marginTop: 12 }, sectionTitle: { fontSize: 18, fontWeight: '700', marginTop: 26 }, filters: { gap: 8, paddingVertical: 12 }, filter: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 9 }, filterText: { fontSize: 11, fontWeight: '700' }, row: { flexDirection: 'row', alignItems: 'center', gap: 11, borderWidth: 1, borderRadius: 17, padding: 13, marginBottom: 9 }, rowIcon: { width: 39, height: 39, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }, rowTitle: { fontSize: 13, fontWeight: '700' }, rowSub: { fontSize: 10, marginTop: 4 }, footer: { fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 14 },
});

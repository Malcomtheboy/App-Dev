import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, Animated, Easing, Linking, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { faithSteps } from '@/data/faith-guide';
import { useTheme } from '@/theme/theme-context';

export function FaithGuide({ welcomeStyle = false }: { welcomeStyle?: boolean }) {
  const { colors: theme, isDark } = useTheme();
  const colors = welcomeStyle ? { ...theme, background: isDark ? '#063127' : '#F5FBF7', surface: isDark ? '#103D2E' : '#F5FBF7', border: isDark ? 'rgba(255,255,255,0.25)' : 'rgba(11,92,63,0.17)', textPrimary: isDark ? '#FFFFFF' : '#123D2D', textSecondary: isDark ? '#E2F0E7' : '#456B59', accent: isDark ? '#D6EBDC' : '#0B5C3F', accentOn: isDark ? '#063127' : '#FFFFFF', accentTint: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.72)' } : theme;
  const [index, setIndex] = useState(0);
  const [explanationOpen, setExplanationOpen] = useState(false);
  const [sceneOpacity] = useState(() => new Animated.Value(1));
  const [sceneOffset] = useState(() => new Animated.Value(0));
  const [transitioning, setTransitioning] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(true);
  const moving = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (mounted.current) setReduceMotion(value); }).catch(() => {});
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => { mounted.current = false; listener.remove(); sceneOpacity.stopAnimation(); sceneOffset.stopAnimation(); };
  }, [sceneOffset, sceneOpacity]);
  const moveTo = (next: number) => {
    if (moving.current || next < 0 || next >= faithSteps.length) return;
    if (reduceMotion) { setIndex(next); return; }
    moving.current = true;
    setTransitioning(true);
    const direction = next > index ? 1 : -1;
    Animated.parallel([
      Animated.timing(sceneOpacity, { toValue: 0, duration: 220, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.timing(sceneOffset, { toValue: -direction * 18, duration: 220, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (!finished || !mounted.current) return;
      setIndex(next);
      sceneOffset.setValue(direction * 18);
      Animated.parallel([
        Animated.timing(sceneOpacity, { toValue: 1, duration: 430, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(sceneOffset, { toValue: 0, duration: 430, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start(() => { if (mounted.current) { moving.current = false; setTransitioning(false); } });
    });
  };
  const step = faithSteps[index];
  const openSource = () => void Linking.openURL(step.source.url).catch(() => Alert.alert('Could not open the source', 'Check your connection and try again.'));

  return (
    <View style={styles.card}>
      <View style={styles.top}><Text style={[styles.eyebrow, { color: colors.accent }]}>YOUR FIRST STEPS</Text><Text style={[styles.counter, { color: colors.textSecondary }]}>{index + 1} / {faithSteps.length}</Text></View>
      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: faithSteps.length, now: index + 1 }} style={[styles.track, { backgroundColor: colors.border }]}><View style={[styles.fill, { backgroundColor: colors.accent, width: `${((index + 1) / faithSteps.length) * 100}%` }]} /></View>
      <Animated.View style={[styles.stage, { opacity: sceneOpacity, transform: [{ translateX: sceneOffset }] }]}>
      <View style={[styles.icon, { backgroundColor: colors.accentTint }]}><Ionicons name={step.arabic ? 'chatbubble-outline' : step.title === 'What Muslims believe' ? 'book-outline' : step.title === 'Faith in practice' ? 'footsteps-outline' : 'sparkles-outline'} size={36} color={colors.accent} /></View>
      <Text style={[styles.subtitle, { color: colors.accent }]}>{step.subtitle}</Text>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>{step.title}</Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>{step.body}</Text>
      {step.arabic && <View style={[styles.recitation, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.arabic, { color: colors.textPrimary }]}>{step.arabic}</Text><Text style={[styles.transliteration, { color: colors.accent }]}>{step.transliteration}</Text><Text style={[styles.meaning, { color: colors.textSecondary }]}>{step.meaning}</Text></View>}
      <TouchableOpacity accessibilityRole="button" onPress={() => setExplanationOpen(true)} style={[styles.explain, { backgroundColor: colors.accentTint }]}><Ionicons name="information-circle-outline" size={19} color={colors.accent} /><Text style={[styles.explainText, { color: colors.accent }]}>What does {step.explanation.term} mean?</Text><Ionicons name="arrow-forward" size={15} color={colors.accent} /></TouchableOpacity>
      <TouchableOpacity accessibilityRole="link" onPress={openSource} style={styles.source}><Text style={[styles.sourceText, { color: colors.accent }]}>{step.source.label}</Text><Ionicons name="open-outline" size={14} color={colors.accent} /></TouchableOpacity>
      </Animated.View>
      <View style={styles.nav}>
        <TouchableOpacity disabled={index === 0 || transitioning} accessibilityRole="button" accessibilityState={{ disabled: index === 0 || transitioning }} onPress={() => moveTo(index - 1)} style={[styles.button, { borderColor: colors.border, opacity: index === 0 ? 0.4 : 1 }]}><Text style={[styles.buttonText, { color: colors.textPrimary }]}>Back</Text></TouchableOpacity>
        <TouchableOpacity disabled={transitioning} accessibilityState={{ disabled: transitioning }} accessibilityRole="button" onPress={() => moveTo(index === faithSteps.length - 1 ? 0 : index + 1)} style={[styles.button, { backgroundColor: welcomeStyle && isDark ? 'rgba(255,255,255,0.18)' : colors.accent, borderColor: welcomeStyle && isDark ? 'rgba(255,255,255,0.25)' : colors.accent }]}><Text style={[styles.buttonText, { color: welcomeStyle && isDark ? '#FFFFFF' : colors.accentOn }]}>{index === faithSteps.length - 1 ? 'Read again' : 'Continue'}</Text><Ionicons name={index === faithSteps.length - 1 ? 'refresh' : 'arrow-forward'} size={16} color={welcomeStyle && isDark ? '#FFFFFF' : colors.accentOn} /></TouchableOpacity>
      </View>
      {index === faithSteps.length - 1 && <Text style={[styles.finish, { color: colors.textSecondary }]}>When you’re ready, mark this topic as explored below.</Text>}
      <Modal transparent visible={explanationOpen} animationType="fade" onRequestClose={() => setExplanationOpen(false)}><View style={styles.overlay}><Pressable accessibilityRole="button" accessibilityLabel="Close explanation" style={StyleSheet.absoluteFill} onPress={() => setExplanationOpen(false)} /><View accessibilityViewIsModal style={[styles.popup, { backgroundColor: colors.surface }]}><View style={styles.top}><Text accessibilityRole="header" style={[styles.popupTitle, { color: colors.textPrimary }]}>{step.explanation.term}</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="Close explanation" onPress={() => setExplanationOpen(false)} style={styles.close}><Ionicons name="close" size={22} color={colors.textSecondary} /></TouchableOpacity></View><Text style={[styles.body, { color: colors.textSecondary }]}>{step.explanation.text}</Text><TouchableOpacity accessibilityRole="button" onPress={() => setExplanationOpen(false)} style={[styles.gotIt, { backgroundColor: colors.accent }]}><Text style={[styles.buttonText, { color: colors.accentOn }]}>Got it</Text></TouchableOpacity></View></View></Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, paddingHorizontal: 4, paddingTop: 14, paddingBottom: 8 }, top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1 }, counter: { fontSize: 11, fontWeight: '700' },
  track: { height: 5, borderRadius: 4, marginTop: 11, overflow: 'hidden' }, fill: { height: 5, borderRadius: 4 },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 32 },
  icon: { height: 104, width: 104, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  subtitle: { fontSize: 11, fontWeight: '700', marginTop: 4, textAlign: 'center', letterSpacing: 0.5 }, title: { fontSize: 30, fontWeight: '700', marginTop: 8, textAlign: 'center', letterSpacing: -0.6 }, body: { fontSize: 15, lineHeight: 24, marginTop: 14, textAlign: 'center', maxWidth: 420 },
  recitation: { width: '100%', borderWidth: 1, borderRadius: 18, padding: 18, marginTop: 20 }, arabic: { fontSize: 26, lineHeight: 46, textAlign: 'right' }, transliteration: { fontSize: 14, lineHeight: 22, fontWeight: '700', marginTop: 12 }, meaning: { fontSize: 13, lineHeight: 20, marginTop: 8 },
  explain: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 16, padding: 16, marginTop: 22 }, explainText: { fontSize: 13, fontWeight: '700', flex: 1 },
  source: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 13 }, sourceText: { fontSize: 11, flexShrink: 1 },
  nav: { flexDirection: 'row', gap: 9 }, button: { flex: 1, minHeight: 54, borderWidth: 1, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 }, buttonText: { fontSize: 14, fontWeight: '700' }, finish: { fontSize: 12, lineHeight: 18, marginTop: 12 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 24 }, popup: { width: '100%', maxWidth: 440, alignSelf: 'center', borderRadius: 22, padding: 20 }, popupTitle: { fontSize: 20, fontWeight: '700', flex: 1 }, close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, gotIt: { alignItems: 'center', borderRadius: 13, padding: 14, marginTop: 20 },
});

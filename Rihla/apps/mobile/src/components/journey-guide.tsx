import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, Animated, Easing, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { prayerSteps } from '@/data/prayer-guide';
import { type StartTopic } from '@/data/start-here';
import { useTheme } from '@/theme/theme-context';

type Scene = { title: string; body: string; arabic?: string; transliteration?: string; meaning?: string; detail?: string; action?: 'qibla' | 'fatihah'; sources: StartTopic['sources']; quran?: { surah: string; ayah: string } };

// Each introduction points to a passage in Rihla's Quran reader.
const prophetScenes: Scene[] = [
  { title: 'Guidance for humanity', body: 'Allah sent prophets and messengers to guide people. Their stories invite us to reflect on faith, patience, mercy and trust in Him.', quran: { surah: '4', ayah: '163' }, sources: [] },
  { title: 'One shared message', body: 'Across different communities and generations, the messengers called people to worship Allah alone. This is the heart of their shared message.', quran: { surah: '21', ayah: '25' }, sources: [] },
  { title: 'Adam', body: 'Allah taught Adam the names of things. His story reminds us of the knowledge Allah gives and the importance of turning back to Him.', quran: { surah: '2', ayah: '31' }, sources: [] },
  { title: 'Nuh · Noah', body: 'Allah sent Nuh to his people as a warner. His story is one of calling people to Allah with patience over many years.', quran: { surah: '71', ayah: '1' }, sources: [] },
  { title: 'Ibrahim · Abraham', body: 'Ibrahim called his people away from idols and towards worshipping Allah alone. His story invites us to reflect on faith and trust.', quran: { surah: '21', ayah: '51' }, sources: [] },
  { title: 'Musa · Moses', body: 'Allah spoke to Musa and sent him to Pharaoh. The Quran tells of his courage, his prayer for help and his journey with his people.', quran: { surah: '20', ayah: '11' }, sources: [] },
  { title: 'Isa · Jesus', body: 'Isa, son of Maryam, is honoured in Islam as a messenger of Allah. The Quran tells of his miraculous birth and his call to worship Allah.', quran: { surah: '19', ayah: '30' }, sources: [] },
  { title: 'Muhammad ﷺ', body: 'Muhammad ﷺ is the final prophet and messenger. Allah revealed the Quran to him as guidance for humanity, continuing the message of worshipping Allah alone.', quran: { surah: '33', ayah: '40' }, sources: [] },
  { title: 'Continue the journey', body: 'These are only a few of the prophets. Their stories unfold throughout the Quran. Choose a passage to read or listen, and explore at your own pace.', quran: { surah: '4', ayah: '163' }, sources: [] },
];

export function JourneyGuide({ topic, index, setIndex }: { topic: StartTopic; index: number; setIndex: (index: number) => void }) {
  const { isDark } = useTheme();
  const [transitioning, setTransitioning] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(true);
  const [opacity] = useState(() => new Animated.Value(1));
  const [offset] = useState(() => new Animated.Value(0));
  const moving = useRef(false);
  const mounted = useRef(true);
  const accent = isDark ? '#D6EBDC' : '#0B5C3F';
  const primary = isDark ? '#FFFFFF' : '#123D2D';
  const secondary = isDark ? '#E2F0E7' : '#456B59';
  const tint = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.72)';
  const border = isDark ? 'rgba(255,255,255,0.25)' : 'rgba(11,92,63,0.17)';
  const titles = topic.id === 'wudu' ? ['Hands, mouth and nose', 'Face and arms', 'Wipe your head', 'Wash your feet'] : ['The opening chapter', 'Praise and mercy', 'Worship and help', 'A prayer for guidance', 'Take your time'];
  const scenes: Scene[] = topic.id === 'prophets' ? prophetScenes : topic.id === 'prayer' ? prayerSteps.map(step => ({ title: step.title, body: step.description, arabic: step.arabic, transliteration: step.transliteration, meaning: step.meaning, detail: step.detail, action: step.action, sources: [step.source] })) : topic.steps.map((body, i) => ({ title: titles[i], body, action: topic.id === 'fatihah' ? 'fatihah' : undefined, sources: topic.id === 'fatihah' ? [] : topic.sources }));
  const scene = scenes[index];

  useEffect(() => {
    mounted.current = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (mounted.current) setReduceMotion(value); }).catch(() => {});
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => { mounted.current = false; listener.remove(); opacity.stopAnimation(); offset.stopAnimation(); };
  }, [offset, opacity]);
  const moveTo = (next: number) => {
    if (moving.current || next < 0 || next >= scenes.length) return;
    if (reduceMotion) { setIndex(next); return; }
    moving.current = true; setTransitioning(true);
    const direction = next > index ? 1 : -1;
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 220, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.timing(offset, { toValue: -direction * 18, duration: 220, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (!finished || !mounted.current) return;
      setIndex(next); offset.setValue(direction * 18);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 430, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(offset, { toValue: 0, duration: 430, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start(() => { if (mounted.current) { moving.current = false; setTransitioning(false); } });
    });
  };
  return <View style={styles.guide}>
    <View style={styles.top}><Text style={[styles.eyebrow, { color: accent }]}>YOUR JOURNEY</Text><Text style={[styles.counter, { color: secondary }]}>{index + 1} / {scenes.length}</Text></View>
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: scenes.length, now: index + 1 }} style={[styles.track, { backgroundColor: border }]}><View style={[styles.fill, { backgroundColor: accent, width: `${((index + 1) / scenes.length) * 100}%` }]} /></View>
    <Animated.View style={[styles.stage, { opacity, transform: [{ translateX: offset }] }]}>
      <View style={[styles.icon, { backgroundColor: tint }]}><Ionicons name={topic.icon} size={36} color={accent} /></View>
      <Text style={[styles.subtitle, { color: accent }]}>STEP {index + 1}</Text>
      <Text accessibilityRole="header" style={[styles.title, { color: primary }]}>{scene.title}</Text>
      <Text style={[styles.body, { color: secondary }]}>{scene.body}</Text>
      {scene.arabic && <View style={[styles.recitation, { backgroundColor: tint, borderColor: border }]}><Text style={[styles.arabic, { color: primary }]}>{scene.arabic}</Text><Text style={[styles.transliteration, { color: accent }]}>{scene.transliteration}</Text><Text style={[styles.meaning, { color: secondary }]}>{scene.meaning}</Text></View>}
      {scene.detail && <Text style={[styles.body, { color: secondary }]}>{scene.detail}</Text>}
      {scene.action && <TouchableOpacity accessibilityRole="button" onPress={() => router.push(scene.action === 'qibla' ? '/qibla' : '/quran/1')} style={[styles.action, { backgroundColor: tint }]}><Ionicons name={scene.action === 'qibla' ? 'compass-outline' : 'book-outline'} size={19} color={accent} /><Text style={[styles.actionText, { color: accent }]}>{scene.action === 'qibla' ? 'Open Qibla' : 'Read and listen to Al-Fatihah'}</Text><Ionicons name="arrow-forward" size={16} color={accent} /></TouchableOpacity>}
      {scene.quran && <TouchableOpacity accessibilityRole="button" onPress={() => router.push({ pathname: '/quran/[id]', params: { id: scene.quran!.surah, ayah: scene.quran!.ayah } })} style={[styles.action, { backgroundColor: tint }]}><Ionicons name="book-outline" size={19} color={accent} /><Text style={[styles.actionText, { color: accent }]}>Read in the Quran · {scene.quran.surah}:{scene.quran.ayah}</Text><Ionicons name="arrow-forward" size={16} color={accent} /></TouchableOpacity>}
      {topic.id === 'prophets' && index === scenes.length - 1 && <TouchableOpacity accessibilityRole="button" onPress={() => router.push('/prophets')} style={[styles.action, { backgroundColor: tint }]}><Ionicons name="people-outline" size={19} color={accent} /><Text style={[styles.actionText, { color: accent }]}>Explore the Prophets</Text><Ionicons name="arrow-forward" size={16} color={accent} /></TouchableOpacity>}
      {index === scenes.length - 1 && topic.note && <Text style={[styles.note, { color: secondary }]}>{topic.note}</Text>}
      {scene.sources.map(source => <TouchableOpacity key={source.url} accessibilityRole="link" onPress={() => void Linking.openURL(source.url).catch(() => Alert.alert('Could not open the source', 'Check your connection and try again.'))} style={styles.source}><Text style={[styles.sourceText, { color: accent }]}>{source.label}</Text><Ionicons name="open-outline" size={14} color={accent} /></TouchableOpacity>)}
    </Animated.View>
    <View style={styles.nav}><TouchableOpacity disabled={index === 0 || transitioning} accessibilityRole="button" accessibilityState={{ disabled: index === 0 || transitioning }} onPress={() => moveTo(index - 1)} style={[styles.button, { borderColor: border, opacity: index === 0 ? 0.4 : 1 }]}><Text style={[styles.buttonText, { color: primary }]}>Back</Text></TouchableOpacity><TouchableOpacity disabled={transitioning} accessibilityRole="button" accessibilityState={{ disabled: transitioning }} onPress={() => moveTo(index === scenes.length - 1 ? 0 : index + 1)} style={[styles.button, { backgroundColor: isDark ? 'rgba(255,255,255,0.18)' : accent, borderColor: isDark ? border : accent }]}><Text style={[styles.buttonText, { color: '#FFFFFF' }]}>{index === scenes.length - 1 ? 'Read again' : 'Continue'}</Text><Ionicons name={index === scenes.length - 1 ? 'refresh' : 'arrow-forward'} size={16} color="#FFFFFF" /></TouchableOpacity></View>
    {index === scenes.length - 1 && <Text style={[styles.note, { color: secondary }]}>When you’re ready, mark this topic as explored below.</Text>}
  </View>;
}
const styles = StyleSheet.create({
  guide: { flex: 1, paddingHorizontal: 4, paddingTop: 14, paddingBottom: 8 }, top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, eyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1 }, counter: { fontSize: 11, fontWeight: '700' }, track: { height: 5, borderRadius: 4, marginTop: 11, overflow: 'hidden' }, fill: { height: 5, borderRadius: 4 }, stage: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 32 }, icon: { height: 104, width: 104, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: 24 }, subtitle: { fontSize: 11, fontWeight: '700', marginTop: 4, textAlign: 'center', letterSpacing: 0.5 }, title: { fontSize: 30, fontWeight: '700', marginTop: 8, textAlign: 'center', letterSpacing: -0.6 }, body: { fontSize: 15, lineHeight: 24, marginTop: 14, textAlign: 'center', maxWidth: 420 }, recitation: { width: '100%', borderWidth: 1, borderRadius: 18, padding: 18, marginTop: 20 }, arabic: { fontSize: 26, lineHeight: 46, textAlign: 'right' }, transliteration: { fontSize: 14, lineHeight: 22, fontWeight: '700', marginTop: 12 }, meaning: { fontSize: 13, lineHeight: 20, marginTop: 8 }, action: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 16, padding: 16, marginTop: 22 }, actionText: { fontSize: 13, fontWeight: '700', flex: 1 }, source: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 9 }, sourceText: { fontSize: 11, flexShrink: 1 }, nav: { flexDirection: 'row', gap: 9 }, button: { flex: 1, minHeight: 54, borderWidth: 1, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 }, buttonText: { fontSize: 14, fontWeight: '700' }, note: { fontSize: 12, lineHeight: 18, marginTop: 12, textAlign: 'center' },
});

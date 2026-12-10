import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { prophets } from '@/data/prophets';
import { useTheme } from '@/theme/theme-context';

export default function ProphetScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const prophet = prophets.find(item => item.id === id);
  const { colors } = useTheme();
  return <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]} edges={['top']}><ScrollView contentContainerStyle={s.content}>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Back to prophets" onPress={() => router.back()} style={[s.back, { backgroundColor: colors.surface, borderColor: colors.border }]}><Ionicons name="arrow-back" size={20} color={colors.textPrimary} /></TouchableOpacity>
    {!prophet?.description ? <Text style={[s.body, { color: colors.textSecondary }]}>This story is coming soon.</Text> : <>
      <LinearGradient colors={colors.heroGradient as [string, string, string]} style={s.hero}><Ionicons name="book-outline" size={29} color="#D6EBDC" /><Text style={s.eyebrow}>THE PROPHETS</Text><Text accessibilityRole="header" style={s.heroTitle}>{prophet.name}</Text>{prophet.also && <Text style={s.heroCopy}>{prophet.also}</Text>}<Text style={s.heroCopy}>{prophet.id === 'muhammad' ? 'Peace and blessings be upon him' : 'Peace be upon him'}</Text></LinearGradient>
      <Text style={[s.title, { color: colors.textPrimary }]}>A glimpse of his story</Text><Text style={[s.body, { color: colors.textSecondary }]}>{prophet.description}</Text>
      <Text style={[s.title, { color: colors.textPrimary }]}>Explore in the Quran</Text><Text style={[s.caption, { color: colors.textSecondary }]}>Read these passages in Rihla to discover more.</Text>
      {prophet.passages?.map(passage => <TouchableOpacity key={`${passage.surah}:${passage.ayah}`} accessibilityRole="button" onPress={() => router.push({ pathname: '/quran/[id]', params: { id: String(passage.surah), ayah: String(passage.ayah) } })} style={[s.row, { backgroundColor: colors.surface, borderColor: colors.border }]}><Ionicons name="book-outline" size={21} color={colors.accent} /><View style={s.flex}><Text style={[s.rowTitle, { color: colors.textPrimary }]}>{passage.title}</Text><Text style={[s.caption, { color: colors.textSecondary }]}>Quran {passage.surah}:{passage.ayah}</Text></View><Ionicons name="arrow-forward" size={18} color={colors.accent} /></TouchableOpacity>)}
    </>}
  </ScrollView></SafeAreaView>;
}
const s = StyleSheet.create({ safe: { flex: 1 }, content: { padding: 18, paddingBottom: 45, width: '100%', maxWidth: 600, alignSelf: 'center' }, back: { height: 42, width: 42, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 20 }, hero: { padding: 26, borderRadius: 26 }, eyebrow: { color: '#A9DCC2', fontSize: 10, fontWeight: '800', letterSpacing: 1.5, marginTop: 20 }, heroTitle: { color: '#FFF', fontSize: 30, fontWeight: '700', marginTop: 8 }, heroCopy: { color: '#E2F0E7', fontSize: 13, marginTop: 5 }, title: { fontSize: 20, fontWeight: '700', marginTop: 28 }, body: { fontSize: 15, lineHeight: 25, marginTop: 12 }, caption: { fontSize: 12, lineHeight: 18, marginTop: 5 }, row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 17, padding: 16, marginTop: 12 }, flex: { flex: 1 }, rowTitle: { fontSize: 14, fontWeight: '700' } });

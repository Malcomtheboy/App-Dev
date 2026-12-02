import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { prophets } from '@/data/prophets';
import { useTheme } from '@/theme/theme-context';

export default function ProphetsScreen() {
  const { colors } = useTheme();
  return <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]} edges={['top']}>
    <ScrollView contentContainerStyle={s.content}>
      <View style={s.header}><TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={[s.back, { backgroundColor: colors.surface, borderColor: colors.border }]}><Ionicons name="arrow-back" size={20} color={colors.textPrimary} /></TouchableOpacity><Text accessibilityRole="header" style={[s.headerTitle, { color: colors.textPrimary }]}>The Prophets</Text><View style={s.spacer} /></View>
      <LinearGradient colors={colors.heroGradient as [string, string, string]} style={s.hero}><Ionicons name="people-outline" size={27} color="#D6EBDC" /><Text style={s.eyebrow}>STORIES OF GUIDANCE</Text><Text style={s.heroTitle}>Discover their stories.</Text><Text style={s.heroCopy}>Explore the prophets named in the Quran, and read their stories at your own pace. Peace be upon them all.</Text></LinearGradient>
      <Text style={[s.title, { color: colors.textPrimary }]}>The prophets</Text><Text style={[s.intro, { color: colors.textSecondary }]}>Begin with the stories available today. More introductions are coming.</Text>
      {prophets.map(prophet => {
        const available = !!prophet.description;
        return <TouchableOpacity key={prophet.id} disabled={!available} accessibilityRole="button" accessibilityState={{ disabled: !available }} accessibilityLabel={`${prophet.name}${available ? '' : ', story coming soon'}`} onPress={() => router.push({ pathname: '/prophets/[id]', params: { id: prophet.id } })} style={[s.row, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={[s.icon, { backgroundColor: colors.accentTint }]}><Ionicons name="book-outline" size={20} color={colors.accent} /></View><View style={s.flex}><Text style={[s.name, { color: colors.textPrimary }]}>{prophet.name}</Text><Text style={[s.sub, { color: colors.textSecondary }]}>{prophet.also ? `${prophet.also} · ` : ''}{available ? 'Explore the story' : 'Story coming soon'}</Text></View>{available && <Ionicons name="chevron-forward" size={19} color={colors.textTertiary} />}</TouchableOpacity>;
      })}
    </ScrollView>
  </SafeAreaView>;
}
const s = StyleSheet.create({ safe: { flex: 1 }, content: { padding: 18, paddingBottom: 45, maxWidth: 600, alignSelf: 'center', width: '100%' }, header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }, back: { height: 42, width: 42, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, headerTitle: { fontWeight: '700', fontSize: 15 }, spacer: { width: 42 }, hero: { padding: 24, borderRadius: 26 }, eyebrow: { color: '#A9DCC2', fontSize: 10, fontWeight: '800', letterSpacing: 1.5, marginTop: 20 }, heroTitle: { color: '#FFF', fontSize: 27, fontWeight: '700', marginTop: 8 }, heroCopy: { color: '#E2F0E7', fontSize: 14, lineHeight: 22, marginTop: 10 }, title: { fontSize: 20, fontWeight: '700', marginTop: 26 }, intro: { fontSize: 13, lineHeight: 20, marginTop: 5, marginBottom: 16 }, row: { borderWidth: 1, borderRadius: 18, padding: 15, marginBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 13 }, icon: { width: 43, height: 43, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, flex: { flex: 1 }, name: { fontSize: 15, fontWeight: '700' }, sub: { fontSize: 12, marginTop: 4 } });

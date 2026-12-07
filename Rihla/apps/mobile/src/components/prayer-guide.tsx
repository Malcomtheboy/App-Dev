import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { prayerSteps } from '@/data/prayer-guide';
import { useTheme } from '@/theme/theme-context';

export function PrayerGuide() {
  const { colors } = useTheme();
  const [index, setIndex] = useState(0);
  const step = prayerSteps[index];
  const openSource = () => void Linking.openURL(step.source.url).catch(() => Alert.alert('Could not open the source', 'Check your connection and try again.'));

  return (
    <View style={[styles.card, { backgroundColor: colors.background, borderColor: colors.border }]}>
      <Text style={[styles.kicker, { color: colors.accent }]}>PRACTICE · STEP {index + 1} OF {prayerSteps.length}</Text>
      <View style={[styles.track, { backgroundColor: colors.border }]}><View style={[styles.fill, { backgroundColor: colors.accent, width: `${((index + 1) / prayerSteps.length) * 100}%` }]} /></View>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>{step.title}</Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>{step.description}</Text>
      {step.arabic && (
        <View style={[styles.recitation, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.arabic, { color: colors.textPrimary }]}>{step.arabic}</Text>
          <Text style={[styles.transliteration, { color: colors.accent }]}>{step.transliteration}</Text>
          <Text style={[styles.meaning, { color: colors.textSecondary }]}>{step.meaning}</Text>
        </View>
      )}
      {step.detail && <Text style={[styles.detail, { color: colors.textSecondary }]}>{step.detail}</Text>}
      {step.action && <TouchableOpacity accessibilityRole="button" onPress={() => router.push(step.action === 'qibla' ? '/qibla' : '/quran/1')} style={styles.link}>
        <Ionicons name={step.action === 'qibla' ? 'compass-outline' : 'book-outline'} size={17} color={colors.accent} />
        <Text style={[styles.linkText, { color: colors.accent }]}>{step.action === 'qibla' ? 'Open Qibla' : 'Read and listen to Al-Fatihah'}</Text>
        <Ionicons name="arrow-forward" size={15} color={colors.accent} />
      </TouchableOpacity>}
      <TouchableOpacity accessibilityRole="link" onPress={openSource} style={styles.link}>
        <Text style={[styles.source, { color: colors.accent }]}>{step.source.label}</Text><Ionicons name="open-outline" size={14} color={colors.accent} />
      </TouchableOpacity>
      <View style={styles.nav}>
        <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: index === 0 }} disabled={index === 0} onPress={() => setIndex(value => value - 1)} style={[styles.button, { borderColor: colors.border, opacity: index === 0 ? 0.4 : 1 }]}>
          <Ionicons name="arrow-back" size={16} color={colors.textPrimary} /><Text style={[styles.buttonText, { color: colors.textPrimary }]}>Previous</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={() => setIndex(index === prayerSteps.length - 1 ? 0 : index + 1)} style={[styles.button, { backgroundColor: colors.accent, borderColor: colors.accent }]}>
          <Text style={[styles.buttonText, { color: colors.accentOn }]}>{index === prayerSteps.length - 1 ? 'Practice again' : 'Next step'}</Text><Ionicons name={index === prayerSteps.length - 1 ? 'refresh' : 'arrow-forward'} size={16} color={colors.accentOn} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 18, padding: 16, marginTop: 12, marginBottom: 8 },
  kicker: { fontSize: 9, fontWeight: '800', letterSpacing: 1 }, track: { height: 4, borderRadius: 3, marginTop: 10, overflow: 'hidden' }, fill: { height: 4, borderRadius: 3 },
  title: { fontSize: 19, fontWeight: '700', marginTop: 18 }, body: { fontSize: 13, lineHeight: 21, marginTop: 9 },
  recitation: { borderWidth: 1, borderRadius: 14, padding: 14, marginTop: 14 }, arabic: { fontSize: 24, lineHeight: 38, textAlign: 'right' },
  transliteration: { fontSize: 13, fontWeight: '700', marginTop: 7 }, meaning: { fontSize: 12, lineHeight: 19, marginTop: 4 },
  detail: { fontSize: 12, lineHeight: 19, marginTop: 12 }, link: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingTop: 13 },
  linkText: { fontSize: 12, fontWeight: '700', flexShrink: 1 }, source: { fontSize: 11, flexShrink: 1 }, nav: { flexDirection: 'row', gap: 8, marginTop: 18 },
  button: { borderWidth: 1, borderRadius: 12, paddingVertical: 11, paddingHorizontal: 12, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  buttonText: { fontSize: 12, fontWeight: '700' },
});

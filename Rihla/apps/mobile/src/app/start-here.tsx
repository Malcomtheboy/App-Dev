import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrayerGuide } from '@/components/prayer-guide';
import { startTopics, type StartTopic } from '@/data/start-here';
import { useStartHere } from '@/hooks/use-start-here';
import { useTheme } from '@/theme/theme-context';

export default function StartHereScreen() {
  const { colors } = useTheme();
  const { completed, ready, offline, error, toggle } = useStartHere();
  const [open, setOpen] = useState<StartTopic['id'] | null>(null);

  const openSource = (url: string) => {
    void Linking.openURL(url).catch(() => Alert.alert('Could not open the source', 'Check your connection and try again.'));
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back" style={[styles.back, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Start here</Text>
          <View style={styles.headerSpacer} />
        </View>

        <LinearGradient colors={colors.heroGradient as [string, string, string]} style={styles.hero}>
          <Ionicons name="sparkles-outline" size={25} color="#D6EBDC" />
          <Text style={styles.eyebrow}>YOUR JOURNEY</Text>
          <Text style={styles.heroTitle}>A little at a time.</Text>
          <Text style={styles.heroCopy}>Choose what feels right for you. There is no required order, and you can return whenever you like.</Text>
          <View style={styles.heroProgress}><Text style={styles.heroProgressText}>{ready ? `${completed.length} of ${startTopics.length} explored` : 'Your learning path'}</Text></View>
        </LinearGradient>

        {error && <Text accessibilityRole="alert" style={[styles.notice, { color: colors.negative }]}>{error}</Text>}
        {offline && <Text style={[styles.notice, { color: colors.textSecondary }]}>Waiting to sync. Keep the app open until connected.</Text>}
        {!ready && !error && <ActivityIndicator style={styles.loading} color={colors.accent} />}

        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Explore the essentials</Text>
        <Text style={[styles.sectionCopy, { color: colors.textSecondary }]}>Open any topic to begin.</Text>

        {startTopics.map((topic, index) => {
          const expanded = open === topic.id;
          const done = completed.includes(topic.id);
          return (
            <View key={topic.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setOpen(expanded ? null : topic.id)} style={styles.cardHeader}>
                <View style={[styles.icon, { backgroundColor: colors.accentTint }]}><Ionicons name={topic.icon} size={21} color={colors.accent} /></View>
                <View style={styles.flex}>
                  <Text style={[styles.cardEyebrow, { color: colors.textTertiary }]}>0{index + 1}  ·  {done ? 'EXPLORED' : 'EXPLORE'}</Text>
                  <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{topic.title}</Text>
                  <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>{topic.subtitle}</Text>
                </View>
                <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={19} color={colors.textSecondary} />
              </TouchableOpacity>
              {expanded && (
                <View style={[styles.details, { borderTopColor: colors.border }]}>
                  <Text style={[styles.body, { color: colors.textPrimary }]}>{topic.introduction}</Text>
                  {topic.id === 'prayer' && <PrayerGuide />}
                  {topic.id !== 'prayer' && topic.steps.map((step, i) => (
                    <View key={step} style={styles.stepRow}>
                      <View style={[styles.stepNumber, { backgroundColor: colors.accentTint }]}><Text style={[styles.stepNumberText, { color: colors.accent }]}>{i + 1}</Text></View>
                      <Text style={[styles.stepText, { color: colors.textSecondary }]}>{step}</Text>
                    </View>
                  ))}
                  {topic.note && <Text style={[styles.note, { color: colors.textSecondary, backgroundColor: colors.background }]}>{topic.note}</Text>}
                  {topic.id === 'fatihah' && (
                    <TouchableOpacity onPress={() => router.push('/quran/1')} accessibilityRole="button" style={styles.linkRow}>
                      <Ionicons name="book-outline" size={17} color={colors.accent} /><Text style={[styles.linkText, { color: colors.accent }]}>Open Al-Fatihah in Rihla</Text><Ionicons name="arrow-forward" size={16} color={colors.accent} />
                    </TouchableOpacity>
                  )}
                  <Text style={[styles.sourceLabel, { color: colors.textTertiary }]}>SOURCES</Text>
                  {topic.sources.map(source => (
                    <TouchableOpacity key={source.url} onPress={() => openSource(source.url)} accessibilityRole="link" style={styles.linkRow}>
                      <Text style={[styles.sourceText, { color: colors.accent }]}>{source.label}</Text><Ionicons name="open-outline" size={15} color={colors.accent} />
                    </TouchableOpacity>
                  ))}
                  <TouchableOpacity disabled={!ready} onPress={() => toggle(topic.id)} accessibilityRole="button" accessibilityState={{ disabled: !ready }} style={[styles.done, { backgroundColor: done ? colors.accentTint : colors.accent, opacity: ready ? 1 : 0.5 }]}>
                    <Ionicons name={done ? 'checkmark-circle' : 'checkmark-circle-outline'} size={18} color={done ? colors.accent : colors.accentOn} />
                    <Text style={[styles.doneText, { color: done ? colors.accent : colors.accentOn }]}>{done ? 'Marked as explored · undo' : 'Mark as explored'}</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        })}
        <Text style={[styles.footer, { color: colors.textTertiary }]}>You can revisit any topic whenever you like.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 }, content: { padding: 18, paddingBottom: 44, maxWidth: 600, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 },
  back: { width: 42, height: 42, borderWidth: 1, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 15, fontWeight: '700' }, headerSpacer: { width: 42 },
  hero: { borderRadius: 26, padding: 23 }, eyebrow: { color: '#A9DCC2', fontSize: 9, fontWeight: '800', letterSpacing: 1.5, marginTop: 17 },
  heroTitle: { color: '#fff', fontSize: 28, fontWeight: '700', letterSpacing: -0.8, marginTop: 7 },
  heroCopy: { color: 'rgba(255,255,255,0.78)', fontSize: 13, lineHeight: 20, marginTop: 8 },
  heroProgress: { alignSelf: 'flex-start', borderRadius: 20, paddingVertical: 7, paddingHorizontal: 11, backgroundColor: 'rgba(255,255,255,0.12)', marginTop: 19 },
  heroProgressText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  sectionTitle: { fontSize: 20, fontWeight: '700', marginTop: 27 }, sectionCopy: { fontSize: 12, marginTop: 5, marginBottom: 14 },
  card: { borderWidth: 1, borderRadius: 20, marginBottom: 10, overflow: 'hidden' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 13, padding: 15 },
  icon: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }, flex: { flex: 1 },
  cardEyebrow: { fontSize: 9, fontWeight: '700', letterSpacing: 0.8 }, cardTitle: { fontSize: 15, fontWeight: '700', marginTop: 3 }, cardSubtitle: { fontSize: 11, marginTop: 3 },
  details: { borderTopWidth: 1, padding: 16 }, body: { fontSize: 13, lineHeight: 20, marginBottom: 14 },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 12 }, stepNumber: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  stepNumberText: { fontSize: 11, fontWeight: '700' }, stepText: { fontSize: 13, lineHeight: 20, flex: 1 },
  note: { padding: 12, borderRadius: 12, fontSize: 12, lineHeight: 18, marginVertical: 8 }, sourceLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 1, marginTop: 14, marginBottom: 5 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 7 }, linkText: { fontSize: 13, fontWeight: '700' }, sourceText: { fontSize: 12, flexShrink: 1 },
  done: { borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 13, marginTop: 15 }, doneText: { fontSize: 12, fontWeight: '700' },
  notice: { fontSize: 12, lineHeight: 18, marginTop: 12 }, loading: { marginTop: 12 }, footer: { textAlign: 'center', fontSize: 11, marginTop: 18 },
});

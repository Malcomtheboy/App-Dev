import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Sheet } from '@/components/sheet';
import { calculationMethods, usePrayerTimes } from '@/hooks/use-prayer-times';
import { useExperienceLevel } from '@/hooks/use-experience-level';
import { useQuranLibrary } from '@/hooks/use-quran-library';
import { useProfile } from '@/hooks/use-profile';
import { useReminders } from '@/hooks/use-reminders';
import { useWeekPrayerStats } from '@/hooks/use-week-prayer-stats';
import { usePrayerGoals } from '@/hooks/use-prayer-goals';
import { dateKey } from '@/services/date-key';
import { auth } from '@/services/firebase';
import { arabicLevels } from '@/services/arabic-progress';
import { useArabicProgress } from '@/hooks/use-arabic-progress';
import { isDuaDoneToday, markDuaDone } from '@/services/dua-log';
import { markPrayerDone, PRAYERS, unmarkPrayerDone, type Prayer } from '@/services/prayer-log';
import { recordCompletion, undoCompletion } from '@/services/progress-stats';
import { buildSuggestion, nextArabicStep } from '@/services/suggestions';
import { getDailySuggestion } from '@/services/daily-suggestions';
import { formatClock, formatCountdown } from '@/services/time-format';
import { useTheme } from '@/theme/theme-context';

function formatDayKicker(date: Date) {
  const weekday = date.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();
  const month = date.toLocaleDateString('en-US', { month: 'long' }).toUpperCase();
  return `${weekday} · ${date.getDate()} ${month}`;
}

const duaOfTheDay = {
  arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
  translation:
    'Our Lord, give us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.',
  source: 'Surah Al-Baqarah, 2:201',
};

type IconName = keyof typeof Ionicons.glyphMap;
type SheetKey = 'notifications' | 'lesson' | 'dua';

export default function HomeScreen() {
  const { colors } = useTheme();
  const { times, now, nextPrayer, place, method, loading: prayerTimesLoading, message: prayerTimesMessage, jumuah } = usePrayerTimes();
  const { initial } = useProfile();
  const { level } = useExperienceLevel();
  const { items: arabicItems } = useArabicProgress();
  const arabicProgress = Object.fromEntries(Object.entries(arabicItems).map(([key, items]) => [key, items.length]));
  const { log, error: prayerError, offline: prayerOffline } = usePrayerGoals();
  const week = useWeekPrayerStats(log);
  const { settings: reminderSettings, loaded: remindersLoaded, setDaily } = useReminders(times);
  const [promoDismissed, setPromoDismissed] = useState(false);
  const promoVisible = remindersLoaded && !promoDismissed && !reminderSettings.dailyVerse;
  const [sheet, setSheet] = useState<SheetKey | null>(null);
  const closeSheet = () => setSheet(null);
  const { lastRead } = useQuranLibrary();
  const todayLog = log[dateKey(new Date())] ?? {};
  const [duaDone, setDuaDone] = useState(false);

  const loadToday = useCallback(async () => {
    const dua = await isDuaDoneToday();
    setDuaDone(dua);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadToday();
    }, [loadToday])
  );

  const prayerTimeFor: Record<Prayer, Date | null> = times
    ? { Fajr: times.fajr, Dhuhr: times.dhuhr, Asr: times.asr, Maghrib: times.maghrib, Isha: times.isha }
    : { Fajr: null, Dhuhr: null, Asr: null, Maghrib: null, Isha: null };

  const togglePrayer = (prayer: Prayer) => {
    const uid = auth.currentUser?.uid;
    const wasDone = !!todayLog[prayer];
    const start = prayerTimeFor[prayer];
    const idx = PRAYERS.indexOf(prayer);
    const nextStart = prayerTimeFor[PRAYERS[idx + 1]];
    const end = prayer === 'Fajr' && times ? times.sunrise : nextStart ?? new Date(new Date().setHours(23, 59, 59, 999));
    const now = new Date();
    const onTime = !!start && now >= start && now < end;
    const write = wasDone ? unmarkPrayerDone(prayer) : markPrayerDone(prayer, onTime);
    void write.then(() => {
      if (uid && auth.currentUser?.uid === uid) return wasDone ? undoCompletion() : recordCompletion();
    })
      .catch(() => Alert.alert('Prayer not saved', 'Check your connection and try again.'));
  };

  const handleMarkDua = async () => {
    await markDuaDone();
    void recordCompletion().catch(() => Alert.alert('Activity not saved', 'Check your connection and try again.'));
    setDuaDone(true);
  };

  const enableDailyReminder = async () => {
    const result = await setDaily('dailyVerse', true);
    if (result === 'denied') {
      Alert.alert('Notifications are off', 'Allow notifications for Rihla in Settings to get a daily reminder.');
    } else {
      Alert.alert('Reminder set', "We'll nudge you every morning at 07:30.");
    }
  };

  const suggestion = buildSuggestion(level, nextArabicStep(arabicLevels, arabicProgress));
  const dailySuggestion = getDailySuggestion(now);

  const prayersCompletedToday = PRAYERS.filter((p) => todayLog[p]).length;

  const nextKey = nextPrayer?.name;
  const nextTime = nextPrayer?.time;
  const notifications: { title: string; time: string; icon: IconName }[] = [];
  if (nextTime && nextKey) {
    notifications.push({
      title: `${nextKey.charAt(0).toUpperCase()}${nextKey.slice(1)} in ${formatCountdown(nextTime.getTime() - now.getTime())}`,
      time: `At ${formatClock(nextTime)}`,
      icon: 'time-outline',
    });
  }
  if (!duaDone) notifications.push({ title: "Today's dua isn't marked yet", time: 'Tap Dua to read it', icon: 'hand-left-outline' });
  if (lastRead) notifications.push({ title: `Continue ${lastRead.surahName}`, time: `Ayah ${lastRead.ayah}`, icon: 'book-outline' });

  const actions: { icon: IconName; label: string; featured?: boolean }[] = [
    { icon: 'time-outline', label: 'Prayer\ntimes' },
    { icon: 'book-outline', label: 'Quran' },
    { icon: 'compass-outline', label: 'Qibla', featured: true },
    { icon: 'hand-left-outline', label: 'Dua' },
    ...(level === 'new' ? [{ icon: 'sparkles-outline' as IconName, label: 'Start\nhere' }] : [{ icon: 'language-outline' as IconName, label: 'Learn\nArabic' }]),
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={[styles.avatar, { backgroundColor: colors.accentTint, borderColor: colors.accent }]}>
            <Text style={[styles.avatarText, { color: colors.accent }]}>{initial}</Text>
          </View>
          <TouchableOpacity
            style={[styles.headerIcon, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => setSheet('notifications')}
          >
            <Ionicons name="notifications-outline" size={18} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <Text style={[styles.kicker, { color: colors.accent }]}>{formatDayKicker(new Date())}</Text>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{level === 'new' ? 'Your journey, at your pace.' : level === 'advanced' ? 'Explore and reflect.' : 'Your day, in balance.'}</Text>

        <TouchableOpacity
          style={[styles.lesson, { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.cardShadow, marginBottom: 16 }]}
          onPress={() => {
            if (dailySuggestion.key === 'goal') router.push({ pathname: '/(tabs)/progress', params: { openGoal: '1' } });
            else if (dailySuggestion.key === 'dua') setSheet('dua');
            else if (dailySuggestion.key === 'ask') router.push('/(tabs)/chat');
            else router.push('/(tabs)/progress');
          }}
          accessibilityRole="button"
          accessibilityLabel={dailySuggestion.title}
        >
          <View style={[styles.lessonBadge, { backgroundColor: colors.accentTint, borderColor: colors.accent }]}>
            <Ionicons name={dailySuggestion.icon} size={20} color={colors.accent} />
          </View>
          <View style={styles.lessonText}>
            <Text style={[styles.lessonOverline, { color: colors.textTertiary }]}>SUGGESTED FOR YOU</Text>
            <Text style={[styles.lessonTitle, { color: colors.textPrimary }]}>{dailySuggestion.title}</Text>
            <Text style={[styles.lessonSub, { color: colors.textSecondary }]}>{dailySuggestion.subtitle}</Text>
          </View>
          <Ionicons name="arrow-forward" size={18} color={colors.textTertiary} />
        </TouchableOpacity>

        {!!prayerError && <Text style={{ color: colors.negative, marginBottom: 12 }}>{prayerError}</Text>}
        {prayerOffline && <Text style={{ color: colors.textSecondary, marginBottom: 12 }}>Offline: keep the app open until your prayers sync.</Text>}
        <LinearGradient
          colors={colors.heroGradient as [string, string, string]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.hero, { shadowColor: colors.heroShadow }]}
        >
          <Ionicons name="moon-outline" size={72} color="rgba(255,255,255,0.07)" style={styles.heroEmblem} />
          <View style={styles.heroTop}>
            <Text style={styles.heroLabel}>PRAYER MOMENTUM</Text>
            <TouchableOpacity style={styles.heroSettings} onPress={() => router.push('/prayer-times')} accessibilityRole="button" accessibilityLabel="Prayer times and settings">
              <Ionicons name="options-outline" size={15} color="#FFFFFF" />
              <Text style={styles.heroSettingsText}>Settings</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.nextCard}>
            <View style={styles.nextCardHeading}>
              <Text style={styles.nextOverline}>NEXT PRAYER{nextPrayer?.tomorrow ? ' · TOMORROW' : ''}</Text>
              <Ionicons name="time-outline" size={19} color="rgba(255,255,255,0.8)" />
            </View>
            {nextPrayer ? (
              <>
                <View style={styles.nextMain}>
                  <Text style={styles.nextName}>{nextPrayer.name.charAt(0).toUpperCase()}{nextPrayer.name.slice(1)}</Text>
                  <Text style={styles.nextTime}>{formatClock(nextPrayer.time)}</Text>
                </View>
                <Text style={styles.heroLocation}>In {formatCountdown(nextPrayer.time.getTime() - now.getTime())} · updates automatically</Text>
              </>
            ) : <Text style={styles.heroNext}>{prayerTimesLoading ? 'Finding prayer times…' : prayerTimesMessage ?? 'Prayer times unavailable'}</Text>}
            <Text style={styles.heroLocation}>{place ?? 'Location unavailable'} · {calculationMethods.find((item) => item.key === method)?.label}</Text>
            {now.getDay() === 5 && <Text style={styles.heroLocation}>{jumuah ? `Jumu’ah · ${jumuah} (your saved mosque time)` : 'Jumu’ah: add your mosque time in settings'}</Text>}
          </View>
          <View style={styles.progressHeading}>
            <View><Text style={styles.progressTitle}>Your prayers today</Text><Text style={styles.heroCaption}>Tap a prayer to check it off</Text></View>
            <Text style={styles.progressCount}>{prayersCompletedToday}<Text style={styles.progressTotal}> / {PRAYERS.length}</Text></Text>
          </View>
          <View style={styles.prayerDots}>
            {PRAYERS.map((prayer) => {
              const done = !!todayLog[prayer];
              return (
                <TouchableOpacity
                  key={prayer}
                  style={styles.prayerDotItem}
                  onPress={() => togglePrayer(prayer)}
                  accessibilityRole="button"
                  accessibilityLabel={`Mark ${prayer} ${done ? 'not done' : 'done'}`}
                  accessibilityState={{ checked: done }}
                >
                  <View style={[styles.prayerCheck, done && styles.prayerCheckDone]}>{done && <Ionicons name="checkmark" size={16} color="#07563e" />}</View>
                  <Text style={styles.dotLabel}>{prayer}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </LinearGradient>

        {promoVisible && (
          <View style={[styles.promo, { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.cardShadow }]}>
            <TouchableOpacity style={styles.promoAction} activeOpacity={0.85} onPress={enableDailyReminder} accessibilityRole="button" accessibilityLabel="Set a daily Quran reminder">
            <View style={[styles.promoIcon, { backgroundColor: colors.accentTint }]}>
              <Ionicons name="sparkles-outline" size={17} color={colors.accent} />
            </View>
            <View style={styles.flex}>
              <Text style={[styles.promoTitle, { color: colors.textPrimary }]}>Your Quran streak, protected</Text>
              <Text style={[styles.promoText, { color: colors.textSecondary }]} numberOfLines={1}>
                Tap to set a daily reminder so you never miss a page.
              </Text>
            </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.promoClose} onPress={() => setPromoDismissed(true)} accessibilityRole="button" accessibilityLabel="Dismiss reminder suggestion">
              <Ionicons name="close" size={19} color={colors.textTertiary} />
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.quickRow}>
          {actions.map((action) => (
            <TouchableOpacity
              key={action.label}
              style={styles.quickItem}
              onPress={() => {
                if (action.label === 'Qibla') router.push('/qibla');
                else if (action.label === 'Prayer\ntimes') router.push('/prayer-times');
                else if (action.label === 'Quran') router.push('/(tabs)/quran-hadith');
                else if (action.label === 'Dua') setSheet('dua');
                else if (action.label === 'Start\nhere') router.push('/start-here');
                else if (action.label === 'Learn\nArabic') router.push('/arabic');
              }}
              accessibilityRole="button"
              accessibilityLabel={action.label.replace('\n', ' ')}
            >
              <View
                style={[
                  styles.quickIcon,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  action.featured && { backgroundColor: colors.accentTint, borderColor: colors.accent },
                ]}
              >
                <Ionicons name={action.icon} size={20} color={action.featured ? colors.accent : colors.textSecondary} />
              </View>
              <Text style={[styles.quickLabel, { color: colors.textSecondary }]}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {level !== 'new' && (
        <TouchableOpacity
          style={[styles.lesson, { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.cardShadow, marginTop: 22 }]}
          onPress={() => router.push(suggestion.href as any)}
          accessibilityRole="button"
          accessibilityLabel={suggestion.title}
        >
          <View style={[styles.lessonBadge, { backgroundColor: colors.accentTint, borderColor: colors.accent }]}>
            <Ionicons name={suggestion.icon} size={20} color={colors.accent} />
          </View>
          <View style={styles.lessonText}>
            <Text style={[styles.lessonOverline, { color: colors.textTertiary }]}>KEEP LEARNING</Text>
            <Text style={[styles.lessonTitle, { color: colors.textPrimary }]}>{suggestion.title}</Text>
            <Text style={[styles.lessonSub, { color: colors.textSecondary }]}>{suggestion.subtitle}</Text>
          </View>
          <Ionicons name="arrow-forward" size={18} color={colors.textTertiary} />
        </TouchableOpacity>
        )}

        <View style={styles.sectionHeading}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>This week</Text>
        </View>
        <View style={[styles.chartCard, { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.cardShadow }]}>
          <View>
            <Text style={[styles.chartValue, { color: colors.textPrimary }]}>{week.score}%</Text>
            <Text style={[styles.chartCaption, { color: colors.textSecondary }]}>Prayer consistency</Text>
            <View style={styles.chartDelta}>
              <Ionicons
                name={week.delta === null ? 'sparkles-outline' : week.delta >= 0 ? 'trending-up' : 'trending-down'}
                size={12}
                color={week.delta === null ? colors.textTertiary : week.delta >= 0 ? colors.positive : colors.negative}
              />
              <Text
                style={[
                  styles.chartDeltaText,
                  { color: week.delta === null ? colors.textTertiary : week.delta >= 0 ? colors.positive : colors.negative },
                ]}
              >
                {week.delta === null ? 'First week tracked' : `${week.delta >= 0 ? '+' : ''}${week.delta}% vs last week`}
              </Text>
            </View>
          </View>
          <View style={styles.chart}>
            {week.counts.map((count, i) => (
              <View
                key={i}
                style={[styles.bar, { height: 8 + (count / PRAYERS.length) * 50, backgroundColor: i === week.todayIndex ? colors.accent : colors.border }]}
              />
            ))}
          </View>
        </View>

        <View style={styles.sectionHeading}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Continue</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/quran-hadith')}>
            <Text style={[styles.sectionLink, { color: colors.accent }]}>See all</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={[styles.lesson, { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.cardShadow }]}
          onPress={() =>
            lastRead
              ? router.push(`/quran/${lastRead.surahId}?ayah=${lastRead.ayah}` as any)
              : setSheet('lesson')
          }
        >
          <View style={[styles.lessonBadge, { backgroundColor: colors.accentTint, borderColor: colors.accent }]}>
            <Ionicons name="book-outline" size={20} color={colors.accent} />
          </View>
          <View style={styles.lessonText}>
            <Text style={[styles.lessonOverline, { color: colors.textTertiary }]}>
              {lastRead ? 'CONTINUE READING' : 'FOUNDATIONS · 05 MIN'}
            </Text>
            <Text style={[styles.lessonTitle, { color: colors.textPrimary }]}>
              {lastRead ? lastRead.surahName : 'The meaning of intention'}
            </Text>
            <Text style={[styles.lessonSub, { color: colors.textSecondary }]}>
              {lastRead ? `Ayah ${lastRead.ayah} · pick up where you left off` : 'Start where every act begins.'}
            </Text>
          </View>
          <Ionicons name="arrow-forward" size={18} color={colors.textTertiary} />
        </TouchableOpacity>

      </ScrollView>

      <Sheet visible={sheet === 'notifications'} onClose={closeSheet} title="Notifications">
        {notifications.length === 0 && (
          <Text style={[styles.lessonSub, { color: colors.textSecondary, paddingVertical: 12 }]}>
            You&apos;re all caught up.
          </Text>
        )}
        {notifications.map((item, index) => (
          <View
            key={item.title}
            style={[styles.notificationRow, index !== notifications.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}
          >
            <View style={[styles.lessonBadge, { height: 36, width: 36, backgroundColor: colors.iconCircle, borderColor: colors.iconBorder }]}>
              <Ionicons name={item.icon} size={16} color={colors.textSecondary} />
            </View>
            <View style={styles.flex}>
              <Text style={[styles.lessonTitle, { color: colors.textPrimary, fontSize: 13.5 }]}>{item.title}</Text>
              <Text style={[styles.lessonSub, { color: colors.textSecondary }]}>{item.time}</Text>
            </View>
          </View>
        ))}
      </Sheet>

      <Sheet visible={sheet === 'lesson'} onClose={closeSheet} title="The meaning of intention">
        <Text style={[styles.lessonOverline, { color: colors.accent, marginBottom: 10 }]}>FOUNDATIONS · 05 MIN</Text>
        <Text style={[styles.lessonBody, { color: colors.textPrimary }]}>
          The Prophet ﷺ said: &quot;Actions are judged by intentions, and every person will get what they intended.&quot;
        </Text>
        <Text style={[styles.lessonBody, { color: colors.textSecondary, marginTop: 12 }]}>
          Before any act of worship (prayer, fasting, charity), pause and renew your niyyah (intention). The same
          action can carry very different weight depending on why it was done. Sincerity is the foundation everything
          else is built on.
        </Text>
      </Sheet>

      <Sheet visible={sheet === 'dua'} onClose={closeSheet} title="Dua of the day">
        <Text style={[styles.duaArabic, { color: colors.textPrimary }]}>{duaOfTheDay.arabic}</Text>
        <Text style={[styles.lessonBody, { color: colors.textPrimary, marginTop: 14 }]}>{duaOfTheDay.translation}</Text>
        <Text style={[styles.lessonSub, { color: colors.textSecondary, marginTop: 10 }]}>{duaOfTheDay.source}</Text>
        <TouchableOpacity
          style={[
            styles.duaDoneButton,
            { borderColor: colors.accent, backgroundColor: duaDone ? colors.accentTint : 'transparent' },
          ]}
          onPress={handleMarkDua}
          disabled={duaDone}
        >
          <Ionicons name={duaDone ? 'checkmark-circle' : 'checkmark-circle-outline'} size={18} color={colors.accent} />
          <Text style={[styles.duaDoneButtonText, { color: colors.accent }]}>
            {duaDone ? 'Marked as done today' : 'Mark as done today'}
          </Text>
        </TouchableOpacity>
      </Sheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 18, paddingBottom: 120 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  avatarText: { fontSize: 13, fontWeight: '700' },
  headerIcon: { height: 38, width: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  kicker: { fontSize: 10, fontWeight: '700', letterSpacing: 1.2, marginTop: 30 },
  title: { fontSize: 30, fontWeight: '700', letterSpacing: -1, marginTop: 7, marginBottom: 22 },
  hero: {
    borderRadius: 26,
    padding: 22,
    overflow: 'hidden',
    shadowOpacity: 1,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 14 },
    elevation: 8,
  },
  heroEmblem: { position: 'absolute', top: -10, right: -6 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1.4, color: 'rgba(255,255,255,0.75)' },
  heroSettings: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 12, paddingVertical: 9 },
  heroSettingsText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  nextCard: { marginTop: 20, padding: 16, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  nextCardHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  nextOverline: { fontSize: 10, fontWeight: '700', letterSpacing: 1.1, color: 'rgba(255,255,255,0.72)' },
  nextMain: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, marginTop: 8 },
  nextName: { color: '#FFFFFF', fontSize: 27, fontWeight: '700', flexShrink: 1 },
  nextTime: { color: '#FFFFFF', fontSize: 23, fontWeight: '700' },
  heroCaption: { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 4 },
  heroNext: { fontSize: 13, fontWeight: '600', color: '#FFFFFF', marginTop: 10, lineHeight: 19 },
  heroLocation: { fontSize: 11, color: 'rgba(255,255,255,0.8)', marginTop: 7, lineHeight: 16 },
  progressHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22 },
  progressTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  progressCount: { color: '#FFFFFF', fontSize: 25, fontWeight: '700' },
  progressTotal: { color: 'rgba(255,255,255,0.6)', fontSize: 15 },
  prayerDots: { flexDirection: 'row', marginTop: 16 },
  prayerDotItem: { flex: 1, minWidth: 0, alignItems: 'center', gap: 7, paddingVertical: 6 },
  prayerCheck: { height: 34, width: 34, borderRadius: 17, borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  prayerCheckDone: { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
  dotLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 10, fontWeight: '600' },
  promo: {
    marginTop: 16,
    borderRadius: 20,
    borderWidth: 1,
    paddingLeft: 14,
    paddingVertical: 8,
    paddingRight: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowOpacity: 1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  promoAction: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  promoClose: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  promoIcon: { height: 38, width: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  promoTitle: { fontSize: 13, fontWeight: '700' },
  promoText: { fontSize: 11, marginTop: 3 },
  flex: { flex: 1 },
  quickRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 22 },
  quickItem: { alignItems: 'center', gap: 8, flex: 1, minWidth: 0 },
  quickIcon: { height: 52, width: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  quickLabel: { fontSize: 10, fontWeight: '500', textAlign: 'center', lineHeight: 13 },
  sectionHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: 28,
    marginBottom: 11,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', letterSpacing: -0.3 },
  sectionLink: { fontSize: 11.5, fontWeight: '600' },
  chartCard: {
    height: 128,
    borderRadius: 20,
    borderWidth: 1,
    padding: 17,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    shadowOpacity: 1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  chartValue: { fontSize: 27, fontWeight: '700', letterSpacing: -1 },
  chartCaption: { fontSize: 11.5, marginTop: 3 },
  chartDelta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 9 },
  chartDeltaText: { fontSize: 10.5, fontWeight: '600' },
  chart: { height: 66, flexDirection: 'row', gap: 6, alignItems: 'flex-end' },
  bar: { width: 7, borderRadius: 4 },
  lesson: {
    borderRadius: 20,
    borderWidth: 1,
    minHeight: 93,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    shadowOpacity: 1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  lessonBadge: { height: 44, width: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  lessonText: { flex: 1 },
  lessonOverline: { fontSize: 9, fontWeight: '700', letterSpacing: 0.7 },
  lessonTitle: { fontSize: 14.5, fontWeight: '600', marginTop: 4 },
  lessonSub: { fontSize: 11.5, marginTop: 3 },
  lessonBody: { fontSize: 14, lineHeight: 21 },
  notificationRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  duaArabic: { fontSize: 20, lineHeight: 34, textAlign: 'right', fontWeight: '600' },
  duaDoneButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    height: 48,
    marginTop: 20,
  },
  duaDoneButtonText: { fontSize: 13.5, fontWeight: '700' },
});

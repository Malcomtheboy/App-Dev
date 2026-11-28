import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Sheet } from '@/components/sheet';
import { useConnectedCircle } from '@/hooks/use-connected-circle';
import { usePrayerTimes } from '@/hooks/use-prayer-times';
import { useReminders } from '@/hooks/use-reminders';
import { useWeekPrayerStats } from '@/hooks/use-week-prayer-stats';
import { usePrayerGoals } from '@/hooks/use-prayer-goals';
import { addGoal as saveGoal, completeGoalStep, type Goal } from '@/services/goals';
import { auth } from '@/services/firebase';
import { notificationsSupported, scheduleDailyReminder, sendCelebration } from '@/services/notifications';
import { addDays, daysElapsedThisWeek, startOfWeek } from '@/services/date-key';
import { getDuaConsistency } from '@/services/dua-log';
import { getFajrOnTimeRate } from '@/services/prayer-log';
import { recordCompletion } from '@/services/progress-stats';
import { getVersesReadInRange } from '@/services/reading-log';
import { useTheme } from '@/theme/theme-context';
import type { ThemeColors } from '@/theme/colors';

type IconName = keyof typeof Ionicons.glyphMap;
type ShortcutKey = 'goal' | 'reminders' | 'circles';
type WatchItem = { icon: IconName; title: string; subtitle: string; value: string; delta: string; up: boolean };

const shortcuts: { key: ShortcutKey; icon: IconName; title: string; subtitle: string }[] = [
  { key: 'goal', icon: 'flag-outline', title: 'Set a goal', subtitle: 'Build a habit that sticks' },
  { key: 'reminders', icon: 'alarm-outline', title: 'Reminders', subtitle: 'Never miss a prayer' },
  { key: 'circles', icon: 'link-outline', title: 'Connected circles', subtitle: 'Link friends & family' },
];

const prayerNames = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const;

function scoreCaption(score: number) {
  if (score >= 80) return 'Beautiful consistency. Keep going.';
  if (score >= 50) return 'You are building consistency.';
  if (score > 0) return 'A steady start. Every prayer counts.';
  return 'Check off a prayer on Home to begin.';
}

function formatDelta(diff: number, suffix: string) {
  return `${diff >= 0 ? '+' : ''}${diff}${suffix}`;
}

function makeInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return `RIHLA-${code}`;
}

export default function ProgressScreen() {
  const { colors } = useTheme();
  const { times } = usePrayerTimes();
  const { settings: reminderSettings, setPrayer } = useReminders(times);
  const { log, goals, ready: goalsReady, error: syncError, offline } = usePrayerGoals();
  const week = useWeekPrayerStats(log);
  const [goalBusy, setGoalBusy] = useState<string | null>(null);
  const [activeSheet, setActiveSheet] = useState<ShortcutKey | null>(null);
  const { openGoal } = useLocalSearchParams<{ openGoal?: string }>();
  const router = useRouter();
  useFocusEffect(useCallback(() => {
    if (openGoal === '1') {
      setActiveSheet('goal');
      router.setParams({ openGoal: undefined });
    }
  }, [openGoal, router]));
  const closeSheet = () => setActiveSheet(null);

  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState(3);
  const [goalRemind, setGoalRemind] = useState(false);

  const [reminderBusy, setReminderBusy] = useState<string | null>(null);

  const { circle, addMember: addCircleMember } = useConnectedCircle();
  const [circleInput, setCircleInput] = useState('');
  const [myCode] = useState(makeInviteCode);
  const [redeemCode, setRedeemCode] = useState('');
  const [connecting, setConnecting] = useState(false);

  const [watchlist, setWatchlist] = useState<WatchItem[]>([]);

  const loadWatchlist = useCallback(async () => {
    const now = new Date();
    const weekStart = startOfWeek(now);
    const elapsed = daysElapsedThisWeek(now);
    const lastWeekStart = addDays(weekStart, -7);

    const [fajrNow, fajrPrev, versesNow, versesPrev, duaNow, duaPrev] = await Promise.all([
      getFajrOnTimeRate(log, weekStart, elapsed),
      getFajrOnTimeRate(log, lastWeekStart, 7),
      getVersesReadInRange(weekStart, elapsed),
      getVersesReadInRange(lastWeekStart, 7),
      getDuaConsistency(weekStart, elapsed),
      getDuaConsistency(lastWeekStart, 7),
    ]);

    setWatchlist([
      {
        icon: 'time-outline',
        title: 'Fajr on time',
        subtitle: 'This week',
        value: `${fajrNow}%`,
        delta: formatDelta(fajrNow - fajrPrev, '%'),
        up: fajrNow >= fajrPrev,
      },
      {
        icon: 'book-outline',
        title: 'Verses read',
        subtitle: 'This week',
        value: String(versesNow),
        delta: formatDelta(versesNow - versesPrev, ''),
        up: versesNow >= versesPrev,
      },
      {
        icon: 'hand-left-outline',
        title: 'Dua consistency',
        subtitle: 'This week',
        value: `${duaNow}%`,
        delta: formatDelta(duaNow - duaPrev, '%'),
        up: duaNow >= duaPrev,
      },
    ]);
  }, [log]);

  useFocusEffect(useCallback(() => { loadWatchlist(); }, [loadWatchlist]));

  const markGoalDone = async (goal: Goal) => {
    if (goal.current >= goal.target || goalBusy) return;
    const uid = auth.currentUser?.uid;
    setGoalBusy(goal.id);
    try {
      const current = await completeGoalStep(goal);
      if (current === null || auth.currentUser?.uid !== uid) return;
      void recordCompletion().catch(() => Alert.alert('Activity not saved', 'Check your connection and try again.'));
      if (current >= goal.target) {
        Alert.alert('Goal completed', `You finished "${goal.name}" for this week. Nice work.`);
        void sendCelebration('Goal completed', `You finished "${goal.name}" for this week.`);
      }
    } catch {
      Alert.alert('Goal not updated', 'Connect to the internet and try again.');
    } finally {
      setGoalBusy(null);
    }
  };

  const addGoal = async () => {
    const name = goalName.trim();
    if (!name) {
      Alert.alert('Give your goal a name', 'e.g. "Read a page of tafsir daily"');
      return;
    }
    const { id, saved } = saveGoal({ name, target: goalTarget, current: 0, remindDaily: goalRemind });
    void saved.catch(() => Alert.alert('Goal not saved', 'Check your connection and try again.'));

    if (goalRemind) {
      const scheduled = await scheduleDailyReminder({
        id: `goal-${id}`,
        title: 'Goal reminder',
        body: 'Have you worked on your goal today?',
        hour: 20,
        minute: 0,
      });
      if (!scheduled && notificationsSupported) {
        Alert.alert('Reminder not set', "We couldn't schedule a notification. Check notification permissions in Settings.");
      }
    }

    setGoalName('');
    setGoalTarget(3);
    setGoalRemind(false);
    closeSheet();
    Alert.alert('Goal added', `"${name}" is on your list. Changes sync when connected.`);
  };

  const toggleReminder = async (prayer: (typeof prayerNames)[number], value: boolean) => {
    setReminderBusy(prayer);
    const result = await setPrayer(prayer, value);
    if (result === 'denied') {
      Alert.alert('Notifications are off', 'Allow notifications for Rihla in Settings to get prayer reminders.');
    } else if (result === 'no-times') {
      Alert.alert('Location needed', "Rihla needs your location to work out today's prayer times before it can remind you.");
    }
    setReminderBusy(null);
  };

  const addToCircle = () => {
    const name = circleInput.trim();
    if (!name) return;
    addCircleMember(name);
    setCircleInput('');
  };

  const copyCode = async () => {
    await Clipboard.setStringAsync(myCode);
    Alert.alert('Copied', 'Your invite code is on your clipboard.');
  };

  const redeemInvite = () => {
    const code = redeemCode.trim().toUpperCase();
    if (!code) return;
    Alert.alert('Invite codes are coming soon', 'Linking with friends will switch on once accounts sync online. You can still add people by name below.');
    setConnecting(false);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.kicker, { color: colors.accent }]}>THIS WEEK</Text>
        <Text style={[styles.heading, { color: colors.textPrimary }]}>Progress, made visible.</Text>

        <LinearGradient
          colors={colors.heroGradient as [string, string, string]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.hero, { shadowColor: colors.heroShadow }]}
        >
          <Ionicons name="moon-outline" size={72} color="rgba(255,255,255,0.07)" style={styles.heroEmblem} />
          <View>
            <Text style={styles.heroLabel}>WEEKLY SCORE</Text>
            <View style={styles.scoreRow}>
              <Text style={styles.score}>{week.score}</Text>
              <Text style={styles.scoreSmall}>%</Text>
            </View>
            <Text style={styles.heroCaption}>{scoreCaption(week.score)}</Text>
          </View>
          <View style={styles.ring}>
            <Text style={styles.ringText}>
              {week.delta === null ? 'New' : `${week.delta >= 0 ? '+' : ''}${week.delta}%`}
            </Text>
            <Text style={styles.ringSub}>{week.delta === null ? 'first week' : 'vs last week'}</Text>
          </View>
        </LinearGradient>

        <View style={[styles.chartCard, { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.cardShadow }]}>
          <View style={styles.chartHead}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Prayer rhythm</Text>
            <Text style={[styles.tag, { color: colors.accent, backgroundColor: colors.accentTint }]}>7 days</Text>
          </View>
          <View style={styles.graph}>
            {week.counts.map((count, i) => (
              <View key={i} style={styles.graphBarWrap}>
                <View
                  style={[
                    styles.graphBar,
                    {
                      height: 8 + (count / prayerNames.length) * 70,
                      backgroundColor: count > 0 ? colors.accent : colors.background,
                      borderColor: count > 0 || i === week.todayIndex ? colors.accent : colors.border,
                      opacity: count > 0 && i !== week.todayIndex ? 0.55 : 1,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.day,
                    i === week.todayIndex
                      ? { color: colors.accent, fontWeight: '700' }
                      : { color: colors.textTertiary },
                  ]}
                >
                  {['M', 'T', 'W', 'T', 'F', 'S', 'S'][i]}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={[styles.section, { color: colors.textPrimary }]}>Shortcuts</Text>
        <View style={[styles.groupCard, { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.cardShadow }]}>
          {shortcuts.map((item, index) => (
            <TouchableOpacity
              key={item.title}
              onPress={() => setActiveSheet(item.key)}
              style={[styles.shortcutRow, index !== shortcuts.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}
            >
              <View style={[styles.shortcutIcon, { backgroundColor: colors.iconCircle, borderColor: colors.iconBorder }]}>
                <Ionicons name={item.icon} size={18} color={colors.textSecondary} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.shortcutTitle, { color: colors.textPrimary }]}>{item.title}</Text>
                <Text style={[styles.shortcutSubtitle, { color: colors.textSecondary }]}>{item.subtitle}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.sectionHeading}>
          <Text style={[styles.section, { color: colors.textPrimary, marginTop: 0 }]}>Watchlist</Text>
          <Text style={[styles.sectionLink, { color: colors.textSecondary }]}>See all</Text>
        </View>
        <View style={[styles.watchlistCard, { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.cardShadow }]}>
          {watchlist.map((item, index) => (
            <View
              key={item.title}
              style={[styles.watchRow, index !== watchlist.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}
            >
              <View style={[styles.watchIcon, { backgroundColor: colors.iconCircle, borderColor: colors.iconBorder }]}>
                <Ionicons name={item.icon} size={15} color={colors.textSecondary} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.watchTitle, { color: colors.textPrimary }]}>{item.title}</Text>
                <Text style={[styles.watchSubtitle, { color: colors.textSecondary }]}>{item.subtitle}</Text>
              </View>
              <View style={styles.watchValueWrap}>
                <Text style={[styles.watchValue, { color: colors.textPrimary }]}>{item.value}</Text>
                <Text style={[styles.watchDelta, { color: item.up ? colors.positive : colors.negative }]}>{item.delta}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.sectionHeading}>
          <Text style={[styles.section, { color: colors.textPrimary, marginTop: 0 }]}>This week</Text>
          <TouchableOpacity onPress={() => setActiveSheet('goal')}>
            <Text style={[styles.sectionLink, { color: colors.accent }]}>+ Add goal</Text>
          </TouchableOpacity>
        </View>
        {!!syncError && <Text style={{ color: colors.negative }}>{syncError}</Text>}
        {offline && <Text style={{ color: colors.textSecondary }}>Offline: keep the app open until changes sync. Updating goal progress requires internet.</Text>}
        {!goalsReady && <Text style={{ color: colors.textSecondary }}>Loading goals…</Text>}
        {goalsReady && goals.map((goal) => (
          <GoalCard key={goal.id} goal={goal} colors={colors} onMarkDone={() => markGoalDone(goal)} />
        ))}
      </ScrollView>

      <Sheet visible={activeSheet === 'goal'} onClose={closeSheet} title="Set a goal">
        <Text style={[styles.sheetLabel, { color: colors.textSecondary }]}>GOAL</Text>
        <TextInput
          value={goalName}
          onChangeText={setGoalName}
          placeholder="e.g. Read a page of tafsir daily"
          placeholderTextColor={colors.textTertiary}
          style={[styles.sheetInput, { backgroundColor: colors.iconCircle, borderColor: colors.border, color: colors.textPrimary }]}
        />

        <Text style={[styles.sheetLabel, { color: colors.textSecondary, marginTop: 18 }]}>TIMES PER WEEK</Text>
        <View style={styles.stepperRow}>
          <TouchableOpacity
            onPress={() => setGoalTarget((v) => Math.max(1, v - 1))}
            style={[styles.stepperBtn, { backgroundColor: colors.iconCircle, borderColor: colors.border }]}
          >
            <Ionicons name="remove" size={18} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.stepperValue, { color: colors.textPrimary }]}>{goalTarget}</Text>
          <TouchableOpacity
            onPress={() => setGoalTarget((v) => Math.min(7, v + 1))}
            style={[styles.stepperBtn, { backgroundColor: colors.iconCircle, borderColor: colors.border }]}
          >
            <Ionicons name="add" size={18} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <View style={[styles.remindRow, { borderColor: colors.border }]}>
          <View style={styles.flex}>
            <Text style={[styles.groupLabel, { color: colors.textPrimary }]}>Remind me daily</Text>
            <Text style={[styles.badgeDescription, { color: colors.textSecondary }]}>
              {notificationsSupported ? 'A nudge every evening at 8 PM' : 'Works once you open Rihla on your phone'}
            </Text>
          </View>
          <Switch value={goalRemind} onValueChange={setGoalRemind} trackColor={{ true: colors.accent, false: colors.border }} thumbColor="#FFFFFF" />
        </View>

        <TouchableOpacity style={[styles.sheetPrimary, { backgroundColor: colors.accent }]} onPress={addGoal}>
          <Text style={[styles.sheetPrimaryText, { color: colors.accentOn }]}>Add goal</Text>
        </TouchableOpacity>
      </Sheet>

      <Sheet visible={activeSheet === 'reminders'} onClose={closeSheet} title="Reminders">
        <Text style={[styles.sheetIntro, { color: colors.textSecondary }]}>
          {notificationsSupported
            ? "Get a nudge at each prayer's calculated time, based on your current location."
            : "Notifications aren't available in this preview. They'll work once Rihla is running on your phone."}
        </Text>
        {prayerNames.map((prayer, index) => (
          <View
            key={prayer}
            style={[styles.reminderRow, index !== prayerNames.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}
          >
            <Text style={[styles.reminderName, { color: colors.textPrimary }]}>{prayer}</Text>
            <Switch
              value={reminderSettings.prayers[prayer]}
              disabled={reminderBusy === prayer}
              onValueChange={(value) => toggleReminder(prayer, value)}
              trackColor={{ true: colors.accent, false: colors.border }}
              thumbColor="#FFFFFF"
            />
          </View>
        ))}
      </Sheet>

      <Sheet visible={activeSheet === 'circles'} onClose={closeSheet} title="Connected circles">
        <Text style={[styles.sheetIntro, { color: colors.textSecondary }]}>
          Share your code so a friend can add you, or enter theirs to connect.
        </Text>

        <Text style={[styles.sheetLabel, { color: colors.textSecondary }]}>YOUR CODE</Text>
        <View style={[styles.codeCard, { backgroundColor: colors.iconCircle, borderColor: colors.border }]}>
          <Text style={[styles.codeText, { color: colors.textPrimary }]}>{myCode}</Text>
          <TouchableOpacity style={[styles.codeCopy, { backgroundColor: colors.accent }]} onPress={copyCode}>
            <Ionicons name="copy-outline" size={16} color={colors.accentOn} />
          </TouchableOpacity>
        </View>

        <Text style={[styles.sheetLabel, { color: colors.textSecondary, marginTop: 18 }]}>ENTER A CODE</Text>
        <View style={styles.circleRow}>
          <TextInput
            value={redeemCode}
            onChangeText={setRedeemCode}
            placeholder="e.g. RIHLA-7XQ2K"
            placeholderTextColor={colors.textTertiary}
            autoCapitalize="characters"
            style={[styles.circleInput, { backgroundColor: colors.iconCircle, borderColor: colors.border, color: colors.textPrimary }]}
            onSubmitEditing={redeemInvite}
            returnKeyType="done"
          />
          <TouchableOpacity style={[styles.circleAdd, { backgroundColor: colors.accent }]} onPress={redeemInvite} disabled={connecting}>
            <Ionicons name={connecting ? 'ellipsis-horizontal' : 'checkmark'} size={20} color={colors.accentOn} />
          </TouchableOpacity>
        </View>

        <Text style={[styles.sheetLabel, { color: colors.textSecondary, marginTop: 18 }]}>CONNECTED ({circle.length})</Text>
        <View style={styles.circleAddByName}>
          <TextInput
            value={circleInput}
            onChangeText={setCircleInput}
            placeholder="Or just add a name"
            placeholderTextColor={colors.textTertiary}
            style={[styles.circleInput, { backgroundColor: colors.iconCircle, borderColor: colors.border, color: colors.textPrimary }]}
            onSubmitEditing={addToCircle}
            returnKeyType="done"
          />
          <TouchableOpacity style={[styles.circleAdd, { backgroundColor: colors.iconCircle, borderWidth: 1, borderColor: colors.border }]} onPress={addToCircle}>
            <Ionicons name="add" size={20} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
        {circle.map((name) => (
          <View key={name} style={styles.circleItem}>
            <View style={[styles.circleAvatar, { backgroundColor: colors.accentTint }]}>
              <Text style={[styles.circleAvatarText, { color: colors.accent }]}>{name.charAt(0).toUpperCase()}</Text>
            </View>
            <Text style={[styles.circleName, { color: colors.textPrimary }]}>{name}</Text>
          </View>
        ))}
      </Sheet>
    </SafeAreaView>
  );
}

function GoalCard({ goal, colors, onMarkDone }: { goal: Goal; colors: ThemeColors; onMarkDone: () => void }) {
  const percent = Math.min(100, Math.round((goal.current / goal.target) * 100));
  const complete = goal.current >= goal.target;

  return (
    <View style={[styles.goal, { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.cardShadow }]}>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Text style={[styles.name, { color: colors.textPrimary }]}>{goal.name}</Text>
          {complete ? (
            <View style={styles.completeTag}>
              <Ionicons name="checkmark-circle" size={13} color={colors.positive} />
              <Text style={[styles.completeTagText, { color: colors.positive }]}>Completed</Text>
            </View>
          ) : goal.remindDaily ? (
            <View style={styles.completeTag}>
              <Ionicons name="alarm-outline" size={12} color={colors.textTertiary} />
              <Text style={[styles.completeTagText, { color: colors.textTertiary }]}>Daily reminder on</Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.amount, { color: colors.accent }]}>
          {goal.current} / {goal.target}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.border }]}>
        <View style={[styles.fill, { width: `${percent}%`, backgroundColor: colors.accent }]} />
      </View>
      {!complete && (
        <TouchableOpacity style={[styles.markDone, { borderColor: colors.border }]} onPress={onMarkDone}>
          <Ionicons name="add-circle-outline" size={16} color={colors.accent} />
          <Text style={[styles.markDoneText, { color: colors.accent }]}>Mark today done</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 18, paddingBottom: 120 },
  flex: { flex: 1 },
  kicker: { fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  heading: { fontSize: 28, fontWeight: '700', letterSpacing: -0.8, marginTop: 6, marginBottom: 20 },
  hero: {
    borderRadius: 26,
    padding: 22,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    overflow: 'hidden',
    shadowOpacity: 1,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 14 },
    elevation: 8,
  },
  heroEmblem: { position: 'absolute', top: -10, left: -6 },
  heroLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1.4, color: 'rgba(255,255,255,0.75)' },
  scoreRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 10 },
  score: { fontSize: 42, fontWeight: '700', color: '#FFFFFF', letterSpacing: -1.5, lineHeight: 48 },
  scoreSmall: { fontSize: 20, fontWeight: '600', color: 'rgba(255,255,255,0.6)', marginLeft: 7, marginBottom: 7 },
  heroCaption: { fontSize: 12, color: 'rgba(255,255,255,0.72)', marginTop: 4 },
  ring: { height: 74, width: 74, borderRadius: 37, borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center' },
  ringText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  ringSub: { fontSize: 8, color: 'rgba(255,255,255,0.65)', marginTop: 2 },
  chartCard: {
    marginTop: 12,
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    shadowOpacity: 1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  chartHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  tag: { fontSize: 10, fontWeight: '700', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 12 },
  graph: { height: 116, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingTop: 18 },
  graphBarWrap: { alignItems: 'center', justifyContent: 'flex-end', height: 98 },
  graphBar: { width: 16, borderRadius: 8, borderWidth: 1 },
  day: { fontSize: 10, marginTop: 8 },
  section: { fontSize: 17, fontWeight: '700', marginTop: 28, marginBottom: 11 },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 28, marginBottom: 11 },
  sectionLink: { fontSize: 11.5, fontWeight: '700' },
  groupCard: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    shadowOpacity: 1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  shortcutRow: { paddingVertical: 13, flexDirection: 'row', alignItems: 'center', gap: 12 },
  shortcutIcon: { height: 38, width: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  shortcutTitle: { fontSize: 14, fontWeight: '600' },
  shortcutSubtitle: { fontSize: 11, marginTop: 3 },
  watchlistCard: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    shadowOpacity: 1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  watchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  watchIcon: { height: 32, width: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  watchTitle: { fontSize: 13, fontWeight: '600' },
  watchSubtitle: { fontSize: 11, marginTop: 3 },
  watchValueWrap: { alignItems: 'flex-end' },
  watchValue: { fontSize: 13, fontWeight: '700' },
  watchDelta: { fontSize: 11, fontWeight: '700', marginTop: 3 },
  goal: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    marginBottom: 9,
    shadowOpacity: 1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  name: { fontSize: 14, fontWeight: '600' },
  amount: { fontSize: 12, fontWeight: '700' },
  track: { height: 5, borderRadius: 9, overflow: 'hidden', marginTop: 14 },
  fill: { height: '100%', borderRadius: 9 },
  completeTag: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 5 },
  completeTagText: { fontSize: 10.5, fontWeight: '700' },
  markDone: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, borderTopWidth: 1, paddingTop: 12 },
  markDoneText: { fontSize: 12.5, fontWeight: '700' },

  sheetIntro: { fontSize: 13, lineHeight: 19, marginBottom: 14 },
  sheetLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  sheetInput: { height: 48, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, marginTop: 8, fontSize: 14 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 10 },
  stepperBtn: { height: 40, width: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  stepperValue: { fontSize: 20, fontWeight: '700', minWidth: 24, textAlign: 'center' },
  remindRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20, paddingTop: 16, borderTopWidth: 1 },
  groupLabel: { fontSize: 14, fontWeight: '600' },
  badgeDescription: { fontSize: 11.5, marginTop: 3 },
  sheetPrimary: { height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 24 },
  sheetPrimaryText: { fontSize: 14, fontWeight: '700' },
  reminderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 },
  reminderName: { fontSize: 14, fontWeight: '600' },
  codeCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderRadius: 14, padding: 14, marginTop: 8 },
  codeText: { fontSize: 15, fontWeight: '700', letterSpacing: 1 },
  codeCopy: { height: 34, width: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  circleRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  circleAddByName: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  circleInput: { flex: 1, height: 48, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 14 },
  circleAdd: { height: 48, width: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  circleItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  circleAvatar: { height: 34, width: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  circleAvatarText: { fontSize: 13, fontWeight: '700' },
  circleName: { fontSize: 14, fontWeight: '600' },
});

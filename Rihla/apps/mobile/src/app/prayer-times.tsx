import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Prayer } from 'adhan';
import { useState } from 'react';
import * as Location from 'expo-location';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Sheet } from '@/components/sheet';
import { calculationMethods, usePrayerTimes } from '@/hooks/use-prayer-times';
import { formatClock as formatTime, formatCountdown } from '@/services/time-format';
import { validJumuah } from '@/services/prayer-time-settings';
import { useTheme } from '@/theme/theme-context';

type IconName = keyof typeof Ionicons.glyphMap;
type PrayerName = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha' | 'none';

const prayerMeta: { key: Exclude<PrayerName, 'none'>; label: string; icon: IconName }[] = [
  { key: Prayer.Fajr, label: 'Fajr', icon: 'moon-outline' },
  { key: Prayer.Sunrise, label: 'Sunrise', icon: 'partly-sunny-outline' },
  { key: Prayer.Dhuhr, label: 'Dhuhr', icon: 'sunny-outline' },
  { key: Prayer.Asr, label: 'Asr', icon: 'sunny' },
  { key: Prayer.Maghrib, label: 'Maghrib', icon: 'cloudy-night-outline' },
  { key: Prayer.Isha, label: 'Isha', icon: 'moon' },
];


export default function PrayerTimesScreen() {
  const { colors } = useTheme();
  const { place, loading, message, retry, now, method, setMethod, times, nextPrayer: next, jumuah, setJumuah, manualLocation, setManualLocation, clearManualLocation } = usePrayerTimes();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [jumuahOpen, setJumuahOpen] = useState(false);
  const [jumuahInput, setJumuahInput] = useState('');
  const [manualPlaceInput, setManualPlaceInput] = useState('');
  const [savingManualPlace, setSavingManualPlace] = useState(false);

  const saveManualPlace = async () => {
    const query = manualPlaceInput.trim();
    if (!query) {
      Alert.alert('Enter a city', 'Add a city and country, such as Oslo, Norway.');
      return;
    }
    setSavingManualPlace(true);
    try {
      const [result] = await Location.geocodeAsync(query);
      if (!result) {
        Alert.alert('Place not found', 'Try a city and country, such as Oslo, Norway.');
        return;
      }
      await setManualLocation({ latitude: result.latitude, longitude: result.longitude, label: query });
      Alert.alert('Location saved', `Prayer times will use ${query}.`);
    } catch {
      Alert.alert('Could not set this city', 'Check the spelling and your connection, then try again.');
    } finally {
      setSavingManualPlace(false);
    }
  };

  const nextPrayer = next?.name ?? Prayer.None;
  const currentPrayer = times?.currentPrayer(now) ?? Prayer.None;
  const nextTime = next?.time ?? null;
  const countdown = nextTime ? formatCountdown(nextTime.getTime() - now.getTime()) : null;
  const nextLabel = next?.tomorrow ? "Tomorrow's Fajr" : prayerMeta.find((p) => p.key === nextPrayer)?.label ?? '';
  const methodLabel = calculationMethods.find((m) => m.key === method)?.label ?? '';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={[styles.back, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Ionicons name="chevron-back" size={21} color={colors.textPrimary} />
          </TouchableOpacity>
          <View>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Prayer times</Text>
            <Text style={[styles.brand, { color: colors.textTertiary }]}>
              {place ?? (loading ? 'Locating…' : 'RIHLA')}
            </Text>
          </View>
          <View style={[styles.logoMark, { backgroundColor: colors.accentTint, borderColor: colors.accent }]}>
            <Ionicons name="moon-outline" size={17} color={colors.accent} />
          </View>
        </View>

        <View style={styles.settingsIntro}>
          <Text style={[styles.settingsTitle, { color: colors.textPrimary }]}>Prayer settings</Text>
          <Text style={[styles.methodValue, { color: colors.textSecondary }]}>Change your calculation method, Jumu’ah time or location below.</Text>
        </View>

        <View style={[styles.locationSettings, { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.cardShadow }]}>
          <View style={styles.locationHeading}>
            <View style={[styles.prayerIcon, { backgroundColor: colors.iconCircle, borderColor: colors.iconBorder }]}><Ionicons name="location-outline" size={17} color={colors.accent} /></View>
            <View style={styles.flex}>
              <Text style={[styles.prayerName, { color: colors.textPrimary }]}>Prayer location</Text>
              <Text style={[styles.methodValue, { color: colors.textSecondary }]}>{manualLocation ? `${place ?? manualLocation.label} · set manually` : place ?? (loading ? 'Finding your location…' : 'No location set')}</Text>
            </View>
          </View>
          <Text style={[styles.locationHelp, { color: colors.textSecondary }]}>No location permission? Enter your city instead. This works without sharing your device location.</Text>
          <TextInput
            value={manualPlaceInput}
            onChangeText={setManualPlaceInput}
            placeholder="City and country, e.g. Oslo, Norway"
            placeholderTextColor={colors.textTertiary}
            returnKeyType="search"
            onSubmitEditing={() => void saveManualPlace()}
            style={[styles.locationInput, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.background }]}
            accessibilityLabel="Enter a city and country for prayer times"
          />
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Set prayer location manually"
            disabled={savingManualPlace}
            onPress={() => void saveManualPlace()}
            style={[styles.locationSave, { backgroundColor: colors.accent, opacity: savingManualPlace ? 0.7 : 1 }]}
          >
            {savingManualPlace ? <ActivityIndicator color={colors.accentOn} /> : <Text style={[styles.retryText, { color: colors.accentOn }]}>Use this city</Text>}
          </TouchableOpacity>
          {manualLocation && <TouchableOpacity accessibilityRole="button" onPress={() => void clearManualLocation().catch(() => Alert.alert('Could not update location', 'Please try again.'))} style={styles.locationReset}><Text style={[styles.locationResetText, { color: colors.accent }]}>Switch to device location</Text></TouchableOpacity>}
        </View>

        <TouchableOpacity
          style={[styles.methodRow, { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.cardShadow }]}
          onPress={() => setPickerOpen(true)}
        >
          <View style={[styles.prayerIcon, { backgroundColor: colors.iconCircle, borderColor: colors.iconBorder }]}>
            <Ionicons name="options-outline" size={17} color={colors.textSecondary} />
          </View>
          <View style={styles.flex}>
            <Text style={[styles.prayerName, { color: colors.textPrimary }]}>Calculation method</Text>
            <Text style={[styles.methodValue, { color: colors.textSecondary }]}>{methodLabel}</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
        </TouchableOpacity>
        <Text style={[styles.methodValue, { color: colors.textSecondary, marginTop: 10, lineHeight: 17 }]}>Times are calculated for your location. At high latitudes, Fajr and Isha may use an estimate; check your local mosque’s timetable.</Text>

        <TouchableOpacity style={[styles.methodRow, { backgroundColor: colors.surface, borderColor: colors.border }]} onPress={() => { setJumuahInput(jumuah); setJumuahOpen(true); }} accessibilityRole="button" accessibilityLabel="Set your mosque's Jumu'ah time">
          <View style={[styles.prayerIcon, { backgroundColor: colors.iconCircle, borderColor: colors.iconBorder }]}><Ionicons name="people-outline" size={17} color={colors.textSecondary} /></View>
          <View style={styles.flex}>
            <Text style={[styles.prayerName, { color: colors.textPrimary }]}>Jumu’ah</Text>
            <Text style={[styles.methodValue, { color: colors.textSecondary }]}>{jumuah ? `Your saved mosque time: ${jumuah}` : 'Add the time from your mosque'}</Text>
            <Text style={[styles.methodValue, { color: colors.textSecondary }]}>Times vary by mosque. Check before you go.</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
        </TouchableOpacity>
        {times && <TouchableOpacity onPress={retry} accessibilityRole="button"><Text style={[styles.methodValue, { color: colors.accent, marginTop: 16 }]}>Refresh location</Text></TouchableOpacity>}


        {next && (
          <LinearGradient
            colors={colors.heroGradient as [string, string, string]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.hero, { shadowColor: colors.heroShadow }]}
          >
            <Ionicons name="moon-outline" size={72} color="rgba(255,255,255,0.07)" style={styles.heroEmblem} />
            <Text style={styles.heroLabel}>{countdown ? `NEXT PRAYER · IN ${countdown.toUpperCase()}` : 'NEXT PRAYER'}</Text>
            <Text style={styles.heroPrayer}>{nextLabel}</Text>
            {nextTime && <Text style={styles.heroTime}>{formatTime(nextTime)}</Text>}
          </LinearGradient>
        )}

        {loading && !times && (
          <View style={[styles.loadingCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ActivityIndicator color={colors.accent} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Finding your prayer times…</Text>
          </View>
        )}

        {times && (
          <View style={[styles.groupCard, { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.cardShadow }]}>
            {prayerMeta.map((prayer, index) => {
              const time = times.timeForPrayer(prayer.key);
              if (!time) return null;
              const isNext = !next?.tomorrow && prayer.key === nextPrayer;
              const isNow = prayer.key === currentPrayer;
              return (
                <View
                  key={prayer.label}
                  style={[
                    styles.prayerRow,
                    index !== prayerMeta.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
                    isNext && { backgroundColor: colors.accentTint, marginHorizontal: -14, paddingHorizontal: 14, borderRadius: 14 },
                  ]}
                >
                  <View style={[styles.prayerIcon, { backgroundColor: colors.iconCircle, borderColor: colors.iconBorder }]}>
                    <Ionicons name={prayer.icon} size={17} color={isNext ? colors.accent : colors.textSecondary} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={[styles.prayerName, { color: colors.textPrimary }]}>{prayer.label}</Text>
                    {isNow && <Text style={[styles.prayerTag, { color: colors.accent }]}>Current</Text>}
                    {isNext && <Text style={[styles.prayerTag, { color: colors.accent }]}>Next</Text>}
                  </View>
                  <Text style={[styles.prayerTime, { color: colors.textPrimary }]}>{formatTime(time)}</Text>
                </View>
              );
            })}
          </View>
        )}

        {message && (
          <>
            <View style={[styles.notice, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Ionicons name="location-outline" size={22} color={colors.streakIcon} />
              <View style={styles.flex}>
              <Text style={[styles.noticeTitle, { color: colors.textPrimary }]}>Prayer times unavailable</Text>
                <Text style={[styles.noticeText, { color: colors.textSecondary }]}>{message}</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={retry}
              style={[styles.retry, { backgroundColor: colors.accent }]}
            >
              <Text style={[styles.retryText, { color: colors.accentOn }]}>Try again</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>

      <Sheet visible={pickerOpen} onClose={() => setPickerOpen(false)} title="Calculation method">
        {calculationMethods.map((m) => (
          <TouchableOpacity
            key={m.key}
            style={styles.methodOption}
            onPress={() => {
              void setMethod(m.key).catch(() => Alert.alert('Could not save', 'Please try again.'));
              setPickerOpen(false);
            }}
          >
            <Text style={[styles.methodOptionText, { color: colors.textPrimary }]}>{m.label}</Text>
            {m.key === method && <Ionicons name="checkmark-circle" size={20} color={colors.accent} />}
          </TouchableOpacity>
        ))}
      </Sheet>
      <Sheet visible={jumuahOpen} onClose={() => setJumuahOpen(false)} title="Your mosque’s Jumu’ah time">
        <Text style={{ color: colors.textSecondary, marginBottom: 14 }}>Enter the time announced by your mosque. It may change between weeks and locations.</Text>
        <TextInput value={jumuahInput} onChangeText={setJumuahInput} placeholder="HH:MM (24-hour)" placeholderTextColor={colors.textTertiary} keyboardType="numbers-and-punctuation" style={[styles.jumuahInput, { color: colors.textPrimary, borderColor: colors.border }]} accessibilityLabel="Jumu'ah time, hours and minutes" />
        <TouchableOpacity style={[styles.retry, { backgroundColor: colors.accent }]} onPress={() => {
          const value = jumuahInput.trim();
          if (value && !validJumuah(value)) { Alert.alert('Check the time', 'Enter a time in 24-hour format, for example 13:30.'); return; }
          void setJumuah(value).then(() => setJumuahOpen(false)).catch(() => Alert.alert('Could not save', 'Please try again.'));
        }}><Text style={[styles.retryText, { color: colors.accentOn }]}>Save time</Text></TouchableOpacity>
      </Sheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { width: '100%', maxWidth: 460, alignSelf: 'center', padding: 18, paddingBottom: 116 },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  logoMark: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  settingsIntro: { marginTop: 22 },
  settingsTitle: { fontSize: 15, fontWeight: '700' },
  locationSettings: { marginTop: 14, borderWidth: 1, borderRadius: 20, padding: 14, shadowOpacity: 1, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
  locationHeading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  locationHelp: { fontSize: 11.5, lineHeight: 17, marginTop: 12 },
  locationInput: { borderWidth: 1, borderRadius: 13, paddingHorizontal: 13, paddingVertical: 11, fontSize: 13, marginTop: 10 },
  locationSave: { height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  locationReset: { alignSelf: 'center', paddingVertical: 12 },
  locationResetText: { fontSize: 12, fontWeight: '700' },
  brand: { fontSize: 11, fontWeight: '600', textAlign: 'center', marginTop: 2 },
  hero: {
    borderRadius: 26,
    padding: 24,
    marginTop: 22,
    overflow: 'hidden',
    alignItems: 'center',
    shadowOpacity: 1,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 14 },
    elevation: 8,
  },
  heroEmblem: { position: 'absolute', top: -10, right: -6 },
  heroLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1.4, color: 'rgba(255,255,255,0.75)' },
  heroPrayer: { fontSize: 32, fontWeight: '700', letterSpacing: -1, color: '#FFFFFF', marginTop: 10 },
  heroTime: { fontSize: 15, fontWeight: '600', color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  loadingCard: {
    marginTop: 22,
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: { fontSize: 13 },
  groupCard: {
    marginTop: 18,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    shadowOpacity: 1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  prayerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  prayerIcon: { height: 34, width: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  prayerName: { fontSize: 14, fontWeight: '600' },
  prayerTag: { fontSize: 10.5, fontWeight: '700', marginTop: 2 },
  prayerTime: { fontSize: 15, fontWeight: '700' },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 13,
    shadowOpacity: 1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  methodValue: { fontSize: 11.5, marginTop: 3 },
  notice: { flexDirection: 'row', gap: 12, borderWidth: 1, borderRadius: 20, padding: 15, marginTop: 18 },
  noticeTitle: { fontSize: 13, fontWeight: '700' },
  noticeText: { fontSize: 12, lineHeight: 18, marginTop: 4 },
  retry: { height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 11 },
  retryText: { fontSize: 14, fontWeight: '700' },
  methodOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 },
  methodOptionText: { fontSize: 14, fontWeight: '600', flex: 1, marginRight: 12 },
  jumuahInput: { borderWidth: 1, borderRadius: 12, padding: 14, fontSize: 16 },
});

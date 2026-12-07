import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, type DimensionValue } from 'react-native';
import { PrayerSky } from '@/components/prayer-sky';
import { PRAYERS, type Prayer } from '@/services/prayer-log';
import { hasValidTimes, skyAt, type SkyTimes } from '@/services/sky';

type PrayerMomentumCardProps = {
  /** Today's prayer times. Without them (no location yet) the card falls back to the plain green gradient. */
  times: Partial<SkyTimes> | null;
  now: Date;
  done: Partial<Record<Prayer, unknown>>;
  onToggle: (prayer: Prayer) => void;
  onOpenSettings: () => void;
  /** The next-prayer block (name, time, countdown, place). Sits right on the sky, or in a glass panel on the plain card. */
  children: ReactNode;
  fallbackGradient: readonly [string, string, string];
  fallbackShadow: string;
};

/** How far above "Your prayers today" the hills start, so the heading and the prayer checks sit on the ground. */
const GROUND_ABOVE_HEADING = 10;

export function PrayerMomentumCard({
  times,
  now,
  done,
  onToggle,
  onOpenSettings,
  children,
  fallbackGradient,
  fallbackShadow,
}: PrayerMomentumCardProps) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [groundTop, setGroundTop] = useState<number | null>(null);
  const sky = hasValidTimes(times) ? skyAt(times, now) : null;
  const completed = PRAYERS.filter((p) => done[p]).length;
  const nowAt: DimensionValue | null = sky ? `${(sky.timeline / (PRAYERS.length - 1)) * 100}%` : null;

  const content = (
    <>
      <View style={styles.top}>
        <Text style={styles.label}>PRAYER MOMENTUM</Text>
        <TouchableOpacity style={styles.settings} onPress={onOpenSettings} accessibilityRole="button" accessibilityLabel="Prayer times and settings">
          <Ionicons name="options-outline" size={15} color="#FFFFFF" />
          <Text style={styles.settingsText}>Settings</Text>
        </TouchableOpacity>
      </View>

      <View style={sky ? styles.nextOnSky : styles.nextPanel}>{children}</View>

      <View
        style={styles.progressHeading}
        onLayout={(e) => setGroundTop(Math.round(e.nativeEvent.layout.y) - GROUND_ABOVE_HEADING)}
      >
        <View>
          <Text style={styles.progressTitle}>Your prayers today</Text>
          <Text style={styles.caption}>Tap a prayer to check it off</Text>
        </View>
        <Text style={styles.count}>
          {completed}
          <Text style={styles.total}> / {PRAYERS.length}</Text>
        </Text>
      </View>

      <View style={styles.checks}>
        {nowAt && (
          <View style={styles.timeline}>
            <View style={styles.track} />
            <View style={[styles.fill, { width: nowAt }]} />
            <View style={[styles.nowMarker, { left: nowAt }]} />
          </View>
        )}
        {PRAYERS.map((prayer) => {
          const isDone = !!done[prayer];
          return (
            <TouchableOpacity
              key={prayer}
              style={styles.checkItem}
              onPress={() => onToggle(prayer)}
              accessibilityRole="button"
              accessibilityLabel={`Mark ${prayer} ${isDone ? 'not done' : 'done'}`}
              accessibilityState={{ checked: isDone }}
            >
              <View
                style={[
                  styles.check,
                  isDone && styles.checkDone,
                  // open rings are filled with the ground colour so the timeline doesn't show through them
                  !isDone && sky && { backgroundColor: sky.hillNear },
                ]}
              >
                {isDone && <Ionicons name="checkmark" size={16} color="#07563e" />}
              </View>
              <Text style={styles.checkLabel}>{prayer}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </>
  );

  if (!sky) {
    return (
      <LinearGradient
        colors={fallbackGradient as [string, string, string]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.card, { shadowColor: fallbackShadow }]}
      >
        <Ionicons name="moon-outline" size={72} color="rgba(255,255,255,0.07)" style={styles.emblem} />
        {content}
      </LinearGradient>
    );
  }

  return (
    <View
      style={[styles.card, { backgroundColor: sky.top, shadowColor: 'rgba(16,24,48,0.32)' }]}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (!size || size.width !== width || size.height !== height) setSize({ width, height });
      }}
    >
      {size && groundTop !== null && <PrayerSky sky={sky} width={size.width} height={size.height} groundTop={groundTop} />}
      {content}
    </View>
  );
}

const shadow = {
  textShadowColor: 'rgba(0,0,0,0.3)',
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 6,
} as const;

const styles = StyleSheet.create({
  card: {
    borderRadius: 26,
    padding: 22,
    overflow: 'hidden',
    shadowOpacity: 1,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 14 },
    elevation: 8,
  },
  emblem: { position: 'absolute', top: -10, right: -6 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 10, fontWeight: '700', letterSpacing: 1.4, color: 'rgba(255,255,255,0.85)', ...shadow },
  settings: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  settingsText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  nextPanel: {
    marginTop: 20,
    padding: 16,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  nextOnSky: { marginTop: 18 },
  progressHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22 },
  progressTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', ...shadow },
  caption: { fontSize: 11, color: 'rgba(255,255,255,0.75)', marginTop: 4, ...shadow },
  count: { color: '#FFFFFF', fontSize: 25, fontWeight: '700', ...shadow },
  total: { color: 'rgba(255,255,255,0.6)', fontSize: 15 },
  checks: { flexDirection: 'row', marginTop: 16 },
  checkItem: { flex: 1, minWidth: 0, alignItems: 'center', gap: 7, paddingVertical: 6 },
  check: {
    height: 34,
    width: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  checkDone: { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
  checkLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 10, fontWeight: '600' },
  // the line runs between the centres of the first and last check (each check is a fifth of the row)
  timeline: { position: 'absolute', left: '10%', right: '10%', top: 6 + 17 - 1, height: 2, pointerEvents: 'none' },
  track: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.22)' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.6)' },
  // "now" is a small glowing dot on the line; at a prayer's time it tucks in behind that prayer's check
  nowMarker: {
    position: 'absolute',
    top: -3,
    width: 8,
    height: 8,
    marginLeft: -4,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
    shadowColor: '#FFFFFF',
    shadowOpacity: 0.9,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 0 },
  },
});

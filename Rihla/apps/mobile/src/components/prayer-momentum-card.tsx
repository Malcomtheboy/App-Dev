import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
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
  fallbackGradient: readonly [string, string, string];
  fallbackShadow: string;
};

/** Height of the dark ground the prayer timeline sits on. */
const GROUND = 64;

export function PrayerMomentumCard({ times, now, done, onToggle, fallbackGradient, fallbackShadow }: PrayerMomentumCardProps) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const sky = hasValidTimes(times) ? skyAt(times, now) : null;
  const completed = PRAYERS.filter((p) => done[p]).length;
  const firstOpen = PRAYERS.findIndex((p) => !done[p]);
  const nowAt: DimensionValue | null = sky ? `${(sky.timeline / (PRAYERS.length - 1)) * 100}%` : null;

  const content = (
    <>
      <View style={styles.top}>
        <Text style={styles.label}>PRAYER MOMENTUM</Text>
        <View style={styles.liveChip}>
          <View style={styles.liveDot} />
          <Text style={styles.liveChipText}>LIVE</Text>
        </View>
      </View>
      <Text style={styles.number}>
        {completed}
        <Text style={styles.slash}> / {PRAYERS.length}</Text>
      </Text>
      <Text style={styles.caption}>prayers completed today · tap to check off</Text>

      <View style={styles.dots}>
        {nowAt && (
          <View style={styles.timeline}>
            <View style={styles.track} />
            <View style={[styles.fill, { width: nowAt }]} />
            <View style={[styles.nowMarker, { left: nowAt }]} />
          </View>
        )}
        {PRAYERS.map((prayer, i) => {
          const isDone = !!done[prayer];
          const isNext = !isDone && i === firstOpen;
          return (
            <TouchableOpacity
              key={prayer}
              style={styles.dotItem}
              onPress={() => onToggle(prayer)}
              accessibilityRole="button"
              accessibilityLabel={`Mark ${prayer} ${isDone ? 'not done' : 'done'}`}
            >
              <View
                style={[
                  styles.dot,
                  isDone ? styles.dotDone : isNext ? styles.dotNext : styles.dotTodo,
                  // open rings are filled with the ground colour so the timeline doesn't show through them
                  !isDone && sky && { backgroundColor: sky.hillNear },
                ]}
              />
              <Text style={styles.dotLabel}>{prayer}</Text>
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
      {size && <PrayerSky sky={sky} width={size.width} height={size.height} groundTop={size.height - GROUND} />}
      {content}
    </View>
  );
}

const shadow = {
  textShadowColor: 'rgba(0,0,0,0.28)',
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
  label: { fontSize: 10, fontWeight: '700', letterSpacing: 1.4, color: 'rgba(255,255,255,0.9)', ...shadow },
  liveChip: {
    flexDirection: 'row',
    gap: 5,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  liveDot: { height: 5, width: 5, borderRadius: 3, backgroundColor: '#FFFFFF' },
  liveChipText: { fontSize: 9, fontWeight: '700', color: 'rgba(255,255,255,0.92)' },
  number: { fontSize: 54, fontWeight: '700', letterSpacing: -3, color: '#FFFFFF', marginTop: 18, ...shadow },
  slash: { fontSize: 22, fontWeight: '600', color: 'rgba(255,255,255,0.6)' },
  caption: { fontSize: 12, color: 'rgba(255,255,255,0.88)', marginTop: 5, ...shadow },
  dots: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 30 },
  dotItem: { alignItems: 'center', gap: 7, width: 48 },
  dot: { height: 8, width: 8, borderRadius: 4 },
  dotDone: { backgroundColor: '#FFFFFF' },
  dotNext: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: '#FFFFFF' },
  dotTodo: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.35)' },
  dotLabel: { color: 'rgba(255,255,255,0.78)', fontSize: 9, fontWeight: '500' },
  // the line between the dots runs from the first dot's centre to the last one's
  timeline: { position: 'absolute', left: 24, right: 24, top: 3, height: 2, pointerEvents: 'none' },
  track: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.22)' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.6)' },
  // a small caret above the line, so it never sits on top of a prayer dot
  nowMarker: {
    position: 'absolute',
    top: -12,
    width: 6,
    height: 6,
    marginLeft: -3,
    borderBottomRightRadius: 1,
    transform: [{ rotate: '45deg' }],
    backgroundColor: '#FFFFFF',
    shadowColor: '#FFFFFF',
    shadowOpacity: 0.8,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 0 },
  },
});

import { useEffect, useId, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Mask, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { SkyState } from '@/services/sky';

type PrayerSkyProps = {
  sky: SkyState;
  width: number;
  height: number;
  /** Where the dark ground starts (the prayer timeline sits on it). */
  groundTop: number;
};

const WINDOW_LIGHT = '#FFD68C';
const MOON = '#F6F0DC';

// Same star field every time (a seeded shuffle), so the sky doesn't jump between renders.
const STARS = (() => {
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  return Array.from({ length: 40 }, (_, i) => ({
    x: rnd(),
    y: rnd() * 0.82,
    r: 0.6 + rnd() * 0.9,
    o: 0.45 + rnd() * 0.55,
    group: i % 2,
  })).filter((s) => !(s.x > 0.64 && s.y < 0.3)); // keep the corner behind the Settings button clear
})();

function useLoop(duration: number, enabled: boolean, reverse = true): SharedValue<number> {
  const value = useSharedValue(0);
  useEffect(() => {
    if (!enabled) {
      cancelAnimation(value);
      value.value = 0;
      return;
    }
    value.value = withRepeat(
      withTiming(1, { duration, easing: reverse ? Easing.inOut(Easing.sin) : Easing.linear }),
      -1,
      reverse
    );
    return () => cancelAnimation(value);
  }, [duration, enabled, reverse, value]);
  return value;
}

function hillPaths(w: number, h: number, ground: number) {
  let far = `M0 ${h}`;
  let near = `M0 ${h}`;
  for (let x = 0; x <= w + 6; x += 6) {
    const px = Math.min(x, w);
    far += ` L${px.toFixed(1)} ${(ground - 12 - 7 * Math.sin(px / 46 + 0.6) - 4 * Math.sin(px / 21 + 2)).toFixed(1)}`;
    near += ` L${px.toFixed(1)} ${(ground + 2 - 3 * Math.sin(px / 70 + 1.3)).toFixed(1)}`;
  }
  return { far: `${far} L${w} ${h} Z`, near: `${near} L${w} ${h} Z` };
}

/** A small mosque silhouette: hall, main dome, two side domes and two minarets. */
function mosquePath(cx: number, base: number) {
  const hall = `M${cx - 30} ${base + 4} V${base - 16} H${cx + 30} V${base + 4} Z`;
  const dome = `M${cx - 19} ${base - 16} A19 19 0 0 1 ${cx + 19} ${base - 16} Z`;
  const finial = `M${cx - 1} ${base - 35} h2 v-7 h-2 Z`;
  const sideDomes = [-22, 22].map((dx) => `M${cx + dx - 7} ${base - 16} A7 7 0 0 1 ${cx + dx + 7} ${base - 16} Z`).join(' ');
  const minarets = [-37, 37]
    .map((dx) => {
      const m = cx + dx;
      return `M${m - 3} ${base + 4} V${base - 50} H${m + 3} V${base + 4} Z M${m - 5} ${base - 38} h10 v3 h-10 Z M${m - 3.5} ${base - 50} L${m} ${base - 60} L${m + 3.5} ${base - 50} Z`;
    })
    .join(' ');
  return [hall, dome, finial, sideDomes, minarets].join(' ');
}

function Cloud({ width }: { width: number }) {
  return (
    <Svg width={width} height={width * 0.36}>
      <Ellipse cx={width * 0.32} cy={width * 0.24} rx={width * 0.26} ry={width * 0.11} fill="#FFFFFF" />
      <Ellipse cx={width * 0.52} cy={width * 0.17} rx={width * 0.2} ry={width * 0.14} fill="#FFFFFF" />
      <Ellipse cx={width * 0.7} cy={width * 0.25} rx={width * 0.24} ry={width * 0.1} fill="#FFFFFF" />
    </Svg>
  );
}

/**
 * The live sky behind the Prayer Momentum card. Static layers are plain SVG; the only
 * motion is twinkling stars, a breathing sun halo and slowly drifting clouds, all of
 * which stop when the user has asked the system to reduce motion.
 */
export function PrayerSky({ sky, width, height, groundTop }: PrayerSkyProps) {
  // SVG ids are global on the web, so every card needs its own (useId gives ":r1:", which url() can't take)
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (name: string) => `rihla${name}${uid}`;
  const reduceMotion = useReducedMotion();
  // clouds only once it is properly light, so they never show up as grey blobs in the dark
  const cloudiness = Math.max(0, (sky.daylight - 0.35) / 0.65);
  const twinkle = useLoop(2600, !reduceMotion && sky.stars > 0.02);
  const breathe = useLoop(3200, !reduceMotion && !!sky.sun);
  const drift = useLoop(80000, !reduceMotion && cloudiness > 0, false);

  const horizonY = groundTop - 6;
  const arcX0 = width * 0.07;
  const arcX1 = width * 0.93;
  const arcH = Math.max(20, horizonY - 24);
  const sun = sky.sun
    ? {
        x: arcX0 + (arcX1 - arcX0) * sky.sun.u,
        y: horizonY - sky.sun.height * arcH,
        r: 9 * (1 + 0.15 * (1 - sky.sun.height)),
      }
    : null;
  const moon = { x: width * 0.72, y: groundTop * 0.42, r: 9 };
  const mosqueX = width - 48;

  const hills = useMemo(() => hillPaths(width, height, groundTop), [width, height, groundTop]);
  const mosque = useMemo(() => mosquePath(mosqueX, groundTop), [mosqueX, groundTop]);
  const arcDots = useMemo(
    () =>
      Array.from({ length: 25 }, (_, k) => {
        const u = k / 24;
        return { x: arcX0 + (arcX1 - arcX0) * u, y: horizonY - Math.sin(Math.PI * u) * arcH };
      }),
    [arcX0, arcX1, arcH, horizonY]
  );

  const starsA = useAnimatedStyle(() => ({ opacity: 0.55 + 0.45 * twinkle.value }));
  const starsB = useAnimatedStyle(() => ({ opacity: 1 - 0.45 * twinkle.value }));
  const halo = useAnimatedStyle(() => ({
    opacity: 0.65 + 0.35 * breathe.value,
    transform: [{ scale: 1 + 0.12 * breathe.value }],
  }));
  const travel = width + 140;
  const cloudA = useAnimatedStyle(() => ({ transform: [{ translateX: -70 + ((drift.value + 0.3) % 1) * travel }] }));
  const cloudB = useAnimatedStyle(() => ({ transform: [{ translateX: -70 + ((drift.value + 0.78) % 1) * travel }] }));

  const starLayer = (group: number) => (
    <Svg width={width} height={groundTop}>
      {STARS.filter((s) => s.group === group).map((s, i) => (
        <Circle key={i} cx={s.x * width} cy={s.y * groundTop} r={s.r} fill="#FFFFFF" opacity={s.o} />
      ))}
    </Svg>
  );

  return (
    <View style={[StyleSheet.absoluteFill, styles.noTouch]}>
      {/* sky, sun path, sun and moon */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id('Sky')} x1="0" y1="0" x2="0" y2={horizonY} gradientUnits="userSpaceOnUse">
            {sky.stops.map((s) => (
              <Stop key={s.offset} offset={s.offset} stopColor={s.color} />
            ))}
          </LinearGradient>
          {sun && (
            <RadialGradient id={id('SunGlow')} cx={sun.x} cy={sun.y} r={52} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={sky.sun!.color} stopOpacity={0.6} />
              <Stop offset="1" stopColor={sky.sun!.color} stopOpacity={0} />
            </RadialGradient>
          )}
          <RadialGradient id={id('MoonGlow')} cx={moon.x} cy={moon.y} r={34} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#C8DCFF" stopOpacity={0.28} />
            <Stop offset="1" stopColor="#C8DCFF" stopOpacity={0} />
          </RadialGradient>
          <Mask id={id('MoonCut')}>
            <Circle cx={moon.x} cy={moon.y} r={moon.r} fill="#FFFFFF" />
            <Circle cx={moon.x + 4.5} cy={moon.y - 3} r={moon.r - 1} fill="#000000" />
          </Mask>
        </Defs>
        <Rect x={0} y={0} width={width} height={height} fill={sky.horizon} />
        <Rect x={0} y={0} width={width} height={horizonY} fill={`url(#${id('Sky')})`} />
        {arcDots.map((d, i) => (
          <Circle key={i} cx={d.x} cy={d.y} r={1.3} fill="#FFFFFF" opacity={0.22 + 0.3 * sky.daylight} />
        ))}
        {sky.stars > 0 && (
          <>
            <Circle cx={moon.x} cy={moon.y} r={34} fill={`url(#${id('MoonGlow')})`} opacity={sky.stars} />
            <Circle cx={moon.x} cy={moon.y} r={moon.r} fill={MOON} mask={`url(#${id('MoonCut')})`} opacity={sky.stars} />
          </>
        )}
        {sun && (
          <>
            <Circle cx={sun.x} cy={sun.y} r={52} fill={`url(#${id('SunGlow')})`} />
            <Circle cx={sun.x} cy={sun.y} r={sun.r} fill={sky.sun!.color} />
          </>
        )}
      </Svg>

      {/* stars, in two groups that twinkle out of step */}
      {sky.stars > 0 && (
        <View style={[StyleSheet.absoluteFill, { opacity: sky.stars }]}>
          <Animated.View style={[StyleSheet.absoluteFill, starsA]}>{starLayer(0)}</Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, starsB]}>{starLayer(1)}</Animated.View>
        </View>
      )}

      {/* a soft halo that breathes around the sun */}
      {sun && (
        <Animated.View style={[styles.halo, { left: sun.x - 40, top: sun.y - 40 }, halo]}>
          <Svg width={80} height={80}>
            <Defs>
              <RadialGradient id={id('Halo')} cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={sky.sun!.color} stopOpacity={0.35} />
                <Stop offset="1" stopColor={sky.sun!.color} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={40} cy={40} r={40} fill={`url(#${id('Halo')})`} />
          </Svg>
        </Animated.View>
      )}

      {/* clouds drift across in daylight */}
      {cloudiness > 0 && (
        <View style={[StyleSheet.absoluteFill, { opacity: 0.45 * cloudiness }]}>
          <Animated.View style={[styles.cloud, { top: groundTop * 0.26 }, cloudA]}>
            <Cloud width={64} />
          </Animated.View>
          <Animated.View style={[styles.cloud, { top: groundTop * 0.5 }, cloudB]}>
            <Cloud width={46} />
          </Animated.View>
        </View>
      )}

      {/* text scrim, hills, mosque and its lit windows */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id('Scrim')} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#000000" stopOpacity={0.06 + 0.16 * sky.daylight} />
            <Stop offset="0.7" stopColor="#000000" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={groundTop} fill={`url(#${id('Scrim')})`} />
        <Path d={hills.far} fill={sky.hillFar} />
        <Path d={mosque} fill={sky.hillNear} />
        <Path d={hills.near} fill={sky.hillNear} />
        {sky.stars > 0 &&
          [-12, 0, 12].map((dx) => (
            <Rect
              key={dx}
              x={mosqueX + dx - 2}
              y={groundTop - 13}
              width={4}
              height={7}
              rx={2}
              fill={WINDOW_LIGHT}
              opacity={0.95 * sky.stars}
            />
          ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  noTouch: { pointerEvents: 'none' },
  halo: { position: 'absolute', width: 80, height: 80 },
  cloud: { position: 'absolute', left: 0 },
});

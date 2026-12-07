// What the sky looks like right now, worked out from today's real prayer times.
// Used by the Prayer Momentum card on Home: dark with a dawn glow at Fajr, a high sun
// at Dhuhr, a lower, warmer sun at Asr, an orange horizon at Maghrib and stars at Isha.
// The colours are the same keyframes as the "From Fajr to Isha" promo, pinned to the
// actual times of the day instead of a video timeline.

export type SkyTimes = { fajr: Date; sunrise: Date; dhuhr: Date; asr: Date; maghrib: Date; isha: Date };

export type SkyState = {
  /** Sky gradient, top to horizon, as hex colours. */
  top: string;
  horizon: string;
  /** Points between top and horizon so the gradient eases like a real sky. */
  stops: { offset: number; color: string }[];
  /** 0 at night, 1 in full daylight. */
  daylight: number;
  /** Star (and moon, and lit-window) visibility, 0–1. */
  stars: number;
  /** The sun along its arc: u is 0 at sunrise and 1 at Maghrib. Null when it is below the horizon. */
  sun: { u: number; height: number; color: string } | null;
  /** Hill colours, darker at night. */
  hillFar: string;
  hillNear: string;
  /** Where "now" sits on the Fajr → Isha timeline, from 0 (Fajr) to 4 (Isha). */
  timeline: number;
};

type RGB = readonly [number, number, number];
type Key = { at: number; top: RGB; horizon: RGB };

const NIGHT = { top: [8, 13, 34], horizon: [24, 32, 66] } as const;
const EARLY_NIGHT = { top: [7, 12, 32], horizon: [22, 30, 62] } as const;
const FAJR = { top: [10, 16, 42], horizon: [54, 46, 92] } as const;
const FIRST_LIGHT = { top: [14, 24, 58], horizon: [92, 74, 110] } as const;
const SUNRISE = { top: [36, 62, 118], horizon: [226, 150, 118] } as const;
const MORNING = { top: [62, 128, 205], horizon: [246, 206, 160] } as const;
const NOON = { top: [52, 134, 222], horizon: [182, 222, 246] } as const;
const AFTERNOON = { top: [74, 142, 206], horizon: [240, 214, 168] } as const;
const SUNSET = { top: [66, 74, 146], horizon: [252, 146, 82] } as const;
const DUSK = { top: [30, 34, 86], horizon: [178, 92, 102] } as const;

const HILL_FAR_DAY: RGB = [40, 104, 78];
const HILL_FAR_NIGHT: RGB = [18, 40, 34];
const HILL_NEAR_DAY: RGB = [19, 78, 56];
const HILL_NEAR_NIGHT: RGB = [10, 28, 22];

const SUN_HIGH: RGB = [255, 248, 226];
const SUN_LOW: RGB = [255, 158, 84];

const HOUR = 3600 * 1000;

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (p: number) => p * p * (3 - 2 * p);
const mix = (a: RGB, b: RGB, p: number): RGB => [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p];
const hex = (c: RGB) => `#${c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')}`;
const isValid = (d: Date | undefined) => d instanceof Date && !Number.isNaN(d.getTime());

export function hasValidTimes(times: Partial<SkyTimes> | null | undefined): times is SkyTimes {
  if (!times) return false;
  return (['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).every((k) => isValid(times[k]));
}

export function skyAt(times: SkyTimes, now: Date): SkyState {
  const n = now.getTime();
  const F = times.fajr.getTime();
  const SR = times.sunrise.getTime();
  const D = times.dhuhr.getTime();
  const A = times.asr.getTime();
  const M = times.maghrib.getTime();
  const I = times.isha.getTime();
  const between = (a: number, b: number, f: number) => a + (b - a) * f;

  const dayStart = new Date(now);
  dayStart.setHours(0, 0, 0, 0);
  const start = dayStart.getTime();

  const raw: Key[] = [
    { at: start, ...EARLY_NIGHT },
    { at: F - 0.5 * HOUR, ...EARLY_NIGHT },
    { at: F, ...FAJR }, // Fajr: still dark, but the first light already sits on the horizon
    { at: between(F, SR, 0.45), ...FIRST_LIGHT },
    { at: SR, ...SUNRISE },
    { at: between(SR, D, 0.35), ...MORNING },
    { at: D, ...NOON },
    { at: A, ...AFTERNOON },
    { at: M, ...SUNSET },
    { at: between(M, I, 0.5), ...DUSK },
    { at: I, ...NIGHT },
    { at: start + 48 * HOUR, ...NIGHT },
  ];
  // At extreme latitudes some times can collapse onto each other; keep the keys in order.
  const keys = raw.filter((k, i) => i === 0 || k.at > raw[i - 1].at);

  let top: RGB = keys[keys.length - 1].top;
  let horizon: RGB = keys[keys.length - 1].horizon;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (n >= a.at && n <= b.at) {
      const p = smooth((n - a.at) / (b.at - a.at));
      top = mix(a.top, b.top, p);
      horizon = mix(a.horizon, b.horizon, p);
      break;
    }
  }

  const brightness = (top[0] + top[1] + top[2]) / 3;
  const daylight = clamp((brightness - 18) / 110);
  const stars = clamp(1 - (brightness - 19) / 30);

  // The sun travels sunrise → Maghrib along a half-circle; Dhuhr (solar noon) is the top.
  const u = (n - SR) / (M - SR);
  const sun =
    u > -0.03 && u < 1.03
      ? (() => {
          const height = Math.sin(Math.PI * clamp(u));
          const low = 1 - height;
          return { u, height, color: hex(mix(SUN_HIGH, SUN_LOW, low ** 1.5)) };
        })()
      : null;

  // The sky eases into the horizon colour (p^1.8, as in the promo).
  const stops = [0, 0.3, 0.55, 0.75, 0.9, 1].map((offset) => ({ offset, color: hex(mix(top, horizon, offset ** 1.8)) }));

  return {
    top: hex(top),
    horizon: hex(horizon),
    stops,
    daylight,
    stars,
    sun,
    hillFar: hex(mix(HILL_FAR_NIGHT, HILL_FAR_DAY, daylight)),
    hillNear: hex(mix(HILL_NEAR_NIGHT, HILL_NEAR_DAY, daylight)),
    timeline: timelinePosition(times, now),
  };
}

/** 0 = Fajr … 4 = Isha. Between two prayers it moves evenly; before Fajr it waits on Fajr, after Isha on Isha. */
export function timelinePosition(times: SkyTimes, now: Date): number {
  const n = now.getTime();
  const marks = [times.fajr, times.dhuhr, times.asr, times.maghrib, times.isha].map((d) => d.getTime());
  if (n <= marks[0]) return 0;
  for (let i = 0; i < marks.length - 1; i++) {
    if (n < marks[i + 1]) return i + (n - marks[i]) / (marks[i + 1] - marks[i]);
  }
  return marks.length - 1;
}

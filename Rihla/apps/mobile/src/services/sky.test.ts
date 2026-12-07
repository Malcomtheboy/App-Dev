/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasValidTimes, skyAt, timelinePosition, type SkyTimes } from './sky';

process.env.TZ = 'Europe/Oslo';

// Oslo, 3 December 2026 (the same times the app shows in the promo screenshots).
const at = (h: number, m: number) => new Date(2026, 11, 3, h, m);
const OSLO: SkyTimes = {
  fajr: at(6, 15),
  sunrise: at(8, 55),
  dhuhr: at(12, 8),
  asr: at(13, 7),
  maghrib: at(15, 18),
  isha: at(17, 50),
};
const brightness = (hex: string) => {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (v[0] + v[1] + v[2]) / 3;
};

test('night before Fajr: dark sky, full stars, no sun', () => {
  const sky = skyAt(OSLO, at(3, 0));
  assert.equal(sky.sun, null);
  assert.equal(sky.stars, 1);
  assert.ok(sky.daylight < 0.05);
});

test('Fajr is still dark, with the dawn glow growing on the horizon', () => {
  const start = skyAt(OSLO, at(6, 20));
  const later = skyAt(OSLO, at(8, 30));
  assert.equal(start.sun, null);
  assert.ok(brightness(start.top) < 25, `top ${start.top}`);
  assert.ok(brightness(start.horizon) > brightness(skyAt(OSLO, at(3, 0)).horizon) + 10, 'a first glow from the start of Fajr');
  assert.ok(brightness(later.horizon) > brightness(start.horizon) + 40, 'horizon brightens towards sunrise');
  assert.ok(later.stars < start.stars, 'stars fade out');
});

test('Dhuhr: bright sky, sun at the top of its arc', () => {
  const sky = skyAt(OSLO, at(12, 8));
  assert.ok(sky.daylight > 0.7);
  assert.equal(sky.stars, 0);
  assert.ok(sky.sun);
  assert.ok(sky.sun!.height > 0.97, `height ${sky.sun!.height}`);
});

test('Asr: the sun is lower and warmer than at Dhuhr', () => {
  const dhuhr = skyAt(OSLO, at(12, 8));
  const asr = skyAt(OSLO, at(14, 0));
  assert.ok(asr.sun!.height < dhuhr.sun!.height);
  assert.ok(asr.sun!.u > 0.5);
});

test('Maghrib: the sun sits on the horizon and the horizon is orange', () => {
  const sky = skyAt(OSLO, at(15, 18));
  assert.ok(sky.sun);
  assert.ok(sky.sun!.height < 0.05);
  const [r, , b] = [1, 3, 5].map((i) => parseInt(sky.horizon.slice(i, i + 2), 16));
  assert.ok(r > 240 && b < 100, `horizon ${sky.horizon}`);
});

test('Isha and later: night again, stars back', () => {
  const sky = skyAt(OSLO, at(21, 0));
  assert.equal(sky.sun, null);
  assert.equal(sky.stars, 1);
});

test('timeline sits on each prayer at its time and moves evenly between them', () => {
  assert.equal(timelinePosition(OSLO, at(4, 0)), 0);
  assert.equal(timelinePosition(OSLO, at(6, 15)), 0);
  assert.equal(timelinePosition(OSLO, at(12, 8)), 1);
  assert.equal(timelinePosition(OSLO, at(15, 18)), 3);
  assert.equal(timelinePosition(OSLO, at(23, 0)), 4);
  const half = timelinePosition(OSLO, new Date((OSLO.asr.getTime() + OSLO.maghrib.getTime()) / 2));
  assert.ok(Math.abs(half - 2.5) < 1e-9);
});

test('hasValidTimes rejects missing or invalid dates', () => {
  assert.equal(hasValidTimes(null), false);
  assert.equal(hasValidTimes({ ...OSLO, isha: new Date(NaN) }), false);
  assert.equal(hasValidTimes(OSLO), true);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Coordinates, Qibla } from 'adhan';
import { qiblaBearing, trueNorthHeading } from './qibla-math';

test('great-circle direction agrees with the independent adhan library', () => {
  for (const [lat, lon] of [[59.9139, 10.7522], [51.5072, -0.1276], [-6.2088, 106.8456], [40.7128, -74.006]]) {
    assert.ok(Math.abs(qiblaBearing(lat, lon) - Qibla(new Coordinates(lat, lon))) < 0.1);
  }
});

test('requires true north and rejects unavailable heading', () => {
  assert.equal(trueNorthHeading(-1), null);
  assert.equal(trueNorthHeading(Number.NaN), null);
  assert.equal(trueNorthHeading(360), 0);
  assert.equal(trueNorthHeading(140), 140);
});

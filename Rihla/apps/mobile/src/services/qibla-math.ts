const KAABA = { latitude: 21.4225, longitude: 39.8262 };
const radians = (value: number) => value * Math.PI / 180;
export const normalizeHeading = (value: number) => ((value % 360) + 360) % 360;

/** Initial great-circle bearing to the Kaaba, clockwise from true north. */
export function qiblaBearing(latitude: number, longitude: number): number {
  const lat = radians(latitude);
  const kaabaLat = radians(KAABA.latitude);
  const delta = radians(KAABA.longitude - longitude);
  const y = Math.sin(delta) * Math.cos(kaabaLat);
  const x = Math.cos(lat) * Math.sin(kaabaLat) - Math.sin(lat) * Math.cos(kaabaLat) * Math.cos(delta);
  return normalizeHeading(Math.atan2(y, x) * 180 / Math.PI);
}

/** Magnetic heading is not interchangeable with a bearing from true north. */
export function trueNorthHeading(trueHeading: number): number | null {
  return Number.isFinite(trueHeading) && trueHeading >= 0 ? normalizeHeading(trueHeading) : null;
}

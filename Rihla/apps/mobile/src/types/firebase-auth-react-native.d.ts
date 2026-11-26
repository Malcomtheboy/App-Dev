import type { Persistence } from 'firebase/auth';

// `getReactNativePersistence` exists in Firebase's React Native build (which is
// what Metro bundles on a phone), but @firebase/auth lists its web typings first
// in `exports`, so TypeScript never sees it. This declares the one missing
// function, matching Firebase's own React Native typings.
declare module 'firebase/auth' {
  export function getReactNativePersistence(storage: {
    setItem(key: string, value: string): Promise<void>;
    getItem(key: string): Promise<string | null>;
    removeItem(key: string): Promise<void>;
  }): Persistence;
}

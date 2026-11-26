import type { CorsOptions } from "cors";

// Browsers only let a web page call this API if the response says its origin is
// allowed. The phone app is not a browser and sends no Origin header, so it is
// never affected. (CORS protects people's browsers from other websites; it does
// not stop a determined script — sign-in and rate limits do that.)

export function parseOriginList(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

export function isAllowedOrigin(
  origin: string | undefined,
  allowed: readonly string[],
  isProduction: boolean,
): boolean {
  if (!origin) return true; // the phone app, curl, server-to-server calls
  if (allowed.includes(origin.replace(/\/+$/, ""))) return true;
  return !isProduction && LOCAL_ORIGIN.test(origin); // local development only
}

// CORS_ORIGINS="https://admin.rihla.app,https://rihla.app"
export function corsOptions(env: NodeJS.ProcessEnv = process.env): CorsOptions {
  const allowed = parseOriginList(env.CORS_ORIGINS);
  const isProduction = env.NODE_ENV === "production";
  return {
    origin: (origin, callback) => callback(null, isAllowedOrigin(origin, allowed, isProduction)),
  };
}

// Rate limits are per client IP. Behind a load balancer or hosting proxy every
// request appears to come from the proxy, so all users would share one limit
// unless Express is told how many proxies to trust. Off by default, because
// trusting a header nobody sets lets anyone fake their IP.
//   TRUST_PROXY=1            one proxy in front (typical for a hosting platform)
//   TRUST_PROXY=loopback     or a comma-separated list of proxy addresses/subnets
export function parseTrustProxy(value: string | undefined): boolean | number | string {
  const text = value?.trim();
  if (!text || text.toLowerCase() === "false") return false;
  if (/^\d+$/.test(text)) return Number(text);
  if (text.toLowerCase() === "true") {
    throw new Error("TRUST_PROXY=true would trust every client's X-Forwarded-For. Use the number of proxies, e.g. TRUST_PROXY=1.");
  }
  return text;
}

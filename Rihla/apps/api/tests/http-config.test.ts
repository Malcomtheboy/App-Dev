import assert from "node:assert/strict";
import { test } from "node:test";
import { corsOptions, isAllowedOrigin, parseOriginList, parseTrustProxy } from "../src/http-config.js";

test("the origin list is split, trimmed and stripped of trailing slashes", () => {
  assert.deepEqual(parseOriginList(" https://admin.rihla.app/ , https://rihla.app,, "), ["https://admin.rihla.app", "https://rihla.app"]);
  assert.deepEqual(parseOriginList(undefined), []);
});

test("the phone app (no Origin header) is always allowed", () => {
  assert.equal(isAllowedOrigin(undefined, [], true), true);
});

test("only listed websites are allowed in production", () => {
  const allowed = ["https://admin.rihla.app"];
  assert.equal(isAllowedOrigin("https://admin.rihla.app", allowed, true), true);
  assert.equal(isAllowedOrigin("https://admin.rihla.app/", allowed, true), true);
  assert.equal(isAllowedOrigin("https://evil.example", allowed, true), false);
  assert.equal(isAllowedOrigin("https://admin.rihla.app.evil.example", allowed, true), false);
  assert.equal(isAllowedOrigin("http://localhost:3001", allowed, true), false, "no localhost in production");
});

test("local development origins work only outside production", () => {
  for (const origin of ["http://localhost:8081", "http://127.0.0.1:3001", "http://localhost"]) {
    assert.equal(isAllowedOrigin(origin, [], false), true, origin);
  }
  assert.equal(isAllowedOrigin("http://localhost.evil.example", [], false), false);
  assert.equal(isAllowedOrigin("https://evil.example", [], false), false);
});

test("corsOptions reads the environment it is given", async () => {
  const decide = (env: NodeJS.ProcessEnv, origin?: string) =>
    new Promise<unknown>((resolve) => {
      const check = corsOptions(env).origin as (o: string | undefined, cb: (e: Error | null, ok?: unknown) => void) => void;
      check(origin, (_error, ok) => resolve(ok));
    });
  assert.equal(await decide({ NODE_ENV: "production", CORS_ORIGINS: "https://admin.rihla.app" }, "https://admin.rihla.app"), true);
  assert.equal(await decide({ NODE_ENV: "production", CORS_ORIGINS: "https://admin.rihla.app" }, "https://evil.example"), false);
  assert.equal(await decide({ NODE_ENV: "production" }, undefined), true);
  assert.equal(await decide({}, "http://localhost:8081"), true);
});

test("TRUST_PROXY: off by default, a hop count, or an address list, never a blanket 'true'", () => {
  assert.equal(parseTrustProxy(undefined), false);
  assert.equal(parseTrustProxy(""), false);
  assert.equal(parseTrustProxy("false"), false);
  assert.equal(parseTrustProxy("1"), 1);
  assert.equal(parseTrustProxy(" 2 "), 2);
  assert.equal(parseTrustProxy("loopback, 10.0.0.0/8"), "loopback, 10.0.0.0/8");
  assert.throws(() => parseTrustProxy("true"), /TRUST_PROXY=true/);
});

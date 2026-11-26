import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { test, type TestContext } from "node:test";
import express from "express";
import { createAiSecurity } from "../src/ai-security.js";
import { EMAIL_NOT_VERIFIED_MESSAGE, requireVerifiedEmail } from "../src/email-verification.js";

async function harness(t: TestContext, isRequired?: () => boolean) {
  const app = express();
  app.use(express.json());
  const [requireUser] = createAiSecurity(async (token) => ({
    uid: token,
    email_verified: token === "confirmed" ? true : token === "no-claim" ? undefined : false,
  }));
  let reachedAi = 0;
  app.post("/ask", requireUser, requireVerifiedEmail(isRequired), (_req, res) => {
    reachedAi += 1;
    res.json({ reply: "ok" });
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", resolve));
  t.after(() => new Promise<void>((resolve) => {
    server.closeAllConnections();
    server.close(() => resolve());
  }));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/ask`;
  return {
    ask: (token: string) => fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: "{}",
    }),
    get reachedAi() {
      return reachedAi;
    },
  };
}

test("a confirmed email reaches the AI", async (t) => {
  const api = await harness(t);
  assert.equal((await api.ask("confirmed")).status, 200);
  assert.equal(api.reachedAi, 1);
});

test("an unconfirmed email, or a token with no verification claim, is refused with a clear message", async (t) => {
  const api = await harness(t);
  for (const token of ["unconfirmed", "no-claim"]) {
    const response = await api.ask(token);
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: EMAIL_NOT_VERIFIED_MESSAGE, code: "email_not_verified" });
  }
  assert.equal(api.reachedAi, 0);
});

test("the check can be switched off for local development", async (t) => {
  const api = await harness(t, () => false);
  assert.equal((await api.ask("unconfirmed")).status, 200);
  assert.equal(api.reachedAi, 1);
});

test("by default the check follows AI_REQUIRE_VERIFIED_EMAIL (on unless set to false)", async (t) => {
  const original = process.env.AI_REQUIRE_VERIFIED_EMAIL;
  t.after(() => {
    if (original === undefined) delete process.env.AI_REQUIRE_VERIFIED_EMAIL;
    else process.env.AI_REQUIRE_VERIFIED_EMAIL = original;
  });
  const api = await harness(t);

  delete process.env.AI_REQUIRE_VERIFIED_EMAIL;
  assert.equal((await api.ask("unconfirmed")).status, 403, "unset means required");
  process.env.AI_REQUIRE_VERIFIED_EMAIL = "true";
  assert.equal((await api.ask("unconfirmed")).status, 403);
  process.env.AI_REQUIRE_VERIFIED_EMAIL = " FALSE ";
  assert.equal((await api.ask("unconfirmed")).status, 200);
});

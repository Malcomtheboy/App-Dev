import type { RequestHandler } from "express";

// Only people who have confirmed their email can spend Gemini requests. That
// stops throw-away or mistyped sign-ups from using the shared AI budget, and
// means every AI user has an address we could reach.
//
// Runs after requireUser (which sets res.locals.emailVerified from the token)
// and after the free hadith-library answers, so those still work for everyone.
//
// AI_REQUIRE_VERIFIED_EMAIL=false turns the check off (local development with
// throw-away accounts). Read per request so it can be set after dotenv loads.
export const EMAIL_NOT_VERIFIED_MESSAGE =
  "Confirm your email to use the AI. Open your profile in the app to resend the link.";

export function requireVerifiedEmail(isRequired: () => boolean = () => process.env.AI_REQUIRE_VERIFIED_EMAIL?.trim().toLowerCase() !== "false"): RequestHandler {
  return (_req, res, next) => {
    if (!isRequired() || res.locals.emailVerified === true) {
      next();
      return;
    }
    res.status(403).json({ error: EMAIL_NOT_VERIFIED_MESSAGE, code: "email_not_verified" });
  };
}

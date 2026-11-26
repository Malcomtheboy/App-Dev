export type PasswordResetOutcome = { sent: boolean; message: string };

const SENT = 'If an account exists for that email, a reset link is on its way. Check your inbox and your spam folder.';

// What to tell the person after asking Firebase to send a password-reset email.
// An unknown address gets the same answer as a known one, so the screen can't be
// used to find out who has an account.
export function passwordResetOutcome(error?: unknown): PasswordResetOutcome {
  if (error === undefined || error === null) return { sent: true, message: SENT };

  const code = (error as { code?: string }).code ?? '';
  switch (code) {
    case 'auth/user-not-found':
      return { sent: true, message: SENT };
    case 'auth/invalid-email':
    case 'auth/missing-email':
      return { sent: false, message: 'Enter a valid email address.' };
    case 'auth/too-many-requests':
      return { sent: false, message: 'Too many attempts. Please wait a few minutes and try again.' };
    case 'auth/network-request-failed':
      return { sent: false, message: 'Check your internet connection and try again.' };
    default:
      return { sent: false, message: "We couldn't send the reset email. Please try again in a moment." };
  }
}

const errorCode = (error: unknown) => (error as { code?: string } | null)?.code ?? '';

// What to tell the person when deleting their account didn't work. Wrong-password
// and the generic failure are kept apart so a typo doesn't look like a crash.
export function accountDeletionMessage(error: unknown): string {
  switch (errorCode(error)) {
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return "That password isn't right. Try again.";
    case 'auth/missing-password':
      return 'Enter your password to confirm.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'Check your internet connection and try again.';
    case 'auth/requires-recent-login':
    case 'auth/user-token-expired':
      return 'For your security, sign out and back in, then try deleting again.';
    case 'auth/no-current-user':
      return 'You are not signed in.';
    default:
      return "We couldn't finish deleting your account. Please try again.";
  }
}

export type VerificationOutcome = { ok: boolean; message: string };

// Result of asking Firebase to (re)send the "confirm your email" message.
export function verificationEmailOutcome(error?: unknown): VerificationOutcome {
  if (error === undefined || error === null) {
    return { ok: true, message: 'Verification email sent. Check your inbox and your spam folder.' };
  }
  switch (errorCode(error)) {
    case 'auth/too-many-requests':
      return { ok: false, message: 'Too many requests. Please wait a few minutes before trying again.' };
    case 'auth/network-request-failed':
      return { ok: false, message: 'Check your internet connection and try again.' };
    default:
      return { ok: false, message: "We couldn't send the email. Please try again in a moment." };
  }
}

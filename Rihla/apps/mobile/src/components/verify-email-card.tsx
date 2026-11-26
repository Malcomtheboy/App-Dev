import { Ionicons } from '@expo/vector-icons';
import { sendEmailVerification } from 'firebase/auth';
import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { verificationEmailOutcome, type VerificationOutcome } from '@/services/auth-messages';
import { auth } from '@/services/firebase';
import { useTheme } from '@/theme/theme-context';

// Shown on Profile until the person has confirmed their email. The AI part of
// Ask needs a confirmed email, so this is also how they unlock it.
export function VerifyEmailCard({ email }: { email: string | null }) {
  const { colors } = useTheme();
  const [verified, setVerified] = useState(() => auth.currentUser?.emailVerified ?? false);
  const [busy, setBusy] = useState<'send' | 'check' | null>(null);
  const [notice, setNotice] = useState<VerificationOutcome | null>(null);

  if (verified) return null;

  const resend = async () => {
    const user = auth.currentUser;
    if (!user || busy) return;
    setBusy('send');
    try {
      await sendEmailVerification(user);
      setNotice(verificationEmailOutcome());
    } catch (error) {
      setNotice(verificationEmailOutcome(error));
    } finally {
      setBusy(null);
    }
  };

  // Firebase only learns about the click in the email when we ask it again; the
  // fresh token is what lets the server see the confirmed address.
  const check = async () => {
    const user = auth.currentUser;
    if (!user || busy) return;
    setBusy('check');
    try {
      await user.reload();
      if (user.emailVerified) {
        await user.getIdToken(true);
        setVerified(true);
        return;
      }
      setNotice({ ok: false, message: 'Not confirmed yet. Open the link in the email we sent, then tap this again.' });
    } catch (error) {
      setNotice(verificationEmailOutcome(error));
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.accentTint, borderColor: colors.accent }]}>
      <View style={styles.row}>
        <Ionicons name="mail-unread-outline" size={20} color={colors.accent} />
        <View style={styles.body}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Confirm your email</Text>
          <Text style={[styles.text, { color: colors.textSecondary }]}>
            We sent a link to {email ?? 'your email'}. Confirming it unlocks the AI answers in Ask and keeps your account safe.
          </Text>
        </View>
      </View>
      {notice && (
        <Text accessibilityRole="alert" style={[styles.notice, { color: notice.ok ? colors.accent : colors.negative }]}>
          {notice.message}
        </Text>
      )}
      <View style={styles.actions}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="I have confirmed my email"
          disabled={busy !== null}
          onPress={check}
          style={[styles.primary, { backgroundColor: colors.accent }, busy !== null && styles.disabled]}
        >
          <Text style={[styles.primaryText, { color: colors.accentOn }]}>{busy === 'check' ? 'Checking…' : "I've confirmed it"}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Send the confirmation email again"
          disabled={busy !== null}
          onPress={resend}
          style={busy !== null && styles.disabled}
        >
          <Text style={[styles.link, { color: colors.accent }]}>{busy === 'send' ? 'Sending…' : 'Resend email'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, marginTop: 14, padding: 14 },
  row: { alignItems: 'flex-start', flexDirection: 'row', gap: 12 },
  body: { flex: 1 },
  title: { fontSize: 14, fontWeight: '700' },
  text: { fontSize: 12, lineHeight: 17, marginTop: 3 },
  notice: { fontSize: 12, lineHeight: 17, marginTop: 10 },
  actions: { alignItems: 'center', flexDirection: 'row', gap: 16, marginTop: 12 },
  primary: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  primaryText: { fontSize: 12.5, fontWeight: '700' },
  link: { fontSize: 12.5, fontWeight: '700' },
  disabled: { opacity: 0.5 },
});

import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity } from 'react-native';

import { Sheet } from '@/components/sheet';
import { deleteAccount } from '@/services/account';
import { accountDeletionMessage } from '@/services/auth-messages';
import { useTheme } from '@/theme/theme-context';

// Asks for the password, then deletes the account for good. Shown as an inline
// message (not an Alert) so it behaves the same on web and on the phone.
export function DeleteAccountSheet({ visible, onClose, onDeleted }: { visible: boolean; onClose: () => void; onDeleted: () => void }) {
  const { colors } = useTheme();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    if (busy) return;
    setPassword('');
    setError(null);
    onClose();
  };

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await deleteAccount(password);
      setPassword('');
      onDeleted();
    } catch (failure) {
      setError(accountDeletionMessage(failure));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet visible={visible} onClose={close} title="Delete account">
      <Text style={[styles.text, { color: colors.textSecondary }]}>
        This permanently deletes your account and everything saved for it: your profile, progress, prayer log, goals,
        bookmarks and Ask conversations. It cannot be undone.
      </Text>
      <TextInput
        accessibilityLabel="Password to confirm account deletion"
        autoCapitalize="none"
        onChangeText={setPassword}
        onSubmitEditing={confirm}
        placeholder="Enter your password to confirm"
        placeholderTextColor={colors.textTertiary}
        secureTextEntry
        style={[styles.input, { backgroundColor: colors.iconCircle, borderColor: colors.border, color: colors.textPrimary }]}
        value={password}
      />
      {error && (
        <Text accessibilityRole="alert" style={[styles.error, { color: colors.negative }]}>
          {error}
        </Text>
      )}
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Permanently delete my account"
        disabled={busy || !password}
        onPress={confirm}
        style={[styles.danger, { backgroundColor: colors.negative }, (busy || !password) && styles.disabled]}
      >
        {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.dangerText}>Delete my account</Text>}
      </TouchableOpacity>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 13, lineHeight: 19, marginBottom: 14 },
  input: { borderWidth: 1, borderRadius: 14, fontSize: 14, height: 48, paddingHorizontal: 14 },
  error: { fontSize: 12.5, lineHeight: 18, marginTop: 10 },
  danger: { alignItems: 'center', borderRadius: 16, height: 50, justifyContent: 'center', marginTop: 16 },
  disabled: { opacity: 0.45 },
  dangerText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});

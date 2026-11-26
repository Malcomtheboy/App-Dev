import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { failureTitle, isRetryable } from '@/services/api-errors';
import { useTheme } from '@/theme/theme-context';

// One look for "something went wrong" across the app, so every screen that
// talks to the network can say what happened and offer a way forward.
export function ErrorState({
  error,
  message,
  onRetry,
  compact,
}: {
  error: unknown;
  message: string;
  onRetry?: () => void;
  compact?: boolean;
}) {
  const { colors } = useTheme();
  const offline = (error as { kind?: string } | null)?.kind === 'offline';

  return (
    <View style={[s.wrap, compact && s.compact]} accessibilityRole="alert">
      <Ionicons name={offline ? 'cloud-offline-outline' : 'alert-circle-outline'} size={30} color={colors.textTertiary} />
      <Text style={[s.title, { color: colors.textPrimary }]}>{failureTitle(error)}</Text>
      <Text style={[s.message, { color: colors.textSecondary }]}>{message}</Text>
      {onRetry && isRetryable(error) && (
        <TouchableOpacity onPress={onRetry} style={[s.retry, { backgroundColor: colors.accent }]} accessibilityRole="button" accessibilityLabel="Try again">
          <Text style={[s.retryText, { color: colors.accentOn }]}>Try again</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export function LoadingState({ label, compact }: { label: string; compact?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={[s.wrap, compact && s.compact]} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator color={colors.accent} />
      <Text style={[s.message, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, paddingHorizontal: 28, gap: 8 },
  compact: { paddingVertical: 28 },
  title: { fontSize: 16, fontWeight: '700', marginTop: 4 },
  message: { fontSize: 13, lineHeight: 19, textAlign: 'center' },
  retry: { paddingHorizontal: 22, paddingVertical: 11, borderRadius: 12, marginTop: 8 },
  retryText: { fontWeight: '700', fontSize: 13.5 },
});

export type HistoryMessage = { role: 'user' | 'assistant'; text: string; failed?: boolean };
export type HistoryTurn = { role: 'user' | 'assistant'; text: string };

// The turns worth sending to the AI as context. A failed answer ("You seem to
// be offline…") is not something the AI said, and the question it never
// answered would leave two user turns in a row, so each such pair is left out.
export function historyOf(messages: HistoryMessage[]): HistoryTurn[] {
  const turns: HistoryTurn[] = [];
  messages.forEach((message, index) => {
    if (message.failed) return;
    if (message.role === 'user' && messages[index + 1]?.failed) return;
    turns.push({ role: message.role, text: message.text });
  });
  return turns;
}

const suggestions = [
  { key: 'goal', title: 'Set a goal for today', subtitle: 'Choose a small step to work towards.', icon: 'flag-outline' },
  { key: 'dua', title: 'A moment for dua', subtitle: 'Read a dua and take a moment to reflect.', icon: 'hand-left-outline' },
  { key: 'ask', title: 'Ask anything', subtitle: 'Explore a question with the Rihla Guide.', icon: 'chatbubble-ellipses-outline' },
  { key: 'progress', title: 'See your progress', subtitle: 'Look back at your goals and activity.', icon: 'stats-chart-outline' },
] as const;

export function getDailySuggestion(date: Date) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return suggestions[((day % suggestions.length) + suggestions.length) % suggestions.length];
}

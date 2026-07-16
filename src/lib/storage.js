import { Preferences } from '@capacitor/preferences';

const HISTORY_KEY = 'whitescan_history';

export async function getHistory() {
  const { value } = await Preferences.get({ key: HISTORY_KEY });
  return value ? JSON.parse(value) : [];
}

export async function addToHistory(entry) {
  const history = await getHistory();
  const newEntry = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    timestamp: Date.now(),
    ...entry,
  };
  history.unshift(newEntry);
  if (history.length > 200) history.pop();
  await Preferences.set({ key: HISTORY_KEY, value: JSON.stringify(history) });
  return newEntry;
}

export async function clearHistory() {
  await Preferences.remove({ key: HISTORY_KEY });
}

export async function deleteHistoryItem(id) {
  const history = await getHistory();
  const filtered = history.filter(h => h.id !== id);
  await Preferences.set({ key: HISTORY_KEY, value: JSON.stringify(filtered) });
}

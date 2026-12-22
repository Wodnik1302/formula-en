const STORAGE_KEY = 'formula_en_state_v1';

export function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getTodayKey(d);
}

export const DEFAULT_STATE = {
  version: 1,
  dailyGoal: 12,
  streak: 0,
  lastActiveDate: null,
  todayDate: getTodayKey(),
  todayCount: 0,
  totalCorrect: 0,
  totalAttempts: 0,
  completedModules: {}, // { [moduleId]: { completedAt, bestAccuracy, attempts } }
  cardProgress: {}, // { [cardId]: { correct, wrong, lastAt, moduleId } }
  srs: {}, // { [cardId]: { reps, intervalDays, ease, lapses, dueAt, lastReviewedAt } }
  mistakes: {}, // { [cardId]: { cardId, moduleId, ru, en, accept, hint, tip, grammarTag, userAttempt, errorCount, fixStreak, mastered, lastAt } }
  customModules: [],
  moduleOverrides: {}, // { [moduleId]: { userNotes, extraExercises } }
  lastOpenedModuleId: 'a0-present-simple-pos',
  settings: {
    drillMode: 'typing', // 'typing' | 'bank' | 'choice'
    autoPlayAudio: true,
    normalRate: 0.96,
    slowRate: 0.7,
    voiceURI: '',
  },
};

export function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE, todayDate: getTodayKey() };
    const parsed = JSON.parse(raw);
    const today = getTodayKey();
    const merged = {
      ...DEFAULT_STATE,
      ...parsed,
      settings: {
        ...DEFAULT_STATE.settings,
        ...(parsed.settings || {}),
      },
      todayDate: today,
      todayCount: parsed.todayDate === today ? parsed.todayCount || 0 : 0,
    };

    // Reset streak visually if user missed yesterday AND today hasn't started
    if (
      merged.lastActiveDate &&
      merged.lastActiveDate !== today &&
      merged.lastActiveDate !== getYesterdayKey()
    ) {
      merged.streak = 0;
    }

    return merged;
  } catch {
    return { ...DEFAULT_STATE, todayDate: getTodayKey() };
  }
}

export function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage full or private mode
  }
}

export function applyActivityBump(state, isCorrect) {
  const today = getTodayKey();
  const yesterday = getYesterdayKey();
  let streak = state.streak || 0;

  if (state.lastActiveDate === today) {
    // same day, streak unchanged
  } else if (state.lastActiveDate === yesterday) {
    streak += 1;
  } else {
    streak = 1;
  }

  return {
    ...state,
    streak,
    lastActiveDate: today,
    todayDate: today,
    todayCount: (state.todayDate === today ? state.todayCount : 0) + 1,
    totalAttempts: (state.totalAttempts || 0) + 1,
    totalCorrect: (state.totalCorrect || 0) + (isCorrect ? 1 : 0),
  };
}

export function exportBackupJson(state) {
  const payload = {
    app: 'formula-en',
    exportedAt: new Date().toISOString(),
    data: state,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackupJson(rawText) {
  const parsed = JSON.parse(rawText);
  const candidate = parsed && parsed.data && parsed.app === 'formula-en' ? parsed.data : parsed;
  if (!candidate || typeof candidate !== 'object') {
    throw new Error('Некорректный формат файла резервной копии.');
  }
  return {
    ...DEFAULT_STATE,
    ...candidate,
    settings: {
      ...DEFAULT_STATE.settings,
      ...(candidate.settings || {}),
    },
  };
}

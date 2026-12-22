import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  Flame,
  Layers,
  Map,
  SlidersHorizontal,
  Target,
} from 'lucide-react';
import { BUILT_IN_MODULES, mergeModules } from './data/curriculum.js';
import {
  DEFAULT_STATE,
  applyActivityBump,
  getTodayKey,
  loadState,
  saveState,
} from './lib/storage.js';
import { isCardDue, scheduleSrs } from './lib/srs.js';
import RoadmapView from './components/RoadmapView.jsx';
import LessonView from './components/LessonView.jsx';
import ReviewView from './components/ReviewView.jsx';
import MistakesLabView from './components/MistakesLabView.jsx';
import CustomCurriculumView from './components/CustomCurriculumView.jsx';

const NAV_ITEMS = [
  { id: 'roadmap', label: 'Карта', Icon: Map },
  { id: 'review', label: 'Повтор', Icon: Layers },
  { id: 'mistakes', label: 'Ошибки', Icon: AlertCircle },
  { id: 'custom', label: 'Свой план', Icon: SlidersHorizontal },
];

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [activeTab, setActiveTab] = useState('roadmap');
  const [openLesson, setOpenLesson] = useState(null); // { id, section }
  const [toast, setToast] = useState(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const showToast = useCallback((msg) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const modules = useMemo(
    () => mergeModules(BUILT_IN_MODULES, state.customModules, state.moduleOverrides),
    [state.customModules, state.moduleOverrides]
  );

  const [nowTs, setNowTs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowTs(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  const dueCount = useMemo(() => {
    let count = 0;
    for (const mod of modules) {
      for (const ex of mod.exercises) {
        if (isCardDue(state.srs?.[ex.id], nowTs)) count++;
      }
    }
    return count;
  }, [modules, state.srs, nowTs]);

  const activeMistakesCount = useMemo(() => {
    return Object.values(state.mistakes || {}).filter((m) => !m.mastered).length;
  }, [state.mistakes]);

  const handleOpenModule = useCallback((moduleId, section = 'theory') => {
    setOpenLesson({ id: moduleId, section });
    setActiveTab('roadmap');
    setState((prev) => ({ ...prev, lastOpenedModuleId: moduleId }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleGoTab = useCallback((tabId) => {
    setOpenLesson(null);
    setActiveTab(tabId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAnswer = useCallback((moduleId, card, isCorrect, userAttempt, options = {}) => {
    setState((prev) => {
      const bumped = applyActivityBump(prev, isCorrect);
      const now = Date.now();

      // Update per-card stats
      const prevCard = prev.cardProgress?.[card.id] || {
        correct: 0,
        wrong: 0,
        moduleId,
      };
      const nextCardProgress = {
        ...prev.cardProgress,
        [card.id]: {
          ...prevCard,
          moduleId,
          correct: prevCard.correct + (isCorrect ? 1 : 0),
          wrong: prevCard.wrong + (isCorrect ? 0 : 1),
          lastAt: now,
        },
      };

      // Auto-schedule SRS during normal drills
      let nextSrs = prev.srs || {};
      if (!options.skipAutoSrs) {
        const quality = isCorrect ? (prev.srs?.[card.id]?.lapses > 0 ? 'hard' : 'good') : 'again';
        nextSrs = {
          ...nextSrs,
          [card.id]: scheduleSrs(prev.srs?.[card.id], quality, now),
        };
      }

      // Update Mistakes Lab
      const nextMistakes = { ...(prev.mistakes || {}) };
      if (!isCorrect) {
        const existing = nextMistakes[card.id];
        nextMistakes[card.id] = {
          cardId: card.id,
          moduleId,
          ru: card.ru,
          en: card.en,
          accept: card.accept || [],
          hint: card.hint || '',
          tip: card.tip || '',
          grammarTag: card.grammarTag || 'Разное',
          userAttempt: userAttempt || '',
          errorCount: (existing?.errorCount || 0) + 1,
          fixStreak: 0,
          mastered: false,
          lastAt: now,
        };
      } else if (nextMistakes[card.id] && !nextMistakes[card.id].mastered) {
        const nextFix = (nextMistakes[card.id].fixStreak || 0) + 1;
        nextMistakes[card.id] = {
          ...nextMistakes[card.id],
          fixStreak: nextFix,
          mastered: nextFix >= 2,
          lastAt: now,
        };
      }

      return {
        ...bumped,
        cardProgress: nextCardProgress,
        srs: nextSrs,
        mistakes: nextMistakes,
      };
    });
  }, []);

  const handleOverrideCorrect = useCallback((moduleId, card) => {
    setState((prev) => {
      const nextMistakes = { ...(prev.mistakes || {}) };
      if (nextMistakes[card.id]) {
        if ((nextMistakes[card.id].errorCount || 1) <= 1) {
          delete nextMistakes[card.id];
        } else {
          nextMistakes[card.id] = {
            ...nextMistakes[card.id],
            errorCount: nextMistakes[card.id].errorCount - 1,
            fixStreak: (nextMistakes[card.id].fixStreak || 0) + 1,
            mastered: (nextMistakes[card.id].fixStreak || 0) + 1 >= 2,
          };
        }
      }

      const prevCard = prev.cardProgress?.[card.id] || { correct: 0, wrong: 0, moduleId };
      return {
        ...prev,
        totalCorrect: (prev.totalCorrect || 0) + 1,
        cardProgress: {
          ...prev.cardProgress,
          [card.id]: {
            ...prevCard,
            correct: prevCard.correct + 1,
            wrong: Math.max(0, prevCard.wrong - 1),
          },
        },
        srs: {
          ...prev.srs,
          [card.id]: scheduleSrs(prev.srs?.[card.id], 'good'),
        },
        mistakes: nextMistakes,
      };
    });
  }, []);

  const handleRateSrs = useCallback((cardId, quality) => {
    setState((prev) => ({
      ...prev,
      srs: {
        ...prev.srs,
        [cardId]: scheduleSrs(prev.srs?.[cardId], quality),
      },
    }));
  }, []);

  const handleCompleteModule = useCallback((moduleId, accuracy) => {
    setState((prev) => {
      const existing = prev.completedModules?.[moduleId];
      return {
        ...prev,
        completedModules: {
          ...prev.completedModules,
          [moduleId]: {
            completedAt: Date.now(),
            bestAccuracy: Math.max(existing?.bestAccuracy || 0, accuracy),
            attempts: (existing?.attempts || 0) + 1,
          },
        },
      };
    });
  }, []);

  const handleChangeDrillMode = useCallback((drillMode) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, drillMode },
    }));
  }, []);

  const handleUpdateSettings = useCallback((patch) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const handleSaveModuleNotes = useCallback((moduleId, userNotes) => {
    setState((prev) => {
      const isCustom = prev.customModules?.some((m) => m.id === moduleId);
      if (isCustom) {
        return {
          ...prev,
          customModules: prev.customModules.map((m) =>
            m.id === moduleId
              ? { ...m, userNotes, theory: { ...m.theory, summary: userNotes || m.theory?.summary } }
              : m
          ),
        };
      }
      const existing = prev.moduleOverrides?.[moduleId] || {};
      return {
        ...prev,
        moduleOverrides: {
          ...prev.moduleOverrides,
          [moduleId]: { ...existing, userNotes },
        },
      };
    });
  }, []);

  const handleAddExtraExercise = useCallback((moduleId, exercise) => {
    setState((prev) => {
      const isCustom = prev.customModules?.some((m) => m.id === moduleId);
      if (isCustom) {
        return {
          ...prev,
          customModules: prev.customModules.map((m) =>
            m.id === moduleId ? { ...m, exercises: [...m.exercises, exercise] } : m
          ),
        };
      }
      const existing = prev.moduleOverrides?.[moduleId] || {};
      return {
        ...prev,
        moduleOverrides: {
          ...prev.moduleOverrides,
          [moduleId]: {
            ...existing,
            extraExercises: [...(existing.extraExercises || []), exercise],
          },
        },
      };
    });
  }, []);

  const handleDeleteExtraExercise = useCallback((moduleId, exerciseId) => {
    setState((prev) => {
      const isCustom = prev.customModules?.some((m) => m.id === moduleId);
      if (isCustom) {
        return {
          ...prev,
          customModules: prev.customModules.map((m) =>
            m.id === moduleId
              ? { ...m, exercises: m.exercises.filter((x) => x.id !== exerciseId) }
              : m
          ),
        };
      }
      const existing = prev.moduleOverrides?.[moduleId] || {};
      return {
        ...prev,
        moduleOverrides: {
          ...prev.moduleOverrides,
          [moduleId]: {
            ...existing,
            extraExercises: (existing.extraExercises || []).filter((x) => x.id !== exerciseId),
          },
        },
      };
    });
  }, []);

  const handleCreateCustomModule = useCallback((newMod) => {
    setState((prev) => ({
      ...prev,
      customModules: [...(prev.customModules || []), newMod],
      lastOpenedModuleId: newMod.id,
    }));
  }, []);

  const handleDeleteCustomModule = useCallback((moduleId) => {
    setState((prev) => ({
      ...prev,
      customModules: (prev.customModules || []).filter((m) => m.id !== moduleId),
    }));
    setOpenLesson((curr) => (curr?.id === moduleId ? null : curr));
  }, []);

  const handleRemoveMistake = useCallback((cardId) => {
    setState((prev) => {
      const next = { ...(prev.mistakes || {}) };
      delete next[cardId];
      return { ...prev, mistakes: next };
    });
  }, []);

  const handleClearMastered = useCallback(() => {
    setState((prev) => {
      const next = {};
      for (const [k, v] of Object.entries(prev.mistakes || {})) {
        if (!v.mastered) next[k] = v;
      }
      return { ...prev, mistakes: next };
    });
    showToast('Исправленные ошибки очищены');
  }, [showToast]);

  const handleImportState = useCallback((nextState) => {
    setState(nextState);
    setOpenLesson(null);
  }, []);

  const handleResetProgress = useCallback(() => {
    setState({ ...DEFAULT_STATE, todayDate: getTodayKey() });
    setOpenLesson(null);
    showToast('Прогресс сброшен');
  }, [showToast]);

  const currentModule = openLesson ? modules.find((m) => m.id === openLesson.id) : null;
  const nextModule = useMemo(() => {
    if (!currentModule) return null;
    const idx = modules.findIndex((m) => m.id === currentModule.id);
    if (idx === -1 || idx + 1 >= modules.length) return null;
    return modules[idx + 1];
  }, [currentModule, modules]);

  const getBadgeCount = (tabId) => {
    if (tabId === 'review') return dueCount;
    if (tabId === 'mistakes') return activeMistakesCount;
    return 0;
  };

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className="sidebar" aria-label="Основная навигация">
        <div className="sidebar-brand">
          <div className="brand-mark">
            <img src="./icon-192.png" alt="Формула EN" />
          </div>
          <div>
            <div className="brand-name">Формула EN</div>
            <div className="brand-sub">RU → EN • A0–C1</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const count = getBadgeCount(id);
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                className={`sidebar-link ${active ? 'active' : ''}`}
                onClick={() => handleGoTab(id)}
                id={`sidebar-tab-${id}`}
              >
                <span className="sidebar-link-left">
                  <Icon size={19} />
                  <span>{label}</span>
                </span>
                {count > 0 && (
                  <span className={`sidebar-count ${id === 'mistakes' ? 'danger' : ''}`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-stats">
          <div className="sidebar-stat-row">
            <span className="row" style={{ gap: 6 }}>
              <Flame size={15} color="var(--accent)" /> Серия
            </span>
            <strong>{state.streak || 0} дн.</strong>
          </div>
          <div className="sidebar-stat-row">
            <span className="row" style={{ gap: 6 }}>
              <Target size={15} color="var(--primary)" /> Сегодня
            </span>
            <strong>
              {state.todayCount || 0} / {state.dailyGoal || 12}
            </strong>
          </div>
          <div className="sidebar-stat-row">
            <span className="row" style={{ gap: 6 }}>
              <BookOpenCheck size={15} color="var(--success)" /> Уроков
            </span>
            <strong>
              {Object.keys(state.completedModules || {}).length} / {modules.length}
            </strong>
          </div>
        </div>
      </aside>

      {/* Mobile Topbar */}
      <header className="topbar">
        <div className="brand-row">
          <div className="brand-mark">
            <img src="./icon-192.png" alt="Формула EN" />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="brand-name">Формула EN</div>
            <div className="brand-sub">RU → EN • A0–C1</div>
          </div>
        </div>
        <div className="topbar-stats">
          <span className="stat-chip streak" title="Серия дней подряд">
            <Flame size={13} /> {state.streak || 0}
          </span>
          <span className="stat-chip goal" title="Выполнено сегодня">
            <Target size={13} /> {state.todayCount || 0}/{state.dailyGoal || 12}
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-area">
        {currentModule ? (
          <LessonView
            key={`${currentModule.id}-${openLesson.section}`}
            module={currentModule}
            nextModule={nextModule}
            initialSection={openLesson.section}
            state={state}
            onBack={() => setOpenLesson(null)}
            onOpenNextModule={handleOpenModule}
            onChangeDrillMode={handleChangeDrillMode}
            onAnswer={handleAnswer}
            onOverrideCorrect={handleOverrideCorrect}
            onCompleteModule={handleCompleteModule}
            onSaveModuleNotes={handleSaveModuleNotes}
            onAddExtraExercise={handleAddExtraExercise}
            onDeleteExtraExercise={handleDeleteExtraExercise}
            onNotify={showToast}
          />
        ) : activeTab === 'roadmap' ? (
          <RoadmapView
            modules={modules}
            state={state}
            dueCount={dueCount}
            activeMistakesCount={activeMistakesCount}
            onOpenModule={handleOpenModule}
            onGoTab={handleGoTab}
          />
        ) : activeTab === 'review' ? (
          <ReviewView
            modules={modules}
            state={state}
            nowTs={nowTs}
            onAnswer={handleAnswer}
            onOverrideCorrect={handleOverrideCorrect}
            onRateSrs={handleRateSrs}
            onChangeDrillMode={handleChangeDrillMode}
            onGoRoadmap={() => handleGoTab('roadmap')}
          />
        ) : activeTab === 'mistakes' ? (
          <MistakesLabView
            state={state}
            onAnswer={handleAnswer}
            onOverrideCorrect={handleOverrideCorrect}
            onChangeDrillMode={handleChangeDrillMode}
            onRemoveMistake={handleRemoveMistake}
            onClearMastered={handleClearMastered}
            onGoRoadmap={() => handleGoTab('roadmap')}
          />
        ) : (
          <CustomCurriculumView
            state={state}
            onCreateCustomModule={handleCreateCustomModule}
            onDeleteCustomModule={handleDeleteCustomModule}
            onOpenModule={handleOpenModule}
            onUpdateSettings={handleUpdateSettings}
            onUpdateDailyGoal={(dailyGoal) => {
              setState((prev) => ({ ...prev, dailyGoal }));
              showToast(`Цель дня: ${dailyGoal} фраз`);
            }}
            onImportState={handleImportState}
            onResetProgress={handleResetProgress}
            onNotify={showToast}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="bottom-nav" aria-label="Нижняя навигация">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const count = getBadgeCount(id);
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              className={`nav-btn ${active ? 'active' : ''}`}
              onClick={() => handleGoTab(id)}
              id={`nav-tab-${id}`}
            >
              <Icon size={20} strokeWidth={active ? 2.4 : 2} />
              <span>{label}</span>
              {count > 0 && (
                <span className={`nav-badge ${id === 'mistakes' ? 'danger' : ''}`}>
                  {count > 99 ? '99+' : count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, ChevronRight, Clock, BookOpen, Flame, Target } from 'lucide-react';
import { LEVELS } from '../data/curriculum.js';

export default function RoadmapView({
  modules,
  state,
  dueCount,
  activeMistakesCount,
  onOpenModule,
  onGoTab,
}) {
  const [selectedLevel, setSelectedLevel] = useState('ALL');

  const continueModule = useMemo(() => {
    const found = modules.find((m) => m.id === state.lastOpenedModuleId);
    if (found) return found;
    return modules.find((m) => m.id === 'a0-present-simple-pos') || modules[0];
  }, [modules, state.lastOpenedModuleId]);

  const completedCount = useMemo(() => {
    return modules.filter((m) => state.completedModules?.[m.id]).length;
  }, [modules, state.completedModules]);

  const accuracy = useMemo(() => {
    if (!state.totalAttempts) return null;
    return Math.round((state.totalCorrect / state.totalAttempts) * 100);
  }, [state.totalCorrect, state.totalAttempts]);

  const goalPct = Math.min(100, Math.round(((state.todayCount || 0) / (state.dailyGoal || 12)) * 100));

  const visibleLevels = selectedLevel === 'ALL' ? LEVELS : LEVELS.filter((l) => l.id === selectedLevel);

  return (
    <div>
      <div className="hero-summary">
        <div className="stack-sm" style={{ flex: 1 }}>
          <h1 style={{ fontSize: 'clamp(1.32rem, 3.8vw, 1.75rem)' }}>
            Карта обучения: с&nbsp;нуля до&nbsp;C1
          </h1>
          <p className="page-lead" style={{ fontSize: '0.9rem' }}>
            Короткие формулы без воды → перевод RU → EN → озвучка → закрепление ошибок.
          </p>
          <div style={{ marginTop: 4 }}>
            <div className="row-between" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 5 }}>
              <span className="row" style={{ gap: 5 }}>
                <Target size={14} color="var(--primary)" />
                Цель дня: <strong>{state.todayCount || 0} / {state.dailyGoal || 12}</strong> фраз
              </span>
              <span className="row" style={{ gap: 4, color: 'var(--accent)', fontWeight: 700 }}>
                <Flame size={14} /> {state.streak || 0} дн.
              </span>
            </div>
            <div className="progress-track">
              <div className={`progress-fill ${goalPct >= 100 ? 'success' : ''}`} style={{ width: `${goalPct}%` }} />
            </div>
          </div>
        </div>

        <div className="hero-metrics">
          <div className="metric-box">
            <div className="metric-value">{completedCount}/{modules.length}</div>
            <div className="metric-label">Уроков</div>
          </div>
          <div className="metric-box">
            <div className="metric-value">{accuracy === null ? '—' : `${accuracy}%`}</div>
            <div className="metric-label">Точность</div>
          </div>
          <button
            type="button"
            className="metric-box"
            onClick={() => onGoTab(activeMistakesCount > 0 ? 'mistakes' : 'review')}
            style={{ cursor: 'pointer' }}
            title="Перейти к повторению"
          >
            <div className="metric-value" style={{ color: activeMistakesCount > 0 ? 'var(--danger)' : 'var(--primary)' }}>
              {activeMistakesCount > 0 ? activeMistakesCount : dueCount}
            </div>
            <div className="metric-label">{activeMistakesCount > 0 ? 'Ошибок' : 'К повтору'}</div>
          </button>
        </div>
      </div>

      {continueModule && (
        <button
          type="button"
          className="continue-strip"
          onClick={() => onOpenModule(continueModule.id, 'theory')}
          id="continue-lesson-btn"
        >
          <div style={{ minWidth: 0 }}>
            <div className="continue-eyebrow">
              {state.completedModules?.[continueModule.id] ? 'Закрепить урок' : 'Продолжить обучение'} • {continueModule.level}
            </div>
            <div className="continue-title">{continueModule.title}</div>
          </div>
          <ArrowRight size={20} style={{ flexShrink: 0 }} />
        </button>
      )}

      <div className="level-tabs" role="tablist" aria-label="Фильтр по уровням">
        <button
          type="button"
          role="tab"
          aria-selected={selectedLevel === 'ALL'}
          className={`filter-chip ${selectedLevel === 'ALL' ? 'active' : ''}`}
          onClick={() => setSelectedLevel('ALL')}
        >
          Все уровни
        </button>
        {LEVELS.map((lvl) => (
          <button
            key={lvl.id}
            type="button"
            role="tab"
            aria-selected={selectedLevel === lvl.id}
            className={`filter-chip ${selectedLevel === lvl.id ? 'active' : ''}`}
            onClick={() => setSelectedLevel(lvl.id)}
          >
            {lvl.id}
          </button>
        ))}
      </div>

      {visibleLevels.map((level) => {
        const levelModules = modules.filter((m) => m.level === level.id);
        if (levelModules.length === 0) return null;

        return (
          <section key={level.id} className="level-section" aria-labelledby={`lvl-${level.id}`}>
            <div className="level-heading">
              <div className="level-heading-left">
                <h2 id={`lvl-${level.id}`}>{level.title}</h2>
                <span className="level-heading-desc">{level.description}</span>
              </div>
            </div>

            <div className="module-list">
              {levelModules.map((mod) => {
                const doneInfo = state.completedModules?.[mod.id];
                const totalCards = mod.exercises.length;
                const practicedCount = mod.exercises.filter(
                  (ex) => state.cardProgress?.[ex.id]?.correct > 0
                ).length;
                const pct = totalCards > 0 ? Math.round((practicedCount / totalCards) * 100) : 0;

                return (
                  <button
                    key={mod.id}
                    type="button"
                    className="module-card"
                    onClick={() => onOpenModule(mod.id, 'theory')}
                    id={`module-card-${mod.id}`}
                  >
                    <div className="module-card-top">
                      <div style={{ minWidth: 0 }}>
                        <div className="row-wrap" style={{ gap: 6, marginBottom: 7 }}>
                          <span className={`level-pill level-${mod.level}`}>{mod.level}</span>
                          {mod.isCustom && <span className="tag-pill accent">Свой урок</span>}
                          {!mod.isCustom && mod.hasOverride && <span className="tag-pill">+ заметки</span>}
                        </div>
                        <div className="module-title">{mod.title}</div>
                        <div className="module-subtitle">{mod.subtitle}</div>
                      </div>
                      <span className={`module-status-dot ${doneInfo ? 'done' : ''}`}>
                        {doneInfo ? <Check size={15} strokeWidth={2.5} /> : <ChevronRight size={16} />}
                      </span>
                    </div>

                    <div className="stack-sm" style={{ marginTop: 'auto' }}>
                      <div className="progress-track" style={{ height: 5 }}>
                        <div
                          className={`progress-fill ${doneInfo ? 'success' : ''}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="module-meta">
                        <span className="row" style={{ gap: 10 }}>
                          <span className="row" style={{ gap: 4 }}>
                            <BookOpen size={13} /> {totalCards} фраз
                          </span>
                          <span className="row" style={{ gap: 4 }}>
                            <Clock size={13} /> ~{mod.estMinutes || 6} мин
                          </span>
                        </span>
                        <span style={{ color: doneInfo ? 'var(--success)' : 'var(--text-muted)', fontWeight: 600 }}>
                          {doneInfo ? `Лучший: ${doneInfo.bestAccuracy}%` : practicedCount > 0 ? `${practicedCount}/${totalCards}` : 'Открыть'}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}

      <div className="disclaimer-footer">
        <strong>О методике:</strong> «Формула EN» — независимый учебный тренажёр, построенный вокруг поэтапной системы грамматических формул и активного перевода RU → EN (в духе популярных структурированных видеокурсов, таких как стиль преподавателя Bebris). Приложение не связано с каким-либо YouTube-каналом, не использует защищённые авторским правом транскрипты и позволяет добавлять собственные конспекты в разделе «Свой план».
      </div>
    </div>
  );
}

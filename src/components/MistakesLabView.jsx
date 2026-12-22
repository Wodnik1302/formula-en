import React, { useMemo, useState } from 'react';
import { CheckCircle2, Play, RotateCcw, Trash2 } from 'lucide-react';
import AudioButtons from './AudioButtons.jsx';
import DrillSession from './DrillSession.jsx';

export default function MistakesLabView({
  state,
  onAnswer,
  onOverrideCorrect,
  onChangeDrillMode,
  onRemoveMistake,
  onClearMastered,
  onGoRoadmap,
}) {
  const [drillItems, setDrillItems] = useState(null);
  const [filter, setFilter] = useState('active'); // 'active' | 'mastered'

  const allMistakes = useMemo(() => {
    return Object.values(state.mistakes || {}).sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0));
  }, [state.mistakes]);

  const activeMistakes = useMemo(() => allMistakes.filter((m) => !m.mastered), [allMistakes]);
  const masteredMistakes = useMemo(() => allMistakes.filter((m) => m.mastered), [allMistakes]);

  const tagSummary = useMemo(() => {
    const map = {};
    for (const m of activeMistakes) {
      const tag = m.grammarTag || 'Разное';
      map[tag] = (map[tag] || 0) + (m.errorCount || 1);
    }
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [activeMistakes]);

  if (drillItems) {
    const exercises = drillItems.map((m) => ({
      id: m.cardId,
      ru: m.ru,
      en: m.en,
      accept: m.accept || [],
      hint: m.hint || '',
      tip: m.tip || '',
      grammarTag: m.grammarTag || '',
      context: 'Работа над ошибкой',
      moduleId: m.moduleId,
    }));

    return (
      <div className="stack-md">
        <div className="row-between">
          <h2>Работа над ошибками</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDrillItems(null)}>
            К списку
          </button>
        </div>
        <DrillSession
          exercises={exercises}
          moduleId="mistakes-lab"
          modeLabel="Лаборатория ошибок"
          settings={state.settings}
          onChangeMode={onChangeDrillMode}
          onAnswer={(card, isCorrect, userAttempt) =>
            onAnswer(card.moduleId || 'mistakes-lab', card, isCorrect, userAttempt)
          }
          onOverrideCorrect={(card) => onOverrideCorrect(card.moduleId || 'mistakes-lab', card)}
          onExit={() => setDrillItems(null)}
        />
      </div>
    );
  }

  const shown = filter === 'active' ? activeMistakes : masteredMistakes;

  return (
    <div className="stack-lg">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <h1>Лаборатория ошибок</h1>
        <p className="page-lead">
          Каждая неточность в переводе попадает сюда. Двух верных ответов подряд достаточно, чтобы пометить фразу исправленной.
        </p>
      </div>

      <div className="mistake-stats-grid">
        <div className="card card-pad" style={{ textAlign: 'center' }}>
          <div className="metric-value" style={{ color: activeMistakes.length > 0 ? 'var(--danger)' : 'var(--success)' }}>
            {activeMistakes.length}
          </div>
          <div className="metric-label">Активных</div>
        </div>
        <div className="card card-pad" style={{ textAlign: 'center' }}>
          <div className="metric-value" style={{ color: 'var(--success)' }}>{masteredMistakes.length}</div>
          <div className="metric-label">Исправлено</div>
        </div>
        <div className="card card-pad" style={{ textAlign: 'center' }}>
          <div className="metric-value">{tagSummary[0]?.[0] || '—'}</div>
          <div className="metric-label">Частая тема</div>
        </div>
      </div>

      {activeMistakes.length > 0 && (
        <div className="card card-pad stack-md">
          {tagSummary.length > 0 && (
            <div className="stack-sm">
              <span className="field-label">Где ошибаетесь чаще всего</span>
              <div className="row-wrap" style={{ gap: 6 }}>
                {tagSummary.map(([tag, count]) => (
                  <button
                    key={tag}
                    type="button"
                    className="tag-pill danger"
                    style={{ cursor: 'pointer' }}
                    onClick={() =>
                      setDrillItems(activeMistakes.filter((m) => (m.grammarTag || 'Разное') === tag))
                    }
                    title="Отработать только эту тему"
                  >
                    {tag}: {count}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            className="btn btn-accent btn-lg btn-full"
            onClick={() => setDrillItems(activeMistakes)}
          >
            <Play size={18} />
            Отработать все ошибки ({activeMistakes.length})
          </button>
        </div>
      )}

      <div className="row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div className="segmented auto" role="tablist">
          <button
            type="button"
            className={`seg-btn ${filter === 'active' ? 'active' : ''}`}
            onClick={() => setFilter('active')}
          >
            Активные ({activeMistakes.length})
          </button>
          <button
            type="button"
            className={`seg-btn ${filter === 'mastered' ? 'active' : ''}`}
            onClick={() => setFilter('mastered')}
          >
            Исправленные ({masteredMistakes.length})
          </button>
        </div>

        {filter === 'mastered' && masteredMistakes.length > 0 && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClearMastered}>
            Очистить список
          </button>
        )}
      </div>

      {shown.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <CheckCircle2 size={24} />
          </div>
          <h3>{filter === 'active' ? 'Активных ошибок нет' : 'Пока нет исправленных фраз'}</h3>
          <p className="page-lead">
            {filter === 'active'
              ? 'Отличный результат! Ошибочные переводы из любых уроков появятся здесь автоматически.'
              : 'Когда вы дважды верно переведёте проблемную фразу, она переместится сюда.'}
          </p>
          {filter === 'active' && (
            <button type="button" className="btn btn-primary" onClick={onGoRoadmap}>
              К урокам
            </button>
          )}
        </div>
      ) : (
        <div className="stack-sm">
          {shown.map((m) => (
            <div key={m.cardId} className="mistake-card">
              <div className="row-between" style={{ alignItems: 'flex-start' }}>
                <div className="row-wrap" style={{ gap: 6 }}>
                  {m.grammarTag && <span className="tag-pill">{m.grammarTag}</span>}
                  {!m.mastered && (
                    <span className="tag-pill danger">Ошибок: {m.errorCount || 1}</span>
                  )}
                  {!m.mastered && (m.fixStreak || 0) > 0 && (
                    <span className="tag-pill success">Исправление: {m.fixStreak}/2</span>
                  )}
                  {m.mastered && <span className="tag-pill success">Исправлено</span>}
                </div>
                <div className="row" style={{ gap: 4 }}>
                  <AudioButtons text={m.en} settings={state.settings} compact />
                  <button
                    type="button"
                    className="icon-btn"
                    title="Убрать из списка"
                    onClick={() => onRemoveMistake(m.cardId)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>{m.ru}</div>

              <div className="mistake-pair" style={{ marginTop: 2 }}>
                {m.userAttempt && m.userAttempt !== '(пропущено)' && (
                  <span className="mistake-bad">Ваш ввод: {m.userAttempt}</span>
                )}
                <span className="mistake-good">Верно: {m.en}</span>
                {m.tip && <span className="mistake-why">{m.tip}</span>}
              </div>

              {!m.mastered && (
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() => setDrillItems([m])}
                >
                  <RotateCcw size={14} />
                  Потренировать фразу
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

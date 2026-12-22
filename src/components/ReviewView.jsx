import React, { useMemo, useState } from 'react';
import { CalendarCheck2, Layers, Play, Sparkles } from 'lucide-react';
import { formatDueLabel, isCardDue } from '../lib/srs.js';
import AudioButtons from './AudioButtons.jsx';
import DrillSession from './DrillSession.jsx';

export default function ReviewView({
  modules,
  state,
  nowTs,
  onAnswer,
  onOverrideCorrect,
  onRateSrs,
  onChangeDrillMode,
  onGoRoadmap,
}) {
  const [sessionCards, setSessionCards] = useState(null);
  const [sessionMode, setSessionMode] = useState('flashcard');

  const allCards = useMemo(() => {
    const list = [];
    for (const mod of modules) {
      for (const ex of mod.exercises) {
        list.push({ ...ex, moduleId: mod.id, level: mod.level, moduleTitle: mod.title });
      }
    }
    return list;
  }, [modules]);

  const dueCards = useMemo(() => {
    return allCards
      .filter((card) => isCardDue(state.srs?.[card.id], nowTs))
      .sort((a, b) => (state.srs?.[a.id]?.dueAt || 0) - (state.srs?.[b.id]?.dueAt || 0));
  }, [allCards, state.srs, nowTs]);

  const scheduledCards = useMemo(() => {
    return allCards
      .filter((card) => Boolean(state.srs?.[card.id]))
      .sort((a, b) => (state.srs?.[a.id]?.dueAt || 0) - (state.srs?.[b.id]?.dueAt || 0));
  }, [allCards, state.srs]);

  const masteredCount = useMemo(() => {
    return scheduledCards.filter((c) => (state.srs?.[c.id]?.intervalDays || 0) >= 7).length;
  }, [scheduledCards, state.srs]);

  if (sessionCards) {
    return (
      <div className="stack-md">
        <div className="row-between">
          <h2>Интервальное повторение</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSessionCards(null)}>
            Закрыть
          </button>
        </div>
        <DrillSession
          exercises={sessionCards}
          moduleId="srs-review"
          modeLabel="Повторение SRS"
          settings={state.settings}
          srsMap={state.srs}
          allowSrsRating
          initialMode={sessionMode}
          onChangeMode={onChangeDrillMode}
          onAnswer={(card, isCorrect, userAttempt) =>
            onAnswer(card.moduleId || 'srs-review', card, isCorrect, userAttempt, { skipAutoSrs: true })
          }
          onOverrideCorrect={(card) => onOverrideCorrect(card.moduleId || 'srs-review', card)}
          onRateSrs={(card, quality) => onRateSrs(card.id, quality)}
          onExit={() => setSessionCards(null)}
        />
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <h1>Интервальное повторение (SRS)</h1>
        <p className="page-lead">
          Сложные фразы возвращаются чаще, уверенные — реже. Всё хранится локально на вашем устройстве.
        </p>
      </div>

      <div className="mistake-stats-grid">
        <div className="card card-pad" style={{ textAlign: 'center' }}>
          <div className="metric-value" style={{ color: dueCards.length > 0 ? 'var(--accent)' : 'var(--success)' }}>
            {dueCards.length}
          </div>
          <div className="metric-label">Пора сегодня</div>
        </div>
        <div className="card card-pad" style={{ textAlign: 'center' }}>
          <div className="metric-value">{scheduledCards.length}</div>
          <div className="metric-label">В цикле SRS</div>
        </div>
        <div className="card card-pad" style={{ textAlign: 'center', gridColumn: 'span 1' }}>
          <div className="metric-value" style={{ color: 'var(--success)' }}>{masteredCount}</div>
          <div className="metric-label">Закреплено (7+ дн.)</div>
        </div>
      </div>

      {dueCards.length > 0 ? (
        <div className="card card-pad stack-md">
          <div className="row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h3>Очередь на сейчас: {dueCards.length} фраз</h3>
              <p className="page-lead" style={{ fontSize: '0.86rem' }}>
                Выберите быстрые карточки с самооценкой или активный перевод вручную.
              </p>
            </div>
          </div>
          <div className="row-wrap" style={{ gap: 10 }}>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => {
                setSessionMode('flashcard');
                setSessionCards(dueCards);
              }}
            >
              <Play size={17} />
              Карточки (самооценка)
            </button>
            <button
              type="button"
              className="btn btn-soft btn-lg"
              onClick={() => {
                setSessionMode(state.settings?.drillMode || 'typing');
                setSessionCards(dueCards);
              }}
            >
              Перевод RU → EN
            </button>
          </div>
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-state-icon">
            {scheduledCards.length > 0 ? <CalendarCheck2 size={24} /> : <Layers size={24} />}
          </div>
          <h3>{scheduledCards.length > 0 ? 'На сегодня всё повторено!' : 'Очередь пока пуста'}</h3>
          <p className="page-lead">
            {scheduledCards.length > 0
              ? 'Отличный темп! Можно потренировать новый урок на карте или повторить случайную подборку прямо сейчас.'
              : 'Пройдите любой урок на вкладке «Карта», и фразы автоматически попадут в расписание повторений.'}
          </p>
          <div className="row-wrap" style={{ justifyContent: 'center', marginTop: 6 }}>
            <button type="button" className="btn btn-primary" onClick={onGoRoadmap}>
              Открыть карту уроков
            </button>
            {scheduledCards.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSessionMode('typing');
                  setSessionCards(scheduledCards.slice(0, 10));
                }}
              >
                <Sparkles size={16} />
                Повторить вне очереди (до 10)
              </button>
            )}
          </div>
        </div>
      )}

      {scheduledCards.length > 0 && (
        <div className="stack-sm">
          <h3>Ближайшее расписание</h3>
          <div className="stack-sm">
            {scheduledCards.slice(0, 12).map((card) => {
              const entry = state.srs[card.id];
              const due = isCardDue(entry);
              return (
                <div key={card.id} className="example-row">
                  <div style={{ minWidth: 0 }}>
                    <div className="row-wrap" style={{ gap: 6, marginBottom: 4 }}>
                      <span className={`level-pill level-${card.level}`}>{card.level}</span>
                      <span className={`tag-pill ${due ? 'accent' : ''}`}>
                        {formatDueLabel(entry)}
                      </span>
                    </div>
                    <div className="example-en">{card.en}</div>
                    <div className="example-ru">{card.ru}</div>
                  </div>
                  <AudioButtons text={card.en} settings={state.settings} compact />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

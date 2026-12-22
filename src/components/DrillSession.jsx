import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { buildChoices, buildWordBank, checkTranslation } from '../lib/checker.js';
import { formatNextInterval } from '../lib/srs.js';
import { speakEnglish } from '../lib/audio.js';
import AudioButtons from './AudioButtons.jsx';

export default function DrillSession({
  exercises,
  modeLabel = 'Тренировка',
  settings,
  srsMap = {},
  allowSrsRating = false,
  initialMode,
  onChangeMode,
  onAnswer,
  onOverrideCorrect,
  onRateSrs,
  onComplete,
  onExit,
  nextModule,
  onOpenNextModule,
}) {
  const [mode, setMode] = useState(initialMode || settings?.drillMode || 'typing');
  const [queue, setQueue] = useState(() => exercises);
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const [selectedTokens, setSelectedTokens] = useState([]);
  const [pickedChoice, setPickedChoice] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [flashcardRevealed, setFlashcardRevealed] = useState(false);
  const [feedback, setFeedback] = useState(null); // { isCorrect, diff, userAnswer, overridden }
  const [sessionStats, setSessionStats] = useState({ correct: 0, wrong: 0, wrongItems: [] });
  const [finished, setFinished] = useState(false);
  const [srsRated, setSrsRated] = useState(false);
  const inputRef = useRef(null);

  const current = queue[index];

  const wordBank = useMemo(() => (current ? buildWordBank(current) : []), [current]);
  const choices = useMemo(() => (current ? buildChoices(current) : []), [current]);

  useEffect(() => {
    if (!finished && !feedback && mode === 'typing' && inputRef.current) {
      // Only auto-focus on desktop so Android keyboard doesn't jump unexpectedly on load
      if (window.innerWidth >= 960) {
        inputRef.current.focus();
      }
    }
  }, [index, mode, finished, feedback]);

  const switchMode = (newMode) => {
    setMode(newMode);
    setTyped('');
    setSelectedTokens([]);
    setPickedChoice('');
    setFlashcardRevealed(false);
    if (!feedback && onChangeMode && newMode !== 'flashcard') {
      onChangeMode(newMode);
    }
  };

  const resetInputs = () => {
    setTyped('');
    setSelectedTokens([]);
    setPickedChoice('');
    setShowHint(false);
    setFlashcardRevealed(false);
    setFeedback(null);
    setSrsRated(false);
  };

  const playAutoAudio = (text) => {
    if (settings?.autoPlayAudio && text) {
      speakEnglish(text, {
        rate: settings?.normalRate || 0.96,
        voiceURI: settings?.voiceURI || '',
      });
    }
  };

  const submitAnswer = (rawAnswer) => {
    if (!current || feedback) return;
    const answerText = String(rawAnswer || '').trim();
    if (!answerText) return;

    const result = checkTranslation(answerText, current);
    setFeedback({
      isCorrect: result.isCorrect,
      diff: result.diff,
      userAnswer: answerText,
      overridden: false,
    });

    if (result.isCorrect) {
      setSessionStats((prev) => ({ ...prev, correct: prev.correct + 1 }));
    } else {
      setSessionStats((prev) => ({
        ...prev,
        wrong: prev.wrong + 1,
        wrongItems: prev.wrongItems.some((x) => x.id === current.id)
          ? prev.wrongItems
          : [...prev.wrongItems, current],
      }));
    }

    onAnswer?.(current, result.isCorrect, answerText);
    playAutoAudio(current.en);
  };

  const handleOverride = () => {
    if (!current || !feedback || feedback.isCorrect) return;
    setFeedback((prev) => ({ ...prev, isCorrect: true, overridden: true }));
    setSessionStats((prev) => ({
      correct: prev.correct + 1,
      wrong: Math.max(0, prev.wrong - 1),
      wrongItems: prev.wrongItems.filter((x) => x.id !== current.id),
    }));
    onOverrideCorrect?.(current);
  };

  const handleFlashcardRate = (quality) => {
    if (!current) return;
    const isGood = quality !== 'again';
    onRateSrs?.(current, quality);
    onAnswer?.(current, isGood, isGood ? current.en : '(повтор карточки)');

    if (isGood) {
      setSessionStats((prev) => ({ ...prev, correct: prev.correct + 1 }));
    } else {
      setSessionStats((prev) => ({
        ...prev,
        wrong: prev.wrong + 1,
        wrongItems: prev.wrongItems.some((x) => x.id === current.id)
          ? prev.wrongItems
          : [...prev.wrongItems, current],
      }));
    }

    advance(quality === 'again');
  };

  const handlePostFeedbackSrs = (quality) => {
    if (!current || srsRated) return;
    setSrsRated(true);
    onRateSrs?.(current, quality);
    advance(quality === 'again');
  };

  const advance = (requeue = false) => {
    const nextQueue = requeue && current ? [...queue, current] : queue;
    if (requeue && current) {
      setQueue(nextQueue);
    }

    if (index + 1 >= nextQueue.length) {
      setFinished(true);
      const total = sessionStats.correct + sessionStats.wrong;
      const accuracy = total > 0 ? Math.round((sessionStats.correct / total) * 100) : 100;
      onComplete?.({ accuracy, correct: sessionStats.correct, total });
    } else {
      setIndex((i) => i + 1);
      resetInputs();
    }
  };

  const restartSession = (items = exercises) => {
    setQueue(items);
    setIndex(0);
    setSessionStats({ correct: 0, wrong: 0, wrongItems: [] });
    setFinished(false);
    resetInputs();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (feedback) {
        if (!allowSrsRating || srsRated) advance(false);
      } else if (mode === 'typing' && typed.trim()) {
        submitAnswer(typed);
      } else if (mode === 'bank' && selectedTokens.length > 0) {
        submitAnswer(selectedTokens.map((t) => t.text).join(' '));
      } else if (mode === 'choice' && pickedChoice) {
        submitAnswer(pickedChoice);
      }
    }
  };

  if (!exercises || exercises.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">
          <Sparkles size={24} />
        </div>
        <h3>Пока нет упражнений</h3>
        <p className="page-lead">Добавьте свои фразы RU → EN во вкладке «Свой план» или «Мои заметки».</p>
      </div>
    );
  }

  if (finished) {
    const total = sessionStats.correct + sessionStats.wrong;
    const accuracy = total > 0 ? Math.round((sessionStats.correct / total) * 100) : 100;

    return (
      <div className="summary-card">
        <div className="summary-icon">
          <Trophy size={28} />
        </div>
        <div className="stack-sm">
          <h2>Отличная работа!</h2>
          <p className="page-lead">
            Сессия «{modeLabel}» завершена. Прогресс и расписание повторений сохранены.
          </p>
        </div>

        <div className="summary-stats">
          <div className="metric-box">
            <div className="metric-value" style={{ color: 'var(--success)' }}>{accuracy}%</div>
            <div className="metric-label">Точность</div>
          </div>
          <div className="metric-box">
            <div className="metric-value">{sessionStats.correct}</div>
            <div className="metric-label">Верно</div>
          </div>
          <div className="metric-box">
            <div className="metric-value" style={{ color: sessionStats.wrong > 0 ? 'var(--danger)' : 'var(--text)' }}>
              {sessionStats.wrong}
            </div>
            <div className="metric-label">Ошибок</div>
          </div>
        </div>

        <div className="stack-sm" style={{ width: '100%', maxWidth: 360, marginTop: 6 }}>
          {sessionStats.wrongItems.length > 0 && (
            <button
              type="button"
              className="btn btn-danger-soft btn-lg btn-full"
              onClick={() => restartSession(sessionStats.wrongItems)}
            >
              <RotateCcw size={18} />
              Отработать ошибки ({sessionStats.wrongItems.length})
            </button>
          )}
          {nextModule && onOpenNextModule && (
            <button
              type="button"
              className="btn btn-primary btn-lg btn-full"
              onClick={() => onOpenNextModule(nextModule.id)}
            >
              Следующий урок: {nextModule.level}
              <ArrowRight size={18} />
            </button>
          )}
          <div className="row" style={{ width: '100%' }}>
            <button
              type="button"
              className="btn btn-secondary btn-full"
              onClick={() => restartSession(exercises)}
            >
              Пройти снова
            </button>
            {onExit && (
              <button type="button" className="btn btn-ghost btn-full" onClick={onExit}>
                Готово
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const progressPct = Math.round(((index + (feedback ? 1 : 0)) / queue.length) * 100);
  const currentSrs = srsMap[current.id];

  const handleToggleBankToken = (tok) => {
    if (feedback) return;
    setSelectedTokens((prev) => {
      if (prev.some((t) => t.id === tok.id)) {
        return prev.filter((t) => t.id !== tok.id);
      }
      return [...prev, tok];
    });
  };

  return (
    <div className="drill-shell" onKeyDown={handleKeyDown}>
      <div className="drill-progress-row">
        <div className="progress-track" style={{ flex: 1 }}>
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
        <span className="drill-count">
          {index + 1} / {queue.length}
        </span>
      </div>

      <div className="segmented" role="tablist" aria-label="Режим тренировки">
        <button
          type="button"
          className={`seg-btn ${mode === 'typing' ? 'active' : ''}`}
          onClick={() => switchMode('typing')}
        >
          Ввод
        </button>
        <button
          type="button"
          className={`seg-btn ${mode === 'bank' ? 'active' : ''}`}
          onClick={() => switchMode('bank')}
        >
          Слова
        </button>
        <button
          type="button"
          className={`seg-btn ${mode === 'choice' ? 'active' : ''}`}
          onClick={() => switchMode('choice')}
        >
          Выбор
        </button>
        {allowSrsRating && (
          <button
            type="button"
            className={`seg-btn ${mode === 'flashcard' ? 'active' : ''}`}
            onClick={() => switchMode('flashcard')}
          >
            Карточка
          </button>
        )}
      </div>

      <div className="drill-card">
        <div className="prompt-meta">
          <div className="row-wrap" style={{ gap: 6 }}>
            {current.context && <span className="tag-pill">{current.context}</span>}
            {current.grammarTag && <span className="tag-pill">{current.grammarTag}</span>}
          </div>
          {current.hint && !showHint && !feedback && !flashcardRevealed && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ color: 'var(--accent)', padding: '4px 8px' }}
              onClick={() => setShowHint(true)}
            >
              <HelpCircle size={15} />
              Подсказка
            </button>
          )}
        </div>

        <div className="stack-sm">
          <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Переведите на английский
          </span>
          <div className="prompt-ru">{current.ru}</div>
        </div>

        {showHint && current.hint && (
          <div className="prompt-hint-box">
            <strong>Подсказка:</strong> {current.hint}
          </div>
        )}

        {/* FLASHCARD MODE (SRS) */}
        {mode === 'flashcard' && (
          <div className="stack-md">
            {!flashcardRevealed ? (
              <button
                type="button"
                className="btn btn-primary btn-lg btn-full"
                onClick={() => {
                  setFlashcardRevealed(true);
                  playAutoAudio(current.en);
                }}
              >
                <Eye size={18} />
                Показать перевод
              </button>
            ) : (
              <div className="stack-md">
                <div className="callout" style={{ background: 'var(--surface-muted)', borderLeftColor: 'var(--primary)' }}>
                  <div className="row-between" style={{ alignItems: 'flex-start' }}>
                    <div style={{ fontSize: '1.18rem', fontWeight: 700, color: 'var(--text)' }}>
                      {current.en}
                    </div>
                    <AudioButtons text={current.en} settings={settings} />
                  </div>
                  {current.tip && (
                    <p style={{ marginTop: 8, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                      {current.tip}
                    </p>
                  )}
                </div>

                <div className="stack-sm">
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textAlign: 'center' }}>
                    Насколько легко вспомнили?
                  </span>
                  <div className="srs-rating-grid">
                    <button type="button" className="srs-btn again" onClick={() => handleFlashcardRate('again')}>
                      Снова
                      <small>{formatNextInterval(currentSrs, 'again')}</small>
                    </button>
                    <button type="button" className="srs-btn hard" onClick={() => handleFlashcardRate('hard')}>
                      Трудно
                      <small>{formatNextInterval(currentSrs, 'hard')}</small>
                    </button>
                    <button type="button" className="srs-btn good" onClick={() => handleFlashcardRate('good')}>
                      Хорошо
                      <small>{formatNextInterval(currentSrs, 'good')}</small>
                    </button>
                    <button type="button" className="srs-btn easy" onClick={() => handleFlashcardRate('easy')}>
                      Легко
                      <small>{formatNextInterval(currentSrs, 'easy')}</small>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TYPING MODE */}
        {mode === 'typing' && (
          <div className="stack-sm">
            <label htmlFor="ru-en-input" className="sr-only">
              Ваш перевод на английский
            </label>
            <input
              ref={inputRef}
              id="ru-en-input"
              type="text"
              className={`drill-input ${
                feedback ? (feedback.isCorrect ? 'correct' : 'wrong') : ''
              }`}
              placeholder="Напишите перевод на английском…"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              disabled={Boolean(feedback)}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="sentences"
              spellCheck="false"
            />
            {!feedback && (
              <div className="row" style={{ gap: 8, marginTop: 4 }}>
                <button
                  type="button"
                  id="check-answer-btn"
                  className="btn btn-primary btn-lg"
                  style={{ flex: 1 }}
                  disabled={!typed.trim()}
                  onClick={() => submitAnswer(typed)}
                >
                  Проверить
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-lg"
                  onClick={() => submitAnswer('(пропущено)')}
                  title="Посмотреть ответ"
                >
                  Не знаю
                </button>
              </div>
            )}
          </div>
        )}

        {/* WORD BANK MODE */}
        {mode === 'bank' && (
          <div className="stack-md">
            <div
              className={`word-answer-zone ${selectedTokens.length > 0 ? 'filled' : ''}`}
              aria-label="Собранное предложение"
            >
              {selectedTokens.length === 0 ? (
                <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Нажимайте на слова ниже, чтобы собрать перевод
                </span>
              ) : (
                selectedTokens.map((tok) => (
                  <button
                    key={tok.id}
                    type="button"
                    className="word-chip selected"
                    onClick={() => handleToggleBankToken(tok)}
                    disabled={Boolean(feedback)}
                  >
                    {tok.text}
                  </button>
                ))
              )}
            </div>

            <div className="word-bank">
              {wordBank.map((tok) => {
                const used = selectedTokens.some((t) => t.id === tok.id);
                return (
                  <button
                    key={tok.id}
                    type="button"
                    className={`word-chip ${used ? 'used' : ''}`}
                    onClick={() => !used && handleToggleBankToken(tok)}
                    disabled={used || Boolean(feedback)}
                  >
                    {tok.text}
                  </button>
                );
              })}
            </div>

            {!feedback && (
              <div className="row" style={{ gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  style={{ flex: 1 }}
                  disabled={selectedTokens.length === 0}
                  onClick={() => submitAnswer(selectedTokens.map((t) => t.text).join(' '))}
                >
                  Проверить
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-lg"
                  onClick={() => setSelectedTokens([])}
                  disabled={selectedTokens.length === 0}
                  title="Очистить"
                >
                  <RotateCcw size={17} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* MULTIPLE CHOICE MODE */}
        {mode === 'choice' && (
          <div className="stack-md">
            <div className="choice-list">
              {choices.map((opt, i) => {
                const isTarget = opt.toLowerCase() === current.en.toLowerCase();
                let cls = 'choice-btn';
                if (feedback) {
                  if (isTarget) cls += ' correct';
                  else if (opt === pickedChoice) cls += ' wrong';
                } else if (opt === pickedChoice) {
                  cls += ' picked';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    className={cls}
                    disabled={Boolean(feedback)}
                    onClick={() => {
                      setPickedChoice(opt);
                      submitAnswer(opt);
                    }}
                  >
                    <span className="choice-key">{i + 1}</span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* FEEDBACK PANEL */}
        {feedback && mode !== 'flashcard' && (
          <div className={`feedback-panel ${feedback.isCorrect ? 'correct' : 'wrong'}`} role="status">
            <div className="row-between" style={{ alignItems: 'flex-start' }}>
              <div className="feedback-title">
                {feedback.isCorrect ? (
                  <>
                    <CheckCircle2 size={20} />
                    <span>{feedback.overridden ? 'Засчитано!' : 'Верно!'}</span>
                  </>
                ) : (
                  <>
                    <XCircle size={20} />
                    <span>Есть ошибка — разберём</span>
                  </>
                )}
              </div>
              <AudioButtons text={current.en} settings={settings} />
            </div>

            <div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 2 }}>
                Правильный вариант:
              </div>
              <div className="feedback-answer">{current.en}</div>
            </div>

            {!feedback.isCorrect && feedback.diff.length > 0 && feedback.userAnswer !== '(пропущено)' && (
              <div className="stack-sm" style={{ gap: 4 }}>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                  Сравнение слов (зачёркнуто — лишнее/ошибка, жёлтым — пропущено):
                </div>
                <div className="diff-tokens">
                  {feedback.diff.map((tok, i) => (
                    <span key={`${tok.word}-${i}`} className={`diff-tok ${tok.type}`}>
                      {tok.word}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {current.tip && <div className="feedback-tip">💡 {current.tip}</div>}

            {!feedback.isCorrect && mode === 'typing' && feedback.userAnswer !== '(пропущено)' && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ alignSelf: 'flex-start' }}
                onClick={handleOverride}
              >
                Засчитать мой вариант (опечатка / синоним)
              </button>
            )}

            {allowSrsRating ? (
              <div className="stack-sm" style={{ marginTop: 4 }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Когда повторить эту фразу?
                </span>
                <div className="srs-rating-grid">
                  <button type="button" className="srs-btn again" onClick={() => handlePostFeedbackSrs('again')}>
                    Снова
                    <small>{formatNextInterval(currentSrs, 'again')}</small>
                  </button>
                  <button type="button" className="srs-btn hard" onClick={() => handlePostFeedbackSrs('hard')}>
                    Трудно
                    <small>{formatNextInterval(currentSrs, 'hard')}</small>
                  </button>
                  <button type="button" className="srs-btn good" onClick={() => handlePostFeedbackSrs('good')}>
                    Хорошо
                    <small>{formatNextInterval(currentSrs, 'good')}</small>
                  </button>
                  <button type="button" className="srs-btn easy" onClick={() => handlePostFeedbackSrs('easy')}>
                    Легко
                    <small>{formatNextInterval(currentSrs, 'easy')}</small>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                id="next-question-btn"
                className={`btn ${feedback.isCorrect ? 'btn-success' : 'btn-primary'} btn-lg btn-full`}
                onClick={() => advance(false)}
              >
                {index + 1 >= queue.length ? 'Завершить тренировку' : 'Далее'}
                <ArrowRight size={18} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

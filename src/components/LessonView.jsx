import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Plus, Save, Trash2 } from 'lucide-react';
import AudioButtons from './AudioButtons.jsx';
import DrillSession from './DrillSession.jsx';

export default function LessonView({
  module,
  nextModule,
  initialSection = 'theory',
  state,
  onBack,
  onOpenNextModule,
  onChangeDrillMode,
  onAnswer,
  onOverrideCorrect,
  onCompleteModule,
  onSaveModuleNotes,
  onAddExtraExercise,
  onDeleteExtraExercise,
  onNotify,
}) {
  const [section, setSection] = useState(initialSection);
  const [notesDraft, setNotesDraft] = useState(module.userNotes || '');
  const [newRu, setNewRu] = useState('');
  const [newEn, setNewEn] = useState('');
  const [newTip, setNewTip] = useState('');

  const handleSaveNotes = () => {
    onSaveModuleNotes(module.id, notesDraft);
    onNotify('Заметки сохранены');
  };

  const handleAddPhrase = (e) => {
    e.preventDefault();
    if (!newRu.trim() || !newEn.trim()) return;
    onAddExtraExercise(module.id, {
      id: `extra-${module.id}-${Date.now()}`,
      ru: newRu.trim(),
      en: newEn.trim(),
      accept: [],
      context: 'Моя фраза',
      tip: newTip.trim(),
      grammarTag: module.grammarTag || 'Свои фразы',
      isCustom: true,
    });
    setNewRu('');
    setNewEn('');
    setNewTip('');
    onNotify('Фраза добавлена в тренировку');
  };

  const extraExercises = module.exercises.filter((ex) => ex.isCustom);

  return (
    <div className="stack-md">
      <div className="lesson-topbar">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onBack} style={{ paddingLeft: 4 }}>
          <ArrowLeft size={18} />
          К карте
        </button>
        <div className="row" style={{ gap: 6 }}>
          <span className={`level-pill level-${module.level}`}>{module.level}</span>
          {module.isCustom && <span className="tag-pill accent">Свой урок</span>}
        </div>
      </div>

      <div className="stack-sm">
        <h1 style={{ fontSize: 'clamp(1.32rem, 3.8vw, 1.7rem)' }}>{module.title}</h1>
        {module.subtitle && <p className="page-lead">{module.subtitle}</p>}
      </div>

      <div className="segmented" role="tablist" aria-label="Разделы урока">
        <button
          type="button"
          className={`seg-btn ${section === 'theory' ? 'active' : ''}`}
          onClick={() => setSection('theory')}
        >
          Теория
        </button>
        <button
          type="button"
          className={`seg-btn ${section === 'drill' ? 'active' : ''}`}
          onClick={() => setSection('drill')}
          id="lesson-tab-drill"
        >
          Тренировка ({module.exercises.length})
        </button>
        <button
          type="button"
          className={`seg-btn ${section === 'notes' ? 'active' : ''}`}
          onClick={() => setSection('notes')}
        >
          Заметки
        </button>
      </div>

      {section === 'theory' && (
        <div className="stack-lg">
          <div className="card card-pad theory-block">
            <h3>Главная идея</h3>
            <p className="theory-text">{module.theory?.summary}</p>
          </div>

          {module.theory?.formulas?.length > 0 && (
            <div className="theory-block">
              <h3>Формулы</h3>
              <div className="formula-grid">
                {module.theory.formulas.map((f, i) => (
                  <div key={i} className="formula-box">
                    <div className={`formula-kind ${f.kind || ''}`}>{f.label}</div>
                    <div className="formula-code">{f.code}</div>
                    {f.note && <div className="formula-note">{f.note}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {module.theory?.russianComparison && (
            <div className="callout">
              <strong style={{ display: 'block', marginBottom: 4 }}>Сравнение с русским языком</strong>
              {module.theory.russianComparison}
            </div>
          )}

          {module.userNotes && (
            <div className="callout warn">
              <strong style={{ display: 'block', marginBottom: 4 }}>Мои заметки к уроку</strong>
              <span style={{ whiteSpace: 'pre-wrap' }}>{module.userNotes}</span>
            </div>
          )}

          {module.theory?.commonMistakes?.length > 0 && (
            <div className="card card-pad theory-block">
              <h3>Частые ошибки RU → EN</h3>
              <div className="mistake-pair-list">
                {module.theory.commonMistakes.map((m, i) => (
                  <div key={i} className="mistake-pair">
                    <span className="mistake-bad">❌ {m.bad}</span>
                    <span className="mistake-good">✅ {m.good}</span>
                    {m.why && <span className="mistake-why">{m.why}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {module.theory?.examples?.length > 0 && (
            <div className="card card-pad theory-block">
              <h3>Примеры с озвучкой</h3>
              <div className="stack-sm">
                {module.theory.examples.map((ex, i) => (
                  <div key={i} className="example-row">
                    <div style={{ minWidth: 0 }}>
                      <div className="example-en">{ex.en}</div>
                      <div className="example-ru">{ex.ru}</div>
                    </div>
                    <AudioButtons text={ex.en} settings={state.settings} compact />
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary btn-lg btn-full"
            onClick={() => {
              setSection('drill');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            id="start-drill-btn"
          >
            Перейти к тренировке ({module.exercises.length} фраз)
            <ArrowRight size={18} />
          </button>
        </div>
      )}

      {section === 'drill' && (
        <DrillSession
          key={`${module.id}-${module.exercises.length}`}
          exercises={module.exercises}
          moduleId={module.id}
          modeLabel={module.title}
          settings={state.settings}
          onChangeMode={onChangeDrillMode}
          onAnswer={(card, isCorrect, userAttempt) =>
            onAnswer(module.id, card, isCorrect, userAttempt)
          }
          onOverrideCorrect={(card) => onOverrideCorrect(module.id, card)}
          onComplete={({ accuracy }) => onCompleteModule(module.id, accuracy)}
          onExit={onBack}
          nextModule={nextModule}
          onOpenNextModule={(id) => onOpenNextModule(id, 'theory')}
        />
      )}

      {section === 'notes' && (
        <div className="stack-lg">
          <div className="card card-pad stack-md">
            <div>
              <h3>Свои заметки и выводы к уроку</h3>
              <p className="page-lead" style={{ fontSize: '0.86rem', marginTop: 3 }}>
                Сюда можно вставить свои тезисы из видеоурока, конспекта или книги — они появятся прямо в теории этого урока.
              </p>
            </div>
            <textarea
              className="textarea"
              placeholder="Например: запомнить, что после doesn't глагол всегда без -s..."
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              rows={5}
            />
            <button type="button" className="btn btn-primary" onClick={handleSaveNotes} style={{ alignSelf: 'flex-start' }}>
              <Save size={16} />
              Сохранить заметки
            </button>
          </div>

          <div className="card card-pad stack-md">
            <div>
              <h3>Добавить свою фразу RU → EN</h3>
              <p className="page-lead" style={{ fontSize: '0.86rem', marginTop: 3 }}>
                Карточка сразу попадёт в тренировку этого урока.
              </p>
            </div>
            <form className="stack-sm" onSubmit={handleAddPhrase}>
              <div className="field">
                <label className="field-label">По-русски (задание)</label>
                <input
                  className="input"
                  placeholder="Например: Я обычно просыпаюсь в 7."
                  value={newRu}
                  onChange={(e) => setNewRu(e.target.value)}
                />
              </div>
              <div className="field">
                <label className="field-label">По-английски (эталонный ответ)</label>
                <input
                  className="input"
                  placeholder="Например: I usually wake up at 7."
                  value={newEn}
                  onChange={(e) => setNewEn(e.target.value)}
                />
              </div>
              <div className="field">
                <label className="field-label">Короткий комментарий (необязательно)</label>
                <input
                  className="input"
                  placeholder="Например: предлог at для точного времени"
                  value={newTip}
                  onChange={(e) => setNewTip(e.target.value)}
                />
              </div>
              <button
                type="submit"
                className="btn btn-soft"
                style={{ alignSelf: 'flex-start', marginTop: 4 }}
                disabled={!newRu.trim() || !newEn.trim()}
              >
                <Plus size={16} />
                Добавить фразу
              </button>
            </form>

            {extraExercises.length > 0 && (
              <div className="stack-sm" style={{ marginTop: 8 }}>
                <div className="divider" />
                <span className="field-label">Добавленные вами фразы ({extraExercises.length})</span>
                {extraExercises.map((ex) => (
                  <div key={ex.id} className="example-row">
                    <div style={{ minWidth: 0 }}>
                      <div className="example-en">{ex.en}</div>
                      <div className="example-ru">{ex.ru}</div>
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onDeleteExtraExercise(module.id, ex.id)}
                      title="Удалить фразу"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

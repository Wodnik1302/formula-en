import React, { useEffect, useState } from 'react';
import {
  Download,
  ExternalLink,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { LEVELS } from '../data/curriculum.js';
import { getEnglishVoices, isSpeechSupported, speakEnglish } from '../lib/audio.js';
import { exportBackupJson, parseBackupJson } from '../lib/storage.js';

export default function CustomCurriculumView({
  state,
  onCreateCustomModule,
  onDeleteCustomModule,
  onOpenModule,
  onUpdateSettings,
  onUpdateDailyGoal,
  onImportState,
  onResetProgress,
  onNotify,
}) {
  const [subTab, setSubTab] = useState('editor'); // 'editor' | 'settings'
  const [title, setTitle] = useState('');
  const [level, setLevel] = useState('A1');
  const [subtitle, setSubtitle] = useState('');
  const [notes, setNotes] = useState('');
  const [formulaText, setFormulaText] = useState('');
  const [bulkPairs, setBulkPairs] = useState(
    'Я учусь говорить свободно | I am learning to speak fluently.\nЭта привычка действительно работает | This habit really works.'
  );
  const [voices, setVoices] = useState([]);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!isSpeechSupported()) return;
    const loadVoices = () => setVoices(getEnglishVoices());
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const handleCreate = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    const parsedExercises = bulkPairs
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, i) => {
        const sep = line.includes('|') ? '|' : line.includes('—') ? '—' : line.includes(' - ') ? ' - ' : null;
        if (!sep) return null;
        const parts = line.split(sep).map((p) => p.trim());
        if (parts.length < 2 || !parts[0] || !parts[1]) return null;
        return {
          id: `custom-ex-${Date.now()}-${i}`,
          ru: parts[0],
          en: parts[1],
          accept: [],
          context: 'Свой урок',
          tip: '',
          grammarTag: title.trim(),
          isCustom: true,
        };
      })
      .filter(Boolean);

    if (parsedExercises.length === 0) {
      onNotify('Добавьте хотя бы одну пару формата: Русский | English');
      return;
    }

    const newMod = {
      id: `custom-${Date.now()}`,
      level,
      order: 100 + (state.customModules?.length || 0),
      title: title.trim(),
      subtitle: subtitle.trim() || 'Пользовательский урок из ваших заметок',
      estMinutes: Math.max(3, Math.ceil(parsedExercises.length * 0.8)),
      grammarTag: title.trim(),
      isCustom: true,
      theory: {
        summary:
          notes.trim() ||
          'Этот урок создан вами. Отредактируйте или дополните заметки внутри самого урока во вкладке «Заметки».',
        formulas: formulaText.trim()
          ? [{ kind: 'pos', label: 'Ключевая формула', code: formulaText.trim(), note: '' }]
          : [],
        russianComparison: '',
        commonMistakes: [],
        examples: parsedExercises.slice(0, 3).map((ex) => ({ en: ex.en, ru: ex.ru })),
      },
      exercises: parsedExercises,
    };

    onCreateCustomModule(newMod);
    setTitle('');
    setSubtitle('');
    setNotes('');
    setFormulaText('');
    setBulkPairs('');
    onNotify(`Урок создан (${parsedExercises.length} фраз)`);
  };

  const handleExport = () => {
    const json = exportBackupJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `formula-en-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Резервная копия скачана');
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const nextState = parseBackupJson(String(reader.result || ''));
        onImportState(nextState);
        onNotify('Резервная копия восстановлена');
      } catch {
        onNotify('Не удалось прочитать JSON файл');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="stack-lg">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <h1>Свой план и настройки</h1>
        <p className="page-lead">
          Вставляйте конспекты из YouTube-уроков, книг или собственных заметок и превращайте их в интерактивные RU → EN тренажёры.
        </p>
      </div>

      <div className="segmented auto" role="tablist">
        <button
          type="button"
          className={`seg-btn ${subTab === 'editor' ? 'active' : ''}`}
          onClick={() => setSubTab('editor')}
        >
          Редактор уроков
        </button>
        <button
          type="button"
          className={`seg-btn ${subTab === 'settings' ? 'active' : ''}`}
          onClick={() => setSubTab('settings')}
        >
          Озвучка и данные
        </button>
      </div>

      {subTab === 'editor' && (
        <div className="stack-lg">
          <div className="note-box">
            <strong>Важно об источниках:</strong> «Формула EN» — независимый тренажёр для самостоятельной практики. Здесь нет официального сотрудничества, одобрения или копий защищённых авторским правом транскриптов Bebris / YouTube. Эта вкладка позволяет удобно вносить <em>собственные</em> выводы и списки фраз из любых видеоуроков, которые вы смотрите.
          </div>

          <form className="card card-pad stack-md" onSubmit={handleCreate}>
            <h3>Создать свой урок</h3>
            <div className="grid-2">
              <div className="field">
                <label className="field-label">Название урока</label>
                <input
                  className="input"
                  placeholder="Например: Фразовые глаголы с get"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label">Уровень</label>
                <select className="select" value={level} onChange={(e) => setLevel(e.target.value)}>
                  {LEVELS.map((l) => (
                    <option key={l.id} value={l.id}>{l.title}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid-2">
              <div className="field">
                <label className="field-label">Короткое описание</label>
                <input
                  className="input"
                  placeholder="Например: Конспект урока №12"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                />
              </div>
              <div className="field">
                <label className="field-label">Ключевая формула (необязательно)</label>
                <input
                  className="input"
                  placeholder="Например: S + used to + V"
                  value={formulaText}
                  onChange={(e) => setFormulaText(e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label">Ваши заметки / теория из видеоурока</label>
              <textarea
                className="textarea"
                placeholder="Вставьте сюда правила, сравнения с русским, ловушки или ссылки для себя..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
              />
            </div>

            <div className="field">
              <label className="field-label">
                Фразы для перевода RU → EN (по одной строке: <code>Русский | English</code>)
              </label>
              <textarea
                className="textarea"
                style={{ fontFamily: 'var(--font-mono)', fontSize: '0.84rem' }}
                value={bulkPairs}
                onChange={(e) => setBulkPairs(e.target.value)}
                rows={5}
                placeholder="Я согласен с тобой | I agree with you."
              />
            </div>

            <button type="submit" className="btn btn-primary btn-lg" style={{ alignSelf: 'flex-start' }}>
              <Plus size={18} />
              Добавить урок в карту
            </button>
          </form>

          <div className="stack-sm">
            <h3>Мои созданные уроки ({state.customModules?.length || 0})</h3>
            {!state.customModules?.length ? (
              <div className="note-box">
                Пока нет собственных уроков. Заполните форму выше — урок сразу появится и здесь, и в соответствующем уровне на «Карте».
              </div>
            ) : (
              <div className="stack-sm">
                {state.customModules.map((mod) => (
                  <div key={mod.id} className="example-row">
                    <div style={{ minWidth: 0 }}>
                      <div className="row-wrap" style={{ gap: 6, marginBottom: 3 }}>
                        <span className={`level-pill level-${mod.level}`}>{mod.level}</span>
                        <span className="tag-pill">{mod.exercises.length} фраз</span>
                      </div>
                      <div className="example-en">{mod.title}</div>
                      <div className="example-ru">{mod.subtitle}</div>
                    </div>
                    <div className="row" style={{ gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        onClick={() => onOpenModule(mod.id, 'theory')}
                      >
                        <ExternalLink size={14} />
                        Открыть
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        title="Удалить урок"
                        onClick={() => {
                          onDeleteCustomModule(mod.id);
                          onNotify('Урок удалён');
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'settings' && (
        <div className="stack-lg">
          <div className="card card-pad stack-md">
            <h3>Озвучка (Web Speech API)</h3>
            {!isSpeechSupported() ? (
              <div className="note-box">
                Ваш браузер не поддерживает синтез речи (TTS). На Android рекомендуем открыть приложение в Chrome или обновить «Синтез речи Google».
              </div>
            ) : (
              <>
                <div className="field">
                  <label className="field-label">Английский голос</label>
                  <select
                    className="select"
                    value={state.settings?.voiceURI || ''}
                    onChange={(e) => onUpdateSettings({ voiceURI: e.target.value })}
                  >
                    <option value="">Автоматически (лучший en-US / en-GB)</option>
                    {voices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid-2">
                  <div className="field">
                    <label className="field-label">
                      Обычная скорость: <strong>{Number(state.settings?.normalRate || 0.96).toFixed(2)}×</strong>
                    </label>
                    <input
                      type="range"
                      min="0.75"
                      max="1.2"
                      step="0.05"
                      value={state.settings?.normalRate || 0.96}
                      onChange={(e) => onUpdateSettings({ normalRate: Number(e.target.value) })}
                    />
                  </div>
                  <div className="field">
                    <label className="field-label">
                      Медленная скорость: <strong>{Number(state.settings?.slowRate || 0.7).toFixed(2)}×</strong>
                    </label>
                    <input
                      type="range"
                      min="0.5"
                      max="0.9"
                      step="0.05"
                      value={state.settings?.slowRate || 0.7}
                      onChange={(e) => onUpdateSettings({ slowRate: Number(e.target.value) })}
                    />
                  </div>
                </div>

                <div className="toggle-row">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>Автоозвучка после ответа</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      Произносить правильную английскую фразу после проверки
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(state.settings?.autoPlayAudio)}
                    className={`toggle-switch ${state.settings?.autoPlayAudio ? 'on' : ''}`}
                    onClick={() => onUpdateSettings({ autoPlayAudio: !state.settings?.autoPlayAudio })}
                  />
                </div>

                <button
                  type="button"
                  className="btn btn-soft"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() =>
                    speakEnglish('Practice makes progress. Keep going!', {
                      rate: state.settings?.normalRate || 0.96,
                      voiceURI: state.settings?.voiceURI || '',
                    })
                  }
                >
                  <Volume2 size={17} />
                  Проверить голос
                </button>
              </>
            )}
          </div>

          <div className="card card-pad stack-md">
            <h3>Цель на день</h3>
            <div className="row-wrap" style={{ gap: 8 }}>
              {[8, 12, 20, 30].map((goal) => (
                <button
                  key={goal}
                  type="button"
                  className={`filter-chip ${state.dailyGoal === goal ? 'active' : ''}`}
                  onClick={() => onUpdateDailyGoal(goal)}
                >
                  {goal} фраз / день
                </button>
              ))}
            </div>
          </div>

          <div className="card card-pad stack-md">
            <h3>Резервная копия (LocalStorage)</h3>
            <p className="page-lead" style={{ fontSize: '0.86rem' }}>
              Прогресс, серия дней, ошибки и ваши уроки хранятся прямо в браузере без регистрации. Сохраните JSON-файл, чтобы перенести данные на другой телефон.
            </p>
            <div className="row-wrap" style={{ gap: 10 }}>
              <button type="button" className="btn btn-secondary" onClick={handleExport}>
                <Download size={16} />
                Скачать копию (JSON)
              </button>
              <label className="btn btn-soft" style={{ cursor: 'pointer' }}>
                <Upload size={16} />
                Загрузить копию
                <input type="file" accept="application/json" className="sr-only" onChange={handleImportFile} />
              </label>
            </div>

            <div className="divider" style={{ margin: '4px 0' }} />

            {!confirmReset ? (
              <button
                type="button"
                className="btn btn-danger-soft btn-sm"
                style={{ alignSelf: 'flex-start' }}
                onClick={() => setConfirmReset(true)}
              >
                <RotateCcw size={15} />
                Сбросить весь прогресс
              </button>
            ) : (
              <div className="row-wrap" style={{ gap: 8 }}>
                <span style={{ fontSize: '0.86rem', color: 'var(--danger)', fontWeight: 600 }}>
                  Точно удалить прогресс и свои уроки?
                </span>
                <button
                  type="button"
                  className="btn btn-danger-soft btn-sm"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                >
                  Да, сбросить
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmReset(false)}>
                  Отмена
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

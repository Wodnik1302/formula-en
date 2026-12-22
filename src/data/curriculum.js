import { BEGINNER_MODULES } from './curriculumBeginner.js';
import { ADVANCED_MODULES } from './curriculumAdvanced.js';

export const LEVELS = [
  {
    id: 'A0',
    title: 'A0 • Старт',
    description: 'Первые фразы с нуля, глагол to be и основа Present Simple',
  },
  {
    id: 'A1',
    title: 'A1 • Базовый',
    description: 'Артикли, прошедшее и будущее время в живой речи',
  },
  {
    id: 'A2',
    title: 'A2 • Элементарный+',
    description: 'Continuous vs Simple, модальные глаголы и предлоги',
  },
  {
    id: 'B1',
    title: 'B1 • Средний',
    description: 'Present Perfect и реальные условные предложения',
  },
  {
    id: 'B2',
    title: 'B2 • Выше среднего',
    description: 'Пассивный залог и нереальные условия 2 и 3 типа',
  },
  {
    id: 'C1',
    title: 'C1 • Продвинутый',
    description: 'Инверсия, акценты и смешанные условия',
  },
];

export const BUILT_IN_MODULES = [...BEGINNER_MODULES, ...ADVANCED_MODULES];

export function mergeModules(builtIn, customModules, moduleOverrides = {}) {
  const enhancedBuiltIn = builtIn.map((mod) => {
    const ov = moduleOverrides[mod.id];
    if (!ov) return mod;
    return {
      ...mod,
      userNotes: ov.userNotes || '',
      exercises: [...mod.exercises, ...(ov.extraExercises || [])],
      hasOverride: true,
    };
  });
  return [...enhancedBuiltIn, ...(customModules || [])];
}

export type Capability = 'typing' | 'vim' | 'steno' | 'dictation';

export type Exercise = {
  id: string;
  capability: Capability;
  title: string;
  lessonId: string;
  type: string;
  focus: 'accuracy' | 'tempo' | 'endurance' | 'navigation' | 'listening';
  targetWpm?: number;
  targetAcc?: number;
  description: string;
  settings?: {
    allowBackspace?: boolean;
    advanceOnWrong?: boolean; // if false, cursor bleibt bis richtige Taste kommt
  };
};

export type Lesson = {
  id: string;
  capability: Capability;
  title: string;
  order: number;
  intro: string;
  exercises: Exercise[];
  explanationId?: string;
};

export const LESSONS: Lesson[] = [
  {
    id: 'typing-lesson-1',
    capability: 'typing',
    title: 'Flow Foundations',
    order: 1,
    intro: 'Lock in posture and accuracy before we add speed.',
    explanationId: 'TypingBasics',
    exercises: [
      {
        id: 'typing-basics-1',
        capability: 'typing',
        lessonId: 'typing-lesson-1',
        title: 'Home Row Calm',
        type: 'prompt_copy',
        focus: 'accuracy',
        targetWpm: 28,
        targetAcc: 90,
        description: 'Kurzer Text, Fokus auf ruhige Anschläge und konstante Haltung.'
      },
      {
        id: 'typing-accuracy-1',
        capability: 'typing',
        lessonId: 'typing-lesson-1',
        title: 'Accuracy First',
        type: 'error_focus',
        focus: 'accuracy',
        targetWpm: 32,
        targetAcc: 92,
        description: 'Fehlerarme Wiederholung, Ziel: stabile 92% ACC.'
      },
      {
        id: 'typing-tempo-1',
        capability: 'typing',
        lessonId: 'typing-lesson-1',
        title: 'Tempo Push',
        type: 'tempo_push',
        focus: 'tempo',
        targetWpm: 40,
        targetAcc: 92,
        description: 'Kurze Sprints, leicht schnelleres Tempo, aber sauber.'
      }
    ]
  },
  {
    id: 'typing-lesson-2',
    capability: 'typing',
    title: 'Endurance Groove',
    order: 2,
    intro: 'Serien tippen, Spannung rausnehmen, Rhythmus halten.',
    exercises: [
      {
        id: 'typing-endurance-1',
        capability: 'typing',
        lessonId: 'typing-lesson-2',
        title: 'Endurance Block',
        type: 'endurance_block',
        focus: 'endurance',
        targetWpm: 42,
        targetAcc: 93,
        description: 'Längere Abschnitte mit Fokus auf gleichmäßigen Rhythmus.'
      },
      {
        id: 'typing-mix-1',
        capability: 'typing',
        lessonId: 'typing-lesson-2',
        title: 'Mix & Match',
        type: 'prompt_copy',
        focus: 'accuracy',
        targetWpm: 45,
        targetAcc: 93,
        description: 'Gemischte Sätze, Tempo halten, Fehler minimieren.'
      }
    ]
  },
  {
    id: 'vim-lesson-1',
    capability: 'vim',
    title: 'Motion Basics',
    order: 1,
    intro: 'Erste Navigation-Patterns mit h/j/k/l und Wort-Sprüngen.',
    exercises: [
      {
        id: 'vim-nav-1',
        capability: 'vim',
        lessonId: 'vim-lesson-1',
        title: 'Home Row Moves',
        type: 'vim_drill',
        focus: 'navigation',
        description: 'Starte im Normal Mode, bewege dich zu markierten Wörtern.'
      },
      {
        id: 'vim-delete-1',
        capability: 'vim',
        lessonId: 'vim-lesson-1',
        title: 'Delete & Insert',
        type: 'vim_drill',
        focus: 'navigation',
        description: 'Ziellos löschen/insert wechseln, sauber zurück in Normal Mode.'
      }
    ]
  },
  {
    id: 'dictation-lesson-1',
    capability: 'dictation',
    title: 'Listening Control',
    order: 1,
    intro: 'Kurze Sätze hören, Atmung setzen, sauber tippen.',
    exercises: [
      {
        id: 'dictation-calm-1',
        capability: 'dictation',
        lessonId: 'dictation-lesson-1',
        title: 'Calm Copy',
        type: 'dictation_sentence',
        focus: 'accuracy',
        targetWpm: 34,
        targetAcc: 90,
        description: 'Vier Sätze, manuelles Tempo möglich, Fokus Ruhe.'
      },
      {
        id: 'dictation-pace-1',
        capability: 'dictation',
        lessonId: 'dictation-lesson-1',
        title: 'Pace Control',
        type: 'dictation_sentence',
        focus: 'tempo',
        targetWpm: 38,
        targetAcc: 92,
        description: 'Rate leicht erhöhen, trotzdem präzise bleiben.'
      }
    ]
  },
  {
    id: 'steno-lesson-1',
    capability: 'steno',
    title: 'Chord Warmup',
    order: 1,
    intro: 'Basis-Chords, saubere Reihenfolge, Tape lesen.',
    exercises: [
      {
        id: 'steno-chords-1',
        capability: 'steno',
        lessonId: 'steno-lesson-1',
        title: 'Chord Echo',
        type: 'steno_chords',
        focus: 'accuracy',
        description: 'Drücke angezeigte Chords und halte Reihenfolge.'
      }
    ]
  }
];

export const getLessonsByCapability = (capability: Capability) =>
  LESSONS.filter((l) => l.capability === capability).sort((a, b) => a.order - b.order);

export const findExercise = (id: string | undefined) => LESSONS.flatMap((l) => l.exercises).find((e) => e.id === id);

const lessonUnlocked = (lesson: Lesson, hasStar: (exerciseId: string) => boolean) => {
  if (lesson.order === 1) return true;
  const previousLessons = LESSONS.filter(
    (l) => l.capability === lesson.capability && l.order < lesson.order
  );
  return previousLessons.every((pl) => pl.exercises.every((ex) => hasStar(ex.id)));
};

export const nextUnlockedExercise = (
  capability: Capability,
  hasStar: (exerciseId: string) => boolean
): Exercise | undefined => {
  const lessons = getLessonsByCapability(capability);
  for (const lesson of lessons) {
    const unlocked = lessonUnlocked(lesson, hasStar);
    if (!unlocked) continue;
    const firstUnstarred = lesson.exercises.find((ex) => !hasStar(ex.id));
    if (firstUnstarred) return firstUnstarred;
  }
  return undefined;
};

export const nextGlobalExercise = (hasStar: (exerciseId: string) => boolean): Exercise | undefined => {
  const sortedLessons = [...LESSONS].sort((a, b) => a.order - b.order || a.capability.localeCompare(b.capability));
  for (const lesson of sortedLessons) {
    if (!lessonUnlocked(lesson, hasStar)) continue;
    const firstUnstarred = lesson.exercises.find((ex) => !hasStar(ex.id));
    if (firstUnstarred) return firstUnstarred;
  }
  return undefined;
};

// Global Pfad (fixe Reihenfolge, gemischt)
export const ROADMAP_ORDER = [
  'typing-lesson-1',
  'vim-lesson-1',
  'dictation-lesson-1',
  'steno-lesson-1',
  'typing-lesson-2',
];

import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { useProgressStore } from '../store/useProgressStore';
import { useUserStore } from '../store/useUserStore';
import { LESSONS, nextGlobalExercise, findExercise, getLessonsByCapability, ROADMAP_ORDER } from '../content/lessons';
import { Star, Lock, Play } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const getStars = useProgressStore((s) => s.getStars);
  const hasAtLeastOneStar = useProgressStore((s) => s.hasAtLeastOneStar);
  const state = useProgressStore((s) => s.state);
  const profile = useUserStore((s) => s.profile);
  const totalExercises = LESSONS.flatMap((l) => l.exercises).length;
  const earnedStars = useMemo(
    () => LESSONS.flatMap((l) => l.exercises).reduce((sum, ex) => sum + getStars(ex.id), 0),
    [state, getStars]
  );
  const nextExercise = useMemo(() => nextGlobalExercise(hasAtLeastOneStar), [state, hasAtLeastOneStar]);
  const currentCapability = nextExercise?.capability ?? 'typing';
  const lessonsForTrack = useMemo(() => getLessonsByCapability(currentCapability), [currentCapability]);
  const completedLessons = lessonsForTrack.filter((lesson) =>
    lesson.exercises.every((ex) => getStars(ex.id) >= 1)
  ).length;
  const streakDays = Object.values(profile.streaks).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold font-mono text-primary">Trainer-Pfad</h1>

      {/* Motivations-Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Stat title="Run Streak" value={`${streakDays} Tage`} subtitle="Alle Capabilities summiert" />
        <Stat title="Gesammelte Sterne" value={`${earnedStars}/${totalExercises * 3}`} subtitle="Fortschritt gesamt" />
        <Stat title="Lektionen fertig" value={`${completedLessons}/${lessonsForTrack.length}`} subtitle={`Aktueller Track: ${currentCapability}`} />
      </div>

      {/* Nächster Schritt */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-primary/15 via-accent/10 to-secondary/10 border border-white/10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-gray-300">Nächster Schritt</p>
          {nextExercise ? (
            <>
              <h2 className="text-xl font-bold">{nextExercise.title}</h2>
              <p className="text-sm text-gray-300 capitalize">Track: {nextExercise.capability} · Ziel {nextExercise.targetWpm ?? 0} WPM / {nextExercise.targetAcc ?? 90}%</p>
            </>
          ) : (
            <h2 className="text-xl font-bold">Alle Übungen erledigt – grinde 3 Sterne!</h2>
          )}
        </div>
        {nextExercise && (
          <button
            onClick={() => navigate(`/${nextExercise.capability}?exercise=${nextExercise.id}`)}
            className="px-4 py-2 bg-primary text-background rounded-lg font-bold hover:bg-primary/90 transition-colors"
          >
            Starten
          </button>
        )}
      </div>

      {/* Linear Roadmap über alle Tracks */}
      <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Roadmap · Alle Tracks</h2>
          <p className="text-sm text-gray-400">Linksbeginn, Rechts gesperrt bis der Weg frei ist. Linien zeigen den Fortschritt.</p>
        </div>
        <div className="flex items-stretch gap-0 overflow-x-auto pb-2 hide-scrollbar">
          {ROADMAP_ORDER.map((lessonId, idx) => {
            const lesson = LESSONS.find((l) => l.id === lessonId);
            if (!lesson) return null;
            const prevUnlocked = idx === 0 || ROADMAP_ORDER
              .slice(0, idx)
              .every((id) => {
                const l = LESSONS.find((x) => x.id === id);
                return l ? l.exercises.every((ex) => hasAtLeastOneStar(ex.id)) : false;
              });
            const unlocked = prevUnlocked;
            const stars = lesson.exercises.reduce((sum, ex) => sum + getStars(ex.id), 0);
            const fullStars = lesson.exercises.length * 3;
            const active = unlocked && (!nextExercise || lesson.id === nextExercise.lessonId);
            const connectorLocked = idx < ROADMAP_ORDER.length - 1 && !lesson.exercises.every((ex) => getStars(ex.id) >= 1);

            return (
              <React.Fragment key={lesson.id}>
                <div
                  className={clsx(
                    'w-[230px] min-h-[320px] p-4 rounded-xl border relative flex-shrink-0 transition-all flex flex-col',
                    active ? 'border-accent/70 bg-accent/10 ring-2 ring-accent/30' :
                    unlocked ? 'border-white/10 bg-black/20' :
                    'border-white/5 bg-black/10'
                  )}
                  style={{ filter: unlocked ? 'none' : 'blur(2px)', opacity: unlocked ? 1 : 0.6 }}
                >
                  {!unlocked && (
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center text-gray-400 gap-2 rounded-xl">
                      <Lock size={18} /> Gesperrt
                    </div>
                  )}
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-xs uppercase text-gray-500">{lesson.capability}</div>
                    <div className="text-sm text-gray-300">{stars}/{fullStars}★</div>
                  </div>
                  <h3 className="text-lg font-semibold">{lesson.title}</h3>
                  <p className="text-sm text-gray-400 mb-3 line-clamp-2">{lesson.intro}</p>
                  <div className="space-y-2 flex-1">
                    {lesson.exercises.map((ex) => {
                      const exStars = getStars(ex.id);
                      return (
                        <button
                          key={ex.id}
                          disabled={!unlocked}
                          onClick={() => navigate(`/${ex.capability}?exercise=${ex.id}`)}
                          className={clsx(
                            'w-full px-3 py-2 rounded-lg border flex items-center justify-between text-left',
                            unlocked ? 'border-white/10 hover:border-accent/60' : 'border-white/5 cursor-not-allowed text-gray-500'
                          )}
                        >
                          <div>
                            <div className="font-medium">{ex.title}</div>
                            <div className="text-xs text-gray-500">
                              Ziel {ex.targetWpm ?? 0} WPM · {ex.targetAcc ?? 90}% ACC · Fokus {ex.focus}
                            </div>
                          </div>
                          <span className="flex gap-0.5">
                            {[1,2,3].map((i) => (
                              <Star key={i} size={12} className={exStars >= i ? 'text-accent' : 'text-gray-700'} />
                            ))}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {idx < ROADMAP_ORDER.length - 1 && (
                  <div className="relative flex items-center justify-center w-10 mx-3 shrink-0">
                    <span
                      className={clsx(
                        'absolute left-0 right-0 h-[2px] rounded-full transition-colors',
                        connectorLocked ? 'bg-gray-700' : 'bg-accent'
                      )}
                    />
                    <span className="relative px-1 bg-[#2f3042] rounded-full border border-white/5 flex items-center justify-center">
                      {connectorLocked ? (
                        <Lock size={14} className="text-gray-500" />
                      ) : (
                        <Play size={12} className="text-accent" />
                      )}
                    </span>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const Stat: React.FC<{ title: string; value: string; subtitle?: string }> = ({ title, value, subtitle }) => (
  <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
    <p className="text-xs uppercase tracking-wide text-gray-400">{title}</p>
    <div className="text-2xl font-bold text-primary mt-1">{value}</div>
    {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
  </div>
);

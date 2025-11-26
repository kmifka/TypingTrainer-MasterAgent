import React, { useEffect, useMemo, useState } from 'react';
import { useVimEngine } from '../hooks/useVimEngine';
import clsx from 'clsx';
import { findExercise, nextGlobalExercise } from '../content/lessons';
import { useProgressStore } from '../store/useProgressStore';
import { Star, CheckCircle2 } from 'lucide-react';
import { useSearchParams, useNavigate } from 'react-router-dom';

const INITIAL_TEXT = [
  "Welcome to the Vim Dojo.",
  "Use h, j, k, l to move.",
  "Try 'w' to jump words.",
  "Press 'i' to insert, 'Esc' to normal.",
  "Press 'x' to delete a character.",
];

export const Vim: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const recordAttempt = useProgressStore((s) => s.recordAttempt);
  const getStars = useProgressStore((s) => s.getStars);
  const hasAtLeastOneStar = useProgressStore((s) => s.hasAtLeastOneStar);
  const state = useProgressStore((s) => s.state);
  const activeExercise = useMemo(() => {
    const fromParam = findExercise(searchParams.get('exercise') || '');
    if (fromParam && fromParam.capability === 'vim') return fromParam;
    return nextGlobalExercise(hasAtLeastOneStar);
  }, [searchParams, hasAtLeastOneStar, state]);
  const nextExercise = useMemo(() => nextGlobalExercise(hasAtLeastOneStar), [state, hasAtLeastOneStar]);

  const { buffer, cursor, mode, handleKey } = useVimEngine(INITIAL_TEXT);
  const objectiveMet = useMemo(
    () => !buffer.some((line) => line.includes('words')),
    [buffer]
  );
  const [flash, setFlash] = useState(false);
  const [lastStars, setLastStars] = useState(0);

  useEffect(() => {
    if (!objectiveMet) setLastStars(0);
  }, [objectiveMet]);

  const completeMission = () => {
    if (!activeExercise) return;
    const stars = objectiveMet ? 3 : 1;
    setLastStars(stars);
    recordAttempt(activeExercise, stars, { accuracy: stars === 3 ? 100 : 80 });
    setFlash(true);
    setTimeout(() => setFlash(false), 800);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // Prevent default for some keys to avoid browser scrolling
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key) && mode === 'NORMAL') {
        e.preventDefault();
      }
      // In normal mode, we capture almost everything. In insert, also everything.
      if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Escape' || e.key === 'Enter') {
        handleKey(e.key);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKey, mode]);

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto font-mono gap-4">
      <div className="flex justify-between items-center gap-4">
        <div>
          <p className="text-xs uppercase text-accent font-semibold">Vim Dojo · Übung · Sterne</p>
          <h1 className="text-3xl font-bold text-primary">Vim Motions</h1>
          {activeExercise && <p className="text-gray-400 text-sm mt-1">{activeExercise.title}</p>}
        </div>
        {activeExercise && (
          <div className="flex items-center gap-2 text-sm text-gray-300 bg-white/5 border border-white/10 px-3 py-2 rounded-xl">
            {[1,2,3].map((i) => (
              <Star key={i} size={18} className={getStars(activeExercise.id) >= i ? 'text-accent' : 'text-gray-700'} />
            ))}
            <div className="flex gap-2 ml-3">
              <button
                onClick={completeMission}
                className={clsx(
                  'px-3 py-1 rounded-md text-xs font-bold flex items-center gap-1',
                  'bg-white/10 text-white hover:bg-white/20'
                )}
              >
                <CheckCircle2 size={14} /> Check
              </button>
              <button
                disabled={lastStars < 2 || !nextExercise}
                onClick={() => nextExercise && navigate(`/${nextExercise.capability}?exercise=${nextExercise.id}`)}
                className={clsx(
                  'px-3 py-1 rounded-md text-xs font-bold flex items-center gap-1',
                  lastStars >= 2 && nextExercise
                    ? 'bg-primary text-background hover:bg-primary/90'
                    : 'bg-white/5 text-gray-500 cursor-not-allowed'
                )}
              >
                Weiter
              </button>
            </div>
          </div>
        )}
      </div>
      
      <div className={clsx("flex-1 bg-[#1e1e2e] border border-white/10 rounded-t-2xl p-6 overflow-hidden relative shadow-2xl", flash && "ring-2 ring-accent/60") }>
        {/* Line Numbers & Buffer */}
        <div className="flex">
          <div className="flex flex-col text-gray-600 select-none pr-4 text-right border-r border-white/5 mr-4">
            {buffer.map((_, i) => (
              <div key={i} className={clsx(i === cursor.row && "text-accent font-bold")}>
                {i + 1}
              </div>
            ))}
          </div>
          
          <div className="flex-1 whitespace-pre">
            {buffer.map((line, rowIdx) => (
              <div key={rowIdx} className="relative leading-relaxed h-[24px]">
                {line.length === 0 && rowIdx === cursor.row ? (
                  <span className="bg-white/50 inline-block w-[1ch] h-[1.2em] align-text-bottom">&nbsp;</span>
                ) : (
                  line.split('').map((char, colIdx) => {
                    const isCursor = rowIdx === cursor.row && colIdx === cursor.col;
                    return (
                      <span
                        key={colIdx}
                        className={clsx(
                          isCursor && mode === 'NORMAL' && 'bg-white/80 text-black',
                          isCursor && mode === 'INSERT' && 'border-b-2 border-white',
                        )}
                      >
                        {char}
                      </span>
                    );
                  })
                )}
                {/* Cursor at end of line logic for Insert mode */}
                {rowIdx === cursor.row && cursor.col === line.length && mode === 'INSERT' && (
                  <span className="border-b-2 border-white inline-block w-[1ch]">&nbsp;</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      
      {/* Status Bar */}
      <div className="bg-primary text-background p-2 rounded-b-2xl flex justify-between items-center font-bold text-sm">
        <div className="uppercase">{mode}</div>
        <div>
          {cursor.row + 1}:{cursor.col + 1}
        </div>
      </div>
      
      <div className="mt-4 text-gray-500 text-sm flex items-center justify-between">
        <p>Goal: Move to line 3, delete "words". <span className={clsx('ml-2', objectiveMet ? 'text-green-300' : 'text-gray-500')}>{objectiveMet ? 'Erledigt!' : 'Offen'}</span></p>
        {activeExercise && (
          <div className="flex items-center gap-1 text-xs text-gray-400">
            {[1,2,3].map((i) => <Star key={i} size={14} className={getStars(activeExercise.id) >= i ? 'text-accent' : 'text-gray-700'} />)}
          </div>
        )}
      </div>
    </div>
  );
};

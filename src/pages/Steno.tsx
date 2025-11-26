import React, { useEffect, useMemo, useState } from 'react';
import { useStenoEngine, STENO_ORDER } from '../hooks/useStenoEngine';
import clsx from 'clsx';
import { findExercise, nextGlobalExercise } from '../content/lessons';
import { useProgressStore } from '../store/useProgressStore';
import { Star, CheckCircle2, Sparkles } from 'lucide-react';
import { useSearchParams, useNavigate } from 'react-router-dom';

const TARGET_CHORDS = ['S-T-K-', 'H-R-', 'K-W-R-', 'T-P-H-', 'A*O', 'S-K-W-R-', 'T-P-R-'];

export const Steno: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const recordAttempt = useProgressStore((s) => s.recordAttempt);
  const getStars = useProgressStore((s) => s.getStars);
  const hasAtLeastOneStar = useProgressStore((s) => s.hasAtLeastOneStar);
  const state = useProgressStore((s) => s.state);
  const activeExercise = useMemo(() => {
    const fromParam = findExercise(searchParams.get('exercise') || '');
    if (fromParam && fromParam.capability === 'steno') return fromParam;
    return nextGlobalExercise(hasAtLeastOneStar);
  }, [searchParams, hasAtLeastOneStar, state]);
  const nextExercise = useMemo(() => nextGlobalExercise(hasAtLeastOneStar), [state, hasAtLeastOneStar]);

  const { pressedKeys, lastChord, history } = useStenoEngine();
  const [targets, setTargets] = useState<string[]>(() => TARGET_CHORDS);
  const [progress, setProgress] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [lastStars, setLastStars] = useState(0);

  useEffect(() => {
    const latest = history[history.length - 1];
    if (!latest || progress >= targets.length) return;
    const expected = targets[progress];
    if (latest === expected) {
      setProgress((p) => p + 1);
      setCorrect((c) => c + 1);
    }
  }, [history, progress, targets]);

  useEffect(() => {
    // reset sequence when exercise changes
    setTargets(TARGET_CHORDS.sort(() => 0.5 - Math.random()).slice(0, 5));
    setProgress(0);
    setCorrect(0);
    setLastStars(0);
  }, [activeExercise]);

  const stars = useMemo(() => {
    if (correct >= 5) return 3;
    if (correct >= 3) return 2;
    if (correct >= 1) return 1;
    return 0;
  }, [correct]);

  const markComplete = () => {
    if (!activeExercise) return;
    setLastStars(stars);
    recordAttempt(activeExercise, stars, { accuracy: (correct / targets.length) * 100 });
  };

  useEffect(() => {
    if (activeExercise && progress >= targets.length) {
      setLastStars(stars);
      recordAttempt(activeExercise, stars, { accuracy: (correct / targets.length) * 100 });
    }
  }, [activeExercise, progress, targets.length, recordAttempt, stars, correct]);

  // Helper to render key
  const Key = ({ val, width = 1, label }: { val: string, width?: number, label?: string }) => {
    const isActive = pressedKeys.has(val);
    return (
      <div
        className={clsx(
          'h-16 rounded-lg flex items-center justify-center font-bold transition-all duration-75 border-b-4 active:border-b-0 active:translate-y-1',
          isActive
            ? 'bg-primary text-background border-primary/50 shadow-[0_0_15px_rgba(137,180,250,0.5)]'
            : 'bg-white/10 text-gray-400 border-white/5'
        )}
        style={{ gridColumn: `span ${width}` }}
      >
        {label || val.replace('-', '')}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto gap-4">
      <div className="flex justify-between items-center gap-4">
        <div>
          <p className="text-xs uppercase text-accent font-semibold">Steno Machine · Übung · Sterne</p>
          <h1 className="text-3xl font-bold font-mono text-primary">Steno Trainer</h1>
          {activeExercise && <p className="text-gray-400 text-sm mt-1">{activeExercise.title}</p>}
          <p className="text-gray-500 text-xs mt-1">Triff die Ziel-Chords in der Reihenfolge: {targets.join(' · ')}</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-300 bg-white/5 border border-white/10 px-3 py-2 rounded-xl">
          {[1,2,3].map((i) => (
            <Star key={i} size={18} className={getStars(activeExercise?.id || '') >= i ? 'text-accent' : 'text-gray-700'} />
          ))}
          <div className="flex gap-2 ml-3">
            <button
              onClick={markComplete}
              className="px-3 py-1 rounded-md text-xs font-bold flex items-center gap-1 bg-white/10 text-white hover:bg-white/20"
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
      </div>

      <div className="flex gap-6 h-full">
        {/* Virtual Steno Machine */}
        <div className="flex-1 flex flex-col justify-center items-center bg-black/20 rounded-2xl border border-white/10 p-8">
          <div className="grid grid-cols-10 gap-2 w-full max-w-2xl">
            {/* Top Row */}
            <Key val="S-" /> <Key val="T-" /> <Key val="P-" /> <Key val="H-" /> 
            <Key val="*" width={2} label="*" />
            <Key val="-F" /> <Key val="-P" /> <Key val="-L" /> <Key val="-T" /> <Key val="-D" />
            
            {/* Bottom Row */}
            <Key val="S-" /> <Key val="K-" /> <Key val="W-" /> <Key val="R-" />
            <div className="col-span-2" /> {/* Spacer for * */}
            <Key val="-R" /> <Key val="-G" /> <Key val="-B" /> <Key val="-S" /> <Key val="-Z" />

            {/* Vowel Row */}
            <div className="col-span-3" />
            <Key val="A" width={1} /> <Key val="O" width={1} />
            <Key val="E" width={1} /> <Key val="U" width={1} />
            <div className="col-span-3" />
          </div>

          <div className="mt-12 text-center">
            <div className="text-gray-400 mb-2">Current Chord</div>
            <div className="text-4xl font-mono font-bold text-white h-12">
              {Array.from(pressedKeys)
                .sort((a, b) => STENO_ORDER.indexOf(a) - STENO_ORDER.indexOf(b))
                .join('') || '...'}
            </div>
          </div>
        </div>

        {/* Paper Tape */}
        <div className="w-64 bg-[#e6e9ef] text-black font-mono p-4 rounded-xl overflow-hidden flex flex-col border-4 border-gray-300 shadow-inner">
          <div className="text-center border-b border-gray-300 pb-2 mb-2 font-bold text-gray-500">TAPE</div>
          <div className="flex-1 overflow-y-auto flex flex-col-reverse gap-1">
            {history.slice().reverse().map((chord, i) => (
              <div key={i} className="border-b border-gray-300/50 py-1 text-center text-lg font-bold opacity-80 hover:opacity-100">
                {chord}
              </div>
            ))}
          </div>
          <div className="mt-2 text-center text-xs text-gray-600">Ziel {progress}/{targets.length} • Treffer {correct}</div>
        </div>
      </div>

      <div className="flex items-center gap-3 text-sm text-gray-300">
        <Sparkles size={16} className="text-accent" />
        {progress >= targets.length ? 'Serie geschafft – hol dir die Sterne!' : `Nächster Chord: ${targets[progress] || 'fertig'}`}
      </div>
      <div className="flex items-center gap-1 text-xs text-gray-400">
        {[1,2,3].map((i) => <Star key={i} size={14} className={stars >= i ? 'text-accent' : 'text-gray-700'} />)}
        <span className="ml-2">{stars} Sterne aktuell</span>
      </div>
    </div>
  );
};

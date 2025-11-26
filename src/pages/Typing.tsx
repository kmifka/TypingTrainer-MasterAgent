import React, { useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { RefreshCw, Star, Sparkles, Keyboard as KeyboardIcon } from 'lucide-react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { addSession } from '../utils/db';
import { findExercise, nextGlobalExercise } from '../content/lessons';
import { TYPING_PROMPTS, fallbackTyping } from '../content/prompts';
import { useProgressStore } from '../store/useProgressStore';
import { Mode, usePracticeEngine } from '../hooks/usePracticeEngine';
import PracticeShell from '../components/practice/PracticeShell';
import BlockView from '../components/practice/BlockView';
import FocusView from '../components/practice/FocusView';
import VanishingWordView from '../components/practice/VanishingWordView';
import VirtualKeyboard from '../components/VirtualKeyboard';

export const Typing: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const getStars = useProgressStore((s) => s.getStars);
  const hasAtLeastOneStar = useProgressStore((s) => s.hasAtLeastOneStar);
  const recordAttempt = useProgressStore((s) => s.recordAttempt);
  const state = useProgressStore((s) => s.state);

  const [targetText, setTargetText] = useState(fallbackTyping);
  const [mode, setMode] = useState<Mode>('block');
  const [selectedExerciseId] = useState<string | undefined>(searchParams.get('exercise') || undefined);
  const savedRef = useRef(false);
  const [lastStars, setLastStars] = useState(0);
  const [showKeyboard, setShowKeyboard] = useState(true);
  const [pressedKey, setPressedKey] = useState<string | undefined>(undefined);
  const [pressedStatus, setPressedStatus] = useState<'correct' | 'wrong' | 'neutral'>('neutral');

  const activeExercise = useMemo(() => {
    const fromParam = findExercise(selectedExerciseId || '');
    if (fromParam && fromParam.capability === 'typing') return fromParam;
    return nextGlobalExercise(hasAtLeastOneStar);
  }, [selectedExerciseId, hasAtLeastOneStar, state]);

  const nextExercise = useMemo(() => nextGlobalExercise(hasAtLeastOneStar), [state, hasAtLeastOneStar]);

  const { projection, status, stats, handleKey, reset, wrongFlash, expectedKey } = usePracticeEngine(targetText, mode, {
    allowBackspace: activeExercise?.settings?.allowBackspace ?? true,
    advanceOnWrong: activeExercise?.settings?.advanceOnWrong ?? true,
  });

  // Load text when exercise changes
  useEffect(() => {
    if (activeExercise?.title) {
      document.title = `${activeExercise.title} | Typing Trainer`;
    }
    if (activeExercise) {
      const pool = TYPING_PROMPTS[activeExercise.id];
      if (pool && pool.length > 0) {
        const pick = pool[Math.floor(Math.random() * pool.length)];
        setTargetText(pick);
      } else {
        setTargetText(fallbackTyping);
      }
    }
    reset();
  }, [activeExercise, reset]);

      // Keyboard input handler
    useEffect(() => {
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        if (e.key.length === 1 || e.key === 'Backspace') {
          e.preventDefault();
          
          // Determine status before update
          let status: 'correct' | 'wrong' | 'neutral' = 'neutral';
          if (e.key.length === 1 && expectedKey) {
               status = e.key === expectedKey ? 'correct' : 'wrong';
          }
          
          handleKey(e.key); // Process key press through the engine
          
          // Update visual feedback (will be cleared on keyup)
          setPressedKey(e.key);
          setPressedStatus(status);
        }
      };
  
      const onKeyUp = (e: KeyboardEvent) => {
        // Clear visual feedback only if the released key matches the one currently shown as pressed
        // This handles cases where multiple keys might be pressed quickly or one held down while another is tapped
        // We also handle ' ' because event.key for space is ' ' and not 'Space' sometimes
        if (pressedKey === e.key || (e.key === ' ' && pressedKey === ' ')) { 
          setPressedKey(undefined);
          setPressedStatus('neutral');
        }
      };
  
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      return () => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      };
    }, [handleKey, expectedKey, pressedKey]); // Add pressedKey to dependencies as onKeyUp references it
  // Reset projection when mode toggles
  useEffect(() => {
    reset();
  }, [mode, reset]);

  // Save session on finish
  useEffect(() => {
    if (status === 'finished' && !savedRef.current) {
      savedRef.current = true;
      addSession({
        id: crypto.randomUUID(),
        track: 'typing',
        timestamp: Date.now(),
        duration: stats.time,
        metrics: { wpm: stats.wpm, accuracy: stats.accuracy },
      });

      if (activeExercise) {
        const stars = calculateStars(activeExercise.targetWpm, activeExercise.targetAcc, stats.wpm, stats.accuracy);
        setLastStars(stars);
        recordAttempt(activeExercise, stars, { wpm: stats.wpm, accuracy: stats.accuracy });
      }
    }
    if (status === 'idle') {
      savedRef.current = false;
      setLastStars(0);
    }
  }, [status, stats, activeExercise, recordAttempt]);

  const renderModeView = () => {
    if (mode === 'focus') return <FocusView projection={projection.focusWindow} wrongFlash={wrongFlash} />;
    if (mode === 'vanish') return <VanishingWordView projection={projection.vanish} wrongFlash={wrongFlash} />;
    return <BlockView projection={projection.blockTokens} wrongFlash={wrongFlash} />;
  };

  return (
    <div className="flex flex-col h-full max-w-5xl mx-auto gap-4 pb-12">
      <header className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <p className="text-sm uppercase tracking-wide text-accent font-semibold">Lesson → Übung → Sterne</p>
          <h1 className="text-3xl font-bold font-mono text-primary">Touch Typing</h1>
          {activeExercise && (
            <p className="text-gray-400 mt-1">
              {activeExercise.title} · Ziel {activeExercise.targetWpm} WPM / {activeExercise.targetAcc}% ACC
            </p>
          )}
        </div>
        <div className="flex gap-6 text-xl font-mono bg-white/5 border border-white/10 px-4 py-3 rounded-2xl">
          <Metric label="WPM" value={stats.wpm} />
          <Metric label="ACC" value={`${stats.accuracy}%`} />
          <Metric label="TIME" value={`${stats.time.toFixed(1)}s`} />
        </div>
      </header>

      {activeExercise && (
        <div className="flex items-center gap-3 text-sm text-gray-300">
          <Sparkles size={16} className="text-accent" />
          <span>{activeExercise.description}</span>
          <div className="flex items-center gap-1 ml-auto text-xs text-gray-400">
            {[1, 2, 3].map((i) => (
              <Star
                key={i}
                size={16}
                className={clsx('transition-colors', getStars(activeExercise.id) >= i ? 'text-accent' : 'text-gray-600')}
              />
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-3 items-center text-sm">
        <ModeToggle label="Block (Absatz)" active={mode === 'block'} onClick={() => setMode('block')} />
        <ModeToggle label="Fokus (Schreibmaschine)" active={mode === 'focus'} onClick={() => setMode('focus')} />
        <ModeToggle label="Vanishing Word" active={mode === 'vanish'} onClick={() => setMode('vanish')} />
        <div className="ml-auto">
           <button 
             onClick={() => setShowKeyboard(!showKeyboard)}
             className={clsx("flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-colors", showKeyboard ? "border-accent text-white" : "border-white/10 text-gray-400")}
            >
             <KeyboardIcon size={16} /> {showKeyboard ? 'Tastatur' : 'Tastatur'}
           </button>
        </div>
      </div>

      <PracticeShell
        status={status}
        stats={stats}
        onReset={reset}
        onRepeat={
          lastStars >= 2 && nextExercise
            ? () => navigate(`/${nextExercise.capability === 'typing' ? 'typing' : nextExercise.capability}?exercise=${nextExercise.id}`)
            : undefined
        }
      >
        {renderModeView()}
      </PracticeShell>
      
      <div className="min-h-[300px]">
          <VirtualKeyboard 
            visible={showKeyboard}
            highlightKey={expectedKey}
            pressedKey={pressedKey}
            pressedKeyStatus={pressedStatus}
            layout="QWERTZ"
          />
      </div>

      {activeExercise && (
        <StarRow
          wpm={stats.wpm}
          acc={stats.accuracy}
          targetWpm={activeExercise.targetWpm}
          targetAcc={activeExercise.targetAcc}
        />
      )}

      <div className="mt-2 flex justify-center">
        <button onClick={reset} className="text-gray-500 hover:text-white flex items-center gap-2 transition-colors">
          <RefreshCw size={16} /> Reset
        </button>
      </div>
    </div>
  );
};

const Metric: React.FC<{ label: string; value: string | number }> = ({ label, value }) => (
  <div>
    <span className="text-gray-500 text-xs block">{label}</span>
    <span className="font-mono">{value}</span>
  </div>
);

const calculateStars = (targetWpm: number | undefined, targetAcc: number | undefined, wpm: number, acc: number): number => {
  const baseWpm = targetWpm ?? 25;
  const baseAcc = targetAcc ?? 90;
  if (acc >= (targetAcc ?? 92) + 3 && wpm >= baseWpm + 5) return 3;
  if (acc >= (targetAcc ?? 92) && wpm >= baseWpm) return 2;
  if (acc >= baseAcc && wpm >= Math.max(20, baseWpm - 5)) return 1;
  return 0;
};

const StarRow: React.FC<{ wpm: number; acc: number; targetWpm?: number; targetAcc?: number }> = ({
  wpm,
  acc,
  targetWpm,
  targetAcc,
}) => {
  const stars = calculateStars(targetWpm, targetAcc, wpm, acc);
  return (
    <div className="flex items-center gap-2 mb-2">
      {[1, 2, 3].map((i) => (
        <Star key={i} size={28} className={clsx('drop-shadow', stars >= i ? 'text-accent' : 'text-gray-700')} />
      ))}
      <div className="text-gray-400 text-sm ml-2">{stars} Sterne verdient</div>
    </div>
  );
};

const ModeToggle: React.FC<{ label: string; active: boolean; onClick: () => void }> = ({ label, active, onClick }) => (
  <button
    onClick={onClick}
    className={clsx(
      'px-3 py-2 rounded-lg border text-sm transition-colors',
      active ? 'border-accent text-white bg-accent/20' : 'border-white/10 text-gray-300 hover:border-accent/40'
    )}
  >
    {label}
  </button>
);

export default Typing;

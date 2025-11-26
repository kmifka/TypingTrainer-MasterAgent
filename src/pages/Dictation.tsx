import React, { useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { Play, RefreshCw, Gauge, Sparkles, Shuffle, Cog, RotateCcw, Star } from 'lucide-react';
import { useDictationTrainer, AlignedWord } from '../hooks/useDictationTrainer';
import { addSession } from '../utils/db';
import { findExercise, nextGlobalExercise } from '../content/lessons';
import { useProgressStore } from '../store/useProgressStore';
import { DICTATION_POOLS } from '../content/prompts';
import { useSearchParams, useNavigate } from 'react-router-dom';

const SESSION_LENGTH = 4;
const DEFAULT_DICTATION = Object.values(DICTATION_POOLS).flat();

export const Dictation: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const getStars = useProgressStore((s) => s.getStars);
  const hasAtLeastOneStar = useProgressStore((s) => s.hasAtLeastOneStar);
  const recordAttempt = useProgressStore((s) => s.recordAttempt);
  const state = useProgressStore((s) => s.state);
  const activeExercise = useMemo(() => {
    const fromParam = findExercise(searchParams.get('exercise') || '');
    if (fromParam && fromParam.capability === 'dictation') return fromParam;
    return nextGlobalExercise(hasAtLeastOneStar);
  }, [searchParams, hasAtLeastOneStar, state]);
  const nextExercise = useMemo(() => nextGlobalExercise(hasAtLeastOneStar), [state, hasAtLeastOneStar]);

  const [sentences, setSentences] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [sessionStats, setSessionStats] = useState<{ wpm: number; accuracy: number; time: number }>({
    wpm: 0,
    accuracy: 100,
    time: 0,
  });
  const [lastStars, setLastStars] = useState(0);
  const [history, setHistory] = useState<
    { sentence: string; aligned: AlignedWord[]; stats: { wpm: number; accuracy: number; time: number } }[]
  >([]);

  const {
    status,
    stats,
    alignedWords,
    typedWords,
    currentWord,
    manualRate,
    effectiveRate,
    isSpeaking,
    handleKey,
    speakOnce,
    setManualRate,
    reset,
  } = useDictationTrainer({
    sentence: sentences[index] || '',
    onFinished: (s, aligned) => {
      setHistory((prev) => [{ sentence: sentences[index], aligned, stats: s }, ...prev]);
      const totalTime = sessionStats.time + s.time;
      const totalCharsPrev = sessionStats.wpm * (sessionStats.time / 60) * 5;
      const totalCharsNow = totalCharsPrev + sentences[index].length;
      const newWpm = totalTime > 0 ? Math.round((totalCharsNow / 5) / (totalTime / 60)) : s.wpm;
      const newAcc = Math.round((sessionStats.accuracy * index + s.accuracy) / (index + 1));
      setSessionStats({ wpm: newWpm, accuracy: newAcc, time: totalTime });

      if (index + 1 < sentences.length) {
        setIndex((i) => i + 1);
        reset();
        setAutoPlay(true);
      } else {
        addSession({
          id: crypto.randomUUID(),
          track: 'dictation',
          timestamp: Date.now(),
          duration: totalTime,
          metrics: { wpm: newWpm, accuracy: newAcc },
        });

        if (activeExercise) {
          const stars = calculateStars(activeExercise.targetWpm, activeExercise.targetAcc, newWpm, newAcc);
          setLastStars(stars);
          recordAttempt(activeExercise, stars, { wpm: newWpm, accuracy: newAcc });
        }
      }
    },
  });

  // Load sentences when exercise changes
  useEffect(() => {
    const pool = (activeExercise && DICTATION_POOLS[activeExercise.id]) || DEFAULT_DICTATION;
    const shuffled = [...pool].sort(() => 0.5 - Math.random()).slice(0, SESSION_LENGTH);
    setSentences(shuffled);
    setIndex(0);
    setHistory([]);
    setSessionStats({ wpm: 0, accuracy: 100, time: 0 });
    setLastStars(0);
    reset();
  }, [activeExercise, reset]);

  // Autoplay next sentence after index change
  useEffect(() => {
    if (autoPlay) {
      speakOnce(true);
      setAutoPlay(false);
    }
  }, [autoPlay, speakOnce]);

  // Global key handling
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleKey(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKey]);

  const targetSpeechWpm = useMemo(() => Math.round(180 * effectiveRate), [effectiveRate]);
  const sessionDone = index === sentences.length - 1 && status === 'finished';
  const [overlayOpen, setOverlayOpen] = useState(false);

  const renderAlignedBlocks = (blocks: AlignedWord[]) =>
    blocks.map((w, wi) => (
      <span
        key={wi}
        className="inline-flex items-center px-1 py-0.5 mr-2 mb-1 rounded-md border border-white/10 bg-black/20"
      >
        {w.diffs.map((d, i) => (
          <span
            key={i}
            className={clsx('font-mono text-2xl leading-snug', d.correct ? 'text-green-200' : 'text-red-300')}
          >
            {d.char || '∅'}
          </span>
        ))}
      </span>
    ));

  const renderCurrentLine = () => (
    <div className="w-full">
      <div className="font-mono text-2xl leading-relaxed">
        {renderAlignedBlocks(alignedWords)}
        {currentWord && (
          <span className="inline-flex items-center px-1 py-0.5 mr-2 mb-1 rounded-md border border-primary/40 bg-white/10 text-white">
            {currentWord}
          </span>
        )}
      </div>
    </div>
  );

  const handleNewPrompt = () => window.location.reload();

  useEffect(() => {
    if (sessionDone) setOverlayOpen(true);
  }, [sessionDone]);

  return (
    <div className="flex flex-col h-full max-w-5xl mx-auto gap-6">
      <div className="flex flex-wrap justify-between gap-4 items-center">
        <div>
          <p className="text-xs uppercase text-accent font-semibold">Lektion · Übung · Sterne</p>
          <h1 className="text-3xl font-bold font-mono text-primary">Satz-Diktat</h1>
          <p className="text-gray-400 mt-1">Ein Satz wird vorgelesen, du tippst ihn fertig, dann kommt der nächste.</p>
          {activeExercise && (
            <p className="text-xs text-gray-500 mt-1">{activeExercise.title} · Ziel {activeExercise.targetWpm} WPM / {activeExercise.targetAcc}%</p>
          )}
        </div>
        <div className="flex gap-6 text-lg font-mono bg-white/5 border border-white/10 px-4 py-3 rounded-2xl">
          <Metric label="WPM" value={stats.wpm} />
          <Metric label="ACC" value={`${stats.accuracy}%`} />
          <Metric label="TIME" value={`${stats.time.toFixed(1)}s`} />
          <Metric label="Sätze" value={`${index + 1}/${sentences.length}`} />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-400 flex items-center gap-2">
          <Sparkles size={16} className="text-accent" />
          Sätze übrig: {sentences.length - index - (status === 'finished' ? 1 : 0)}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => speakOnce(true)}
            className="p-2 rounded-lg border border-white/10 hover:border-primary/60 text-gray-200 hover:text-white transition-colors"
            title="Abspielen"
          >
            <Play size={16} />
          </button>
          <button
            onClick={() => setShowSettings((v) => !v)}
            className="p-2 rounded-lg border border-white/10 hover:border-primary/60 text-gray-200 hover:text-white transition-colors"
            title="Einstellungen"
          >
            <Cog size={16} />
          </button>
        </div>
      </div>

      {showSettings && (
        <div className="flex items-center gap-3 text-sm text-gray-300 p-3 rounded-xl border border-white/10 bg-white/5">
          <div className="flex items-center gap-2 w-64">
            <Gauge size={16} className="text-primary" />
            <input
              type="range"
              min={0.7}
              max={1.4}
              step={0.05}
              value={manualRate}
              onChange={(e) => setManualRate(parseFloat(e.target.value))}
              className="w-full accent-primary"
            />
            <span className="w-14 text-right font-mono">{effectiveRate.toFixed(2)}x</span>
          </div>
          <button
            onClick={() => speakOnce(true)}
            className="p-2 rounded-lg border border-white/10 hover:border-primary/60 text-gray-200 hover:text-white transition-colors"
            title="Satz erneut abspielen"
          >
            <RotateCcw size={16} />
          </button>
          <button
            onClick={reset}
            className="p-2 rounded-lg border border-white/10 hover:border-primary/60 text-gray-200 hover:text-white transition-colors"
            title="Reset aktueller Satz"
          >
            <RefreshCw size={16} />
          </button>
          <button
            onClick={handleNewPrompt}
            className="p-2 rounded-lg border border-white/10 hover:border-primary/60 text-gray-200 hover:text-white transition-colors"
            title="Neue Session"
          >
            <Shuffle size={16} />
          </button>
        </div>
      )}

      <div
        className="relative p-10 border border-white/5 rounded-2xl bg-transparent flex-1 min-h-0 flex flex-col gap-6 overflow-y-auto"
        onClick={() => {
          if (!isSpeaking) speakOnce(true);
        }}
      >
        {/* No overlay; results stay in history */}

        {status === 'idle' && typedWords.length === 0 && !currentWord && (
          <div className="absolute top-4 right-4 text-gray-500 text-sm animate-pulse flex items-center gap-2">
            <Play size={14} /> Klick oder tippe, um zu starten
          </div>
        )}

        <div className="leading-relaxed break-words w-full flex flex-col gap-6">
          {!sessionDone && (
            <div
              className={clsx(
                "space-y-1 sticky top-0 py-2 bg-transparent min-h-[54px]",
                history.length > 0 && "border-b border-white/10"
              )}
            >
              {renderCurrentLine()}
            </div>
          )}
          {history.map((h, idx) => (
            <div key={idx} className="space-y-1">
              {renderAlignedBlocks(h.aligned)}
              <div className="text-xs text-gray-500">WPM {h.stats.wpm} • ACC {h.stats.accuracy}% • {h.stats.time.toFixed(1)}s</div>
            </div>
          ))}
        </div>

        {sessionDone && overlayOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur bg-black/60">
            <div className="relative w-[380px] p-6 rounded-2xl bg-[#0b0f17] border border-white/10 shadow-2xl">
              <button
                onClick={() => setOverlayOpen(false)}
                className="absolute -top-3 -right-3 bg-primary text-background rounded-full w-8 h-8 flex items-center justify-center font-bold shadow"
                title="Overlay schließen"
              >
                ×
              </button>
              <h3 className="text-2xl font-bold text-primary mb-4 text-center">Session abgeschlossen</h3>
              <div className="grid grid-cols-3 gap-3 text-center text-sm font-mono text-gray-200">
                <div>
                  <div className="text-xs text-gray-500">WPM</div>
                  <div className="text-lg text-white">{sessionStats.wpm}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">ACC</div>
                  <div className="text-lg text-white">{sessionStats.accuracy}%</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">TIME</div>
                  <div className="text-lg text-white">{sessionStats.time.toFixed(1)}s</div>
                </div>
              </div>
              {activeExercise && (
                <StarRow
                  wpm={sessionStats.wpm}
                  acc={sessionStats.accuracy}
                  targetWpm={activeExercise.targetWpm}
                  targetAcc={activeExercise.targetAcc}
                />
              )}
              <div className="flex gap-2 mt-6">
                <button
                  onClick={() => window.location.reload()}
                  className="flex-1 px-4 py-2 bg-white/10 text-white rounded-xl font-bold hover:bg-white/20 transition-colors"
                >
                  Wiederholen
                </button>
                {lastStars >= 2 && nextExercise && (
                  <button
                    onClick={() => navigate(`/${nextExercise.capability}?exercise=${nextExercise.id}`)}
                    className="flex-1 px-4 py-2 bg-primary text-background rounded-xl font-bold hover:bg-primary/90 transition-colors"
                  >
                    Weiter
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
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

const calculateStars = (
  targetWpm: number | undefined,
  targetAcc: number | undefined,
  wpm: number,
  acc: number
): number => {
  const baseWpm = targetWpm ?? 30;
  const baseAcc = targetAcc ?? 90;
  if (acc >= (targetAcc ?? 92) + 3 && wpm >= baseWpm + 5) return 3;
  if (acc >= (targetAcc ?? 92) && wpm >= baseWpm) return 2;
  if (acc >= baseAcc && wpm >= Math.max(22, baseWpm - 4)) return 1;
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
    <div className="flex items-center gap-2 mt-4 justify-center">
      {[1, 2, 3].map((i) => (
        <Star key={i} size={24} className={clsx('drop-shadow', stars >= i ? 'text-accent' : 'text-gray-700')} />
      ))}
      <span className="text-gray-400 text-sm ml-1">{stars} Sterne</span>
    </div>
  );
};

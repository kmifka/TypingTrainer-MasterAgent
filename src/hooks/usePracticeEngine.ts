import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fingerMap, Finger } from '../utils/fingerMap';

export type Mode = 'block' | 'focus' | 'vanish';

export interface TypingStats {
  wpm: number;
  accuracy: number;
  time: number;
  errors: number;
}

export interface PracticeProjection {
  blockTokens: { char: string; state: 'pending' | 'correct' | 'wrong'; isCursor: boolean }[];
  focusWindow: { tokens: { char: string; state: 'pending' | 'correct' | 'wrong' }[]; cursorPos: number };
  vanish: { currentWord: string; typedWord: string; remaining: number };
}

type PracticeOptions = {
  allowBackspace?: boolean;
  advanceOnWrong?: boolean;
};

export const usePracticeEngine = (targetText: string, mode: Mode, options: PracticeOptions = {}) => {
  const [typed, setTyped] = useState('');
  const [typedWord, setTypedWord] = useState('');
  const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle');
  const [stats, setStats] = useState<TypingStats>({ wpm: 0, accuracy: 100, time: 0, errors: 0 });
  const [wrongFlash, setWrongFlash] = useState(false);

  const startTimeRef = useRef<number | null>(null);
  const timerRef = useRef<any>(null);
  const totalKeystrokesRef = useRef(0);
  const errorsRef = useRef(0);

  const tokens = useMemo(() => targetText.trim().split(/\s+/), [targetText]);
  const [wordIndex, setWordIndex] = useState(0);

  const reset = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setStatus('idle');
    setTyped('');
    setTypedWord('');
    setWordIndex(0);
    setStats({ wpm: 0, accuracy: 100, time: 0, errors: 0 });
    startTimeRef.current = null;
    totalKeystrokesRef.current = 0;
    errorsRef.current = 0;
  }, []);

  const start = useCallback(() => {
    if (status === 'running') return;
    setStatus('running');
    startTimeRef.current = Date.now();
    timerRef.current = setInterval(() => {
      const now = Date.now();
      const duration = (now - (startTimeRef.current || now)) / 1000;
      setStats((prev) => ({ ...prev, time: duration }));
    }, 100);
  }, [status]);

  const stop = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setStatus('finished');
  }, []);

  const finishIfDone = useCallback(
    (nextTyped: string, nextWordIndex: number) => {
      if (mode === 'vanish') {
        if (nextWordIndex >= tokens.length) {
          stop();
        }
      } else {
        if (nextTyped.length >= targetText.length) {
          stop();
        }
      }
    },
    [mode, stop, targetText.length, tokens.length]
  );

  const flashWrong = useCallback(() => {
    setWrongFlash(true);
    setTimeout(() => setWrongFlash(false), 250);
  }, []);

  const handleKey = useCallback(
    (key: string) => {
      if (status === 'finished') return;
      if (status === 'idle') start();

      if (key === 'Backspace') {
        if (options.allowBackspace ?? true) {
          if (mode === 'vanish') {
            setTypedWord((prev) => prev.slice(0, -1));
          } else {
            setTyped((prev) => prev.slice(0, -1));
          }
        }
        return;
      }

      if (key.length !== 1) return;

      totalKeystrokesRef.current += 1;

      if (mode === 'vanish') {
        setTypedWord((prev) => {
          const current = tokens[wordIndex] ?? '';
          const expected = current[prev.length];
          if (key !== expected) {
            errorsRef.current += 1;
            if (options.advanceOnWrong === false) flashWrong();
            if (options.advanceOnWrong === false) {
              return prev; // do not advance on wrong key
            }
            return prev;
          }
          const next = prev + key;
          if (next.length === current.length) {
            // word finished
            const newIndex = wordIndex + 1;
            setWordIndex(newIndex);
            setTyped((already) => already + (already ? ' ' : '') + next);
            setTypedWord('');
            finishIfDone(typed + next, newIndex);
          } else {
            finishIfDone(typed, wordIndex);
          }
          return next.length === current.length ? '' : next;
        });
        return;
      }

      setTyped((prev) => {
        const next = prev + key;
        const currentIndex = prev.length;
        const isWrong = key !== targetText[currentIndex];
        if (isWrong) {
          errorsRef.current += 1;
          if (options.advanceOnWrong === false) flashWrong();
          if (options.advanceOnWrong === false) {
            return prev; // do not move cursor
          }
        }
        finishIfDone(next, wordIndex);
        return next;
      });
    },
    [finishIfDone, mode, start, status, targetText, wordIndex, tokens, options.advanceOnWrong, options.allowBackspace, flashWrong]
  );

  // live metrics
  useEffect(() => {
    if (status === 'running' && startTimeRef.current) {
      const timeMins = (Date.now() - startTimeRef.current) / 60000;
      if (timeMins > 0) {
        const charactersTyped =
          mode === 'vanish' ? typed.split('').length + typedWord.length : typed.length;
        const currentWpm = (charactersTyped / 5) / timeMins;
        const accuracy =
          totalKeystrokesRef.current > 0
            ? ((totalKeystrokesRef.current - errorsRef.current) / totalKeystrokesRef.current) * 100
            : 100;

        setStats((prev) => ({
          ...prev,
          wpm: Math.round(currentWpm),
          accuracy: Math.round(accuracy),
          errors: errorsRef.current,
        }));
      }
    }
  }, [typed, typedWord, status, mode]);

  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  // projections for the three modes
  const blockTokens = useMemo(() => {
    const chars = targetText.split('');
    return chars.map((char, idx) => {
      let state: 'pending' | 'correct' | 'wrong' = 'pending';
      if (idx < typed.length) state = typed[idx] === char ? 'correct' : 'wrong';
      return { char, state, isCursor: idx === typed.length };
    });
  }, [targetText, typed]);

  const focusWindow = useMemo(() => {
    const windowSize = 14;
    const cursor = typed.length;
    const startIdx = Math.max(0, cursor - windowSize);
    const endIdx = Math.min(targetText.length, cursor + windowSize + 1);
    const tokensWindow = blockTokens.slice(startIdx, endIdx).map(({ char, state }) => ({ char, state }));
    return { tokens: tokensWindow, cursorPos: cursor - startIdx };
  }, [blockTokens, targetText.length, typed.length]);

  const vanishProjection = useMemo(() => {
    const currentWord = tokens[wordIndex] ?? '';
    return {
      currentWord,
      typedWord,
      remaining: tokens.length - wordIndex,
    };
  }, [tokens, wordIndex, typedWord]);

  const expectedKey = useMemo(() => {
    if (mode === 'vanish') {
      const currentWord = tokens[wordIndex] ?? '';
      return currentWord[typedWord.length];
    }
    return targetText[typed.length];
  }, [mode, targetText, typed.length, tokens, typedWord, wordIndex]);

  const highlightFinger: Finger | undefined = expectedKey
    ? fingerMap[expectedKey.toLowerCase()]
    : undefined;

  return {
    status,
    stats,
    typed,
    typedWord,
    cursor: typed.length,
    wordIndex,
    projection: {
      blockTokens,
      focusWindow,
      vanish: vanishProjection,
    } as PracticeProjection,
    expectedKey,
    highlightFinger,
    handleKey,
    reset,
    wrongFlash,
  };
};

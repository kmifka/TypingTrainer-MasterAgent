import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export interface SentenceStats {
  wpm: number;
  accuracy: number;
  time: number; // seconds
}

interface UseDictationTrainerProps {
  sentence: string;
  onFinished?: (stats: SentenceStats, aligned: AlignedWord[]) => void;
}

export type CharDiff = { char: string; correct: boolean };
export type AlignedWord = { expected: string | null; typed: string | null; diffs: CharDiff[] };

const normalizeWhitespace = (text: string) => text.replace(/\s+/g, ' ').trim();
const sanitizeExpected = (text: string) =>
  normalizeWhitespace(text.replace(/[^A-Za-zÄÖÜäöüß0-9 ]/g, ' '));
const sanitizeWord = (text: string) => text.replace(/[^A-Za-zÄÖÜäöüß0-9]/g, '');

const diffChars = (expected: string, typed: string): CharDiff[] => {
  const maxLen = Math.max(expected.length, typed.length);
  const diffs: CharDiff[] = [];
  for (let i = 0; i < maxLen; i++) {
    const ch = typed[i] ?? expected[i] ?? '';
    diffs.push({ char: ch, correct: expected[i] === typed[i] });
  }
  return diffs;
};

// Needleman-Wunsch alignment on words; returns aligned pairs (expected, typed)
const alignWords = (expected: string[], typed: string[]): AlignedWord[] => {
  const n = expected.length;
  const m = typed.length;
  const dp = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  const back = Array.from({ length: n + 1 }, () =>
    Array< 'diag' | 'up' | 'left' >(m + 1).fill('diag')
  );
  for (let i = 1; i <= n; i++) {
    dp[i][0] = i;
    back[i][0] = 'up';
  }
  for (let j = 1; j <= m; j++) {
    dp[0][j] = j;
    back[0][j] = 'left';
  }
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = expected[i - 1] === typed[j - 1] ? 0 : 1;
      const up = dp[i - 1][j] + 1; // missing typed word
      const left = dp[i][j - 1] + 1; // extra typed word
      const diag = dp[i - 1][j - 1] + cost; // substitution/match
      const min = Math.min(up, left, diag);
      dp[i][j] = min;
      back[i][j] = min === diag ? 'diag' : min === up ? 'up' : 'left';
    }
  }
  const aligned: AlignedWord[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    const dir = back[i][j];
    if (dir === 'diag') {
      const exp = expected[i - 1];
      const typ = typed[j - 1];
      aligned.push({ expected: exp, typed: typ, diffs: diffChars(exp, typ) });
      i--;
      j--;
    } else if (dir === 'up') {
      const exp = expected[i - 1];
      aligned.push({ expected: exp, typed: null, diffs: diffChars(exp, '') });
      i--;
    } else {
      const typ = typed[j - 1];
      aligned.push({ expected: null, typed: typ, diffs: diffChars('', typ) });
      j--;
    }
  }
  return aligned.reverse();
};

const alignProgress = (expected: string[], typed: string[]) =>
  alignWords(expected.slice(0, typed.length), typed);

export const useDictationTrainer = ({ sentence, onFinished }: UseDictationTrainerProps) => {
  const expected = useMemo(() => sanitizeExpected(sentence), [sentence]);
  const expectedWords = useMemo(() => (expected.length ? expected.split(' ') : []), [expected]);

  const synthRef = useRef<SpeechSynthesis | null>(typeof window !== 'undefined' ? window.speechSynthesis : null);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const spokenOnceRef = useRef(false);

  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);

  const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle');
  const [typedWords, setTypedWords] = useState<string[]>([]);
  const [alignedWords, setAlignedWords] = useState<AlignedWord[]>([]);
  const [currentWord, setCurrentWord] = useState('');
  const [stats, setStats] = useState<SentenceStats>({ wpm: 0, accuracy: 100, time: 0 });
  const [manualRate, setManualRate] = useState(1.2);
  const [effectiveRate, setEffectiveRate] = useState(1);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // voice selection
  const pickVoice = useCallback(() => {
    if (!synthRef.current) return null;
    // Deutsch erzwingen (alle Sätze sind Deutsch)
    const langHint = 'de';
    const voices = synthRef.current.getVoices();
    const priority =
      langHint === 'de'
        ? ['Google Deutsch', 'Microsoft Katja', 'Microsoft Hedda', 'de-DE']
        : ['Google US English', 'Google UK English', 'Microsoft Aria', 'en-US'];
    const match =
      voices.find((v) => priority.includes(v.name)) ||
      voices.find((v) => v.lang.startsWith(langHint)) ||
      voices[0] ||
      null;
    if (match) voiceRef.current = match;
    return match;
  }, [expected]);

  useEffect(() => {
    pickVoice();
    synthRef.current?.addEventListener('voiceschanged', pickVoice);
    return () => synthRef.current?.removeEventListener('voiceschanged', pickVoice);
  }, [pickVoice]);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    if (startTimeRef.current) return;
    startTimeRef.current = Date.now();
    timerRef.current = window.setInterval(() => {
      const elapsed = (Date.now() - (startTimeRef.current || Date.now())) / 1000;
      setStats((prev) => ({ ...prev, time: elapsed }));
    }, 100);
  }, []);

  const speakSentence = useCallback(
    (force = false) => {
      if (!synthRef.current) return;
      if (!force && synthRef.current.speaking) return;
      spokenOnceRef.current = true;
      const voice = pickVoice();
      const utterance = new SpeechSynthesisUtterance(sentence);
      const baseSpeechWpm = 230;
      const targetSpeechWpm = Math.min(Math.max(stats.wpm * 1.4 + 100, 180), 340);
      const rate = Math.min(Math.max((targetSpeechWpm / baseSpeechWpm) * manualRate, 0.8), 2.5);
      setEffectiveRate(rate);
      utterance.rate = rate;
      utterance.pitch = 1;
      utterance.volume = 1;
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = /[äöüß]/i.test(expected) ? 'de-DE' : 'en-US';
      }
      utterance.onend = () => setIsSpeaking(false);
      synthRef.current.cancel();
      requestAnimationFrame(() => synthRef.current?.speak(utterance));
      setIsSpeaking(true);
    },
    [sentence, manualRate, stats.wpm, pickVoice, expected]
  );

  const speakOnce = useCallback(
    (force = true) => {
      if (!spokenOnceRef.current) spokenOnceRef.current = true;
      speakSentence(force);
    },
    [speakSentence]
  );

  // stats from aligned + current word (current word not penalized until finalized)
  const recomputeStats = useCallback(
    (aligned: AlignedWord[], current: string, time: number) => {
      const totalTypedChars =
        aligned.reduce((sum, w) => sum + (w.typed?.length || 0), 0) + current.length;
      const elapsedMinutes = Math.max(time / 60, 0.0001);
      const wpm = Math.round((totalTypedChars / 5) / elapsedMinutes);
      const totalDiffs = aligned.flatMap((w) => w.diffs);
      const accuracy =
        totalDiffs.length === 0 ? 100 : Math.round((totalDiffs.filter((d) => d.correct).length / totalDiffs.length) * 100);
      return { wpm, accuracy };
    },
    []
  );

  const finalizeSentence = useCallback(
    (typedList: string[]) => {
      const aligned = alignWords(expectedWords, typedList);
      stopTimer();
      const elapsed = ((Date.now() - (startTimeRef.current || Date.now())) / 1000) || stats.time;
      const { wpm, accuracy } = recomputeStats(aligned, '', elapsed);
      setAlignedWords(aligned);
      setStats({ wpm, accuracy, time: elapsed });
      setStatus('finished');
      onFinished?.({ wpm, accuracy, time: elapsed }, aligned);
    },
    [expectedWords, onFinished, recomputeStats, stats.time, stopTimer]
  );

  // Handle keys
  const handleKey = useCallback(
    (key: string) => {
      if (status === 'finished') return;
      if (status === 'idle') {
        setStatus('running');
        startTimer();
        if (!spokenOnceRef.current) speakOnce(true);
      }

      if (key === 'Backspace') {
        if (currentWord.length > 0) {
          setCurrentWord((prev) => prev.slice(0, -1));
        } else if (typedWords.length > 0) {
          const nextTyped = [...typedWords];
          const last = nextTyped.pop() ?? '';
          setTypedWords(nextTyped);
          setCurrentWord(last);
          const aligned = alignProgress(expectedWords, nextTyped);
          setAlignedWords(aligned);
          const { wpm, accuracy } = recomputeStats(aligned, currentWord, stats.time);
          setStats((p) => ({ ...p, wpm, accuracy }));
        }
        return;
      }

      if (key === 'Enter') {
        const nextList = currentWord ? [...typedWords, sanitizeWord(currentWord)] : typedWords;
        finalizeSentence(nextList);
        return;
      }

      if (key === ' ') {
        if (!currentWord) return;
        const nextList = [...typedWords, sanitizeWord(currentWord)];
        setTypedWords(nextList);
        setCurrentWord('');
        const aligned = alignProgress(expectedWords, nextList);
        setAlignedWords(aligned);
        const { wpm, accuracy } = recomputeStats(aligned, '', stats.time);
        setStats((p) => ({ ...p, wpm, accuracy }));
        return;
      }

      if (key.length === 1 && /[A-Za-zÄÖÜäöüß0-9]/.test(key)) {
        const nextWord = sanitizeWord(currentWord + key);
        setCurrentWord(nextWord);

      }
    },
    [
      status,
      startTimer,
      speakOnce,
      currentWord,
      typedWords,
      expectedWords,
      finalizeSentence,
      recomputeStats,
      stats.time,
    ]
  );

  // Recompute stats live (current word not aligned, so not penalized yet)
  useEffect(() => {
    if (status !== 'running') return;
    const currentTime = (Date.now() - (startTimeRef.current || Date.now())) / 1000;
    const aligned = alignProgress(expectedWords, typedWords);
    setAlignedWords(aligned);
    const { wpm, accuracy } = recomputeStats(aligned, currentWord, currentTime);
    setStats((p) => ({ ...p, wpm, accuracy, time: currentTime }));
  }, [currentWord, typedWords, status, recomputeStats, expectedWords]);

  useEffect(
    () => () => {
      stopTimer();
      synthRef.current?.cancel();
    },
    [stopTimer]
  );

  const reset = useCallback(() => {
    stopTimer();
    synthRef.current?.cancel();
    startTimeRef.current = null;
    spokenOnceRef.current = false;
    setStatus('idle');
    setTypedWords([]);
    setAlignedWords([]);
    setCurrentWord('');
    setStats({ wpm: 0, accuracy: 100, time: 0 });
  }, [stopTimer]);

  return {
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
  };
};

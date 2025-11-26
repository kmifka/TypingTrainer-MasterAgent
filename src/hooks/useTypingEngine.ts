import { useState, useCallback, useEffect, useRef } from 'react';

export interface TypingStats {
  wpm: number;
  accuracy: number;
  time: number;
  errors: number;
}

export const useTypingEngine = (targetText: string) => {
  const [typed, setTyped] = useState('');
  const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle');
  const [stats, setStats] = useState<TypingStats>({ wpm: 0, accuracy: 100, time: 0, errors: 0 });
  
  const startTimeRef = useRef<number | null>(null);
  const timerRef = useRef<any>(null);
  const totalKeystrokesRef = useRef(0);
  const errorsRef = useRef(0);

  const start = useCallback(() => {
    if (status === 'running') return;
    setStatus('running');
    startTimeRef.current = Date.now();
    setTyped('');
    totalKeystrokesRef.current = 0;
    errorsRef.current = 0;
    
    timerRef.current = setInterval(() => {
      const now = Date.now();
      const duration = (now - (startTimeRef.current || now)) / 1000;
      setStats(prev => ({ ...prev, time: duration }));
    }, 100);
  }, [status]);

  const stop = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setStatus('finished');
    // Final calc
    const duration = stats.time;
    const wpm = duration > 0 ? (typed.length / 5) / (duration / 60) : 0;
    setStats(prev => ({ ...prev, wpm }));
  }, [stats.time, typed.length]);

  const reset = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setStatus('idle');
    setTyped('');
    setStats({ wpm: 0, accuracy: 100, time: 0, errors: 0 });
    startTimeRef.current = null;
    totalKeystrokesRef.current = 0;
    errorsRef.current = 0;
  }, []);

  const handleKey = useCallback((key: string) => {
    if (status === 'finished') return;
    if (status === 'idle') start();

    if (key === 'Backspace') {
      setTyped(prev => prev.slice(0, -1));
      return;
    }

    if (key.length !== 1) return; // Ignore non-char keys

    totalKeystrokesRef.current += 1;
    
    setTyped(prev => {
      const next = prev + key;
      const currentIndex = prev.length;
      
      // Check error
      if (key !== targetText[currentIndex]) {
         errorsRef.current += 1;
      }

      if (next.length === targetText.length) {
        // Check if completely correct or just finished length
        // If we want strict completion (must be correct), we'd prevent finish if mismatch.
        // But usually we finish and show score.
        stop();
      }
      return next;
    });
  }, [status, targetText, start, stop]);

  // Calculate WPM/Accuracy live
  useEffect(() => {
    if (status === 'running' && startTimeRef.current) {
      const timeMins = (Date.now() - startTimeRef.current) / 60000;
      if (timeMins > 0) {
        const currentWpm = (typed.length / 5) / timeMins;
        const accuracy = totalKeystrokesRef.current > 0 
          ? ((totalKeystrokesRef.current - errorsRef.current) / totalKeystrokesRef.current) * 100 
          : 100;
        
        setStats(prev => ({ 
          ...prev, 
          wpm: Math.round(currentWpm), 
          accuracy: Math.round(accuracy),
          errors: errorsRef.current
        }));
      }
    }
  }, [typed, status]); // Update on type

  // Cleanup
  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  return {
    typed,
    cursor: typed.length,
    status,
    stats,
    handleKey,
    reset
  };
};

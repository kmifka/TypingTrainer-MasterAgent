import { useState, useEffect, useRef } from 'react';

// QWERTY to Steno Map
const KEY_MAP: Record<string, string> = {
  'q': 'S-', 'a': 'S-',
  'w': 'T-', 's': 'K-',
  'e': 'P-', 'd': 'W-',
  'r': 'H-', 'f': 'R-',
  't': '*', 'g': '*', 'y': '*', 'h': '*',
  'u': '-F', 'j': '-R',
  'i': '-P', 'k': '-G',
  'o': '-L', 'l': '-B',
  'p': '-T', ';': '-S',
  '[': '-D', "'": '-Z',
  'c': 'A', 'v': 'O',
  'n': 'E', 'm': 'U'
};

// Steno Order for display
export const STENO_ORDER = [
  'S-', 'T-', 'K-', 'P-', 'W-', 'H-', 'R-',
  'A', 'O', '*', 'E', 'U',
  '-F', '-R', '-P', '-B', '-L', '-G', '-T', '-S', '-D', '-Z'
];

export const useStenoEngine = () => {
  const [pressedKeys, setPressedKeys] = useState<Set<string>>(new Set());
  const [lastChord, setLastChord] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  
  // Determine if we should finalize the chord
  // Logic: When all keys are released, or a timeout?
  // Standard: When all keys released.
  
  const activeKeysRef = useRef<Set<string>>(new Set());
  const chordKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const stenoKey = KEY_MAP[e.key.toLowerCase()];
      if (stenoKey) {
        activeKeysRef.current.add(stenoKey);
        chordKeysRef.current.add(stenoKey);
        setPressedKeys(new Set(activeKeysRef.current));
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const stenoKey = KEY_MAP[e.key.toLowerCase()];
      if (stenoKey) {
        activeKeysRef.current.delete(stenoKey);
        setPressedKeys(new Set(activeKeysRef.current));
        
        if (activeKeysRef.current.size === 0 && chordKeysRef.current.size > 0) {
          // Finalize Chord
          const chordArray = Array.from(chordKeysRef.current).sort(
            (a, b) => STENO_ORDER.indexOf(a) - STENO_ORDER.indexOf(b)
          );
          setLastChord(chordArray);
          setHistory(prev => [...prev, chordArray.join('')]);
          chordKeysRef.current.clear();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  return {
    pressedKeys,
    lastChord,
    history
  };
};

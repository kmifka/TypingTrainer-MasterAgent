import React, { useEffect, useState } from 'react';
import clsx from 'clsx';
import { fingerColors, getFingerFor, KeyboardLayout, requiresShift, getShiftFinger, Finger } from '../utils/fingerMap';
import Hands from './visuals/Hands';
import { ArrowUp } from 'lucide-react'; // Import ArrowUp icon

type VirtualKeyboardProps = {
  highlightKey?: string;
  pressedKey?: string; // The key effectively pressed by user
  pressedKeyStatus?: 'correct' | 'wrong' | 'neutral';
  visible?: boolean;
  layout?: KeyboardLayout;
  showHands?: boolean;
};

const ROWS_QWERTY = [
  ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']', '\\'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'"],
  ['ShiftLeft', 'z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/', 'ShiftRight'],
];

const ROWS_QWERTZ = [
  ['^', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'ß', '´'],
  ['q', 'w', 'e', 'r', 't', 'z', 'u', 'i', 'o', 'p', 'ü', '+'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ö', 'ä', '#'],
  ['ShiftLeft', '<', 'y', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '-', 'ShiftRight'],
];

export const VirtualKeyboard: React.FC<VirtualKeyboardProps> = ({
  highlightKey,
  pressedKey,
  pressedKeyStatus = 'neutral',
  visible = true,
  layout = 'QWERTZ',
  showHands = true,
}) => {
  if (!visible) return null;

  const rows = layout === 'QWERTZ' ? ROWS_QWERTZ : ROWS_QWERTY;
  const normalizedTarget = highlightKey?.toLowerCase();
  const normalizedPressed = pressedKey?.toLowerCase(); // 'Shift' handling might need care if pressedKey is 'Shift'

  // Determine which fingers should be active
  const targetFinger = highlightKey ? getFingerFor(highlightKey, layout) : null;
  const needsShift = highlightKey ? requiresShift(highlightKey) : false;
  const shiftFinger = (needsShift && highlightKey) ? getShiftFinger(highlightKey, layout) : null;

  const activeFingers: Finger[] = [];
  if (targetFinger) activeFingers.push(targetFinger);
  if (shiftFinger) activeFingers.push(shiftFinger);
  
  // Animation state for hands "flash"
  const [handOpacity, setHandOpacity] = useState(0.6);

  useEffect(() => {
    if (activeFingers.length > 0) {
      setHandOpacity(0.8); 
      const timer = setTimeout(() => setHandOpacity(0.6), 300);
      return () => clearTimeout(timer);
    } else {
      setHandOpacity(0.6);
    }
  }, [JSON.stringify(activeFingers)]); // Depend on activeFingers array content

  const isShiftKey = (k: string) => k === 'ShiftLeft' || k === 'ShiftRight';

  return (
    <div className="flex justify-center mt-6 animate-in fade-in duration-500">
      <div className="relative bg-black/40 p-8 rounded-3xl border border-white/5 shadow-2xl backdrop-blur-sm overflow-hidden">
        
        {/* Hands Overlay - Positioned over the keys */}
        {showHands && (
          <div 
            className="absolute inset-0 pointer-events-none flex justify-center items-center z-20 transition-opacity duration-300 ease-out"
            style={{ opacity: handOpacity, transform: 'translateY(75px) scale(1.2)' }} 
          > 
             {/* Adjust gap to match split keyboard layout roughly */}
            <Hands activeFingers={activeFingers} scale={1.2} className="gap-16" />
          </div>
        )}

        <div className="relative z-10 flex flex-col gap-2">
          {rows.map((row, rIdx) => (
            <div key={rIdx} className="flex justify-center gap-1.5">
              {row.map((key) => {
                const isShift = isShiftKey(key);
                const finger = getFingerFor(key, layout); // Helper now handles 'ShiftLeft/Right'

                // Is this key the target?
                // For normal keys: match lowercase.
                // For Shift keys: match if we need shift AND this shift key corresponds to the required shift finger.
                let isTarget = false;
                if (isShift) {
                    // If we need shift, check if this specific shift key (Left/Right) matches the required shiftFinger
                    // ShiftLeft -> LPinky, ShiftRight -> RPinky
                    if (shiftFinger) {
                        if (key === 'ShiftLeft' && shiftFinger === 'LPinky') isTarget = true;
                        if (key === 'ShiftRight' && shiftFinger === 'RPinky') isTarget = true;
                    }
                } else {
                    isTarget = normalizedTarget === key.toLowerCase();
                }

                // Is this key pressed?
                // If pressedKey is 'Shift', we might want to highlight both shifts or just pressed one. 
                // Assuming passed pressedKey is 'Shift' (browser event key), we check against shift keys.
                let isPressed = false;
                if (isShift) {
                    isPressed = pressedKey === 'Shift' || pressedKey === key; 
                } else {
                    isPressed = normalizedPressed === key.toLowerCase();
                }

                
                let baseClass = "bg-black/60 border-white/10 text-gray-400";
                if (isTarget) {
                    const twColor = finger ? fingerColors[finger].replace('bg-', 'border-').replace('/70', '') : 'border-accent';
                    baseClass = clsx("bg-white/10 text-white ring-2 ring-offset-2 ring-offset-black", twColor);
                }
                if (isPressed) {
                    if (pressedKeyStatus === 'correct') {
                        baseClass = "bg-emerald-500 text-white translate-y-0.5 shadow-none border-transparent border-b-0";
                    } else if (pressedKeyStatus === 'wrong') {
                        baseClass = "bg-rose-500 text-white translate-y-0.5 shadow-none border-transparent border-b-0";
                    } else {
                        // Neutral press (or shift press)
                        baseClass = "bg-white text-black translate-y-0.5 shadow-none border-transparent border-b-0"; 
                    }
                }

                return (
                  <div
                    key={key}
                    className={clsx(
                      'relative flex items-center justify-center h-[40px] px-3 rounded-lg text-sm font-bold uppercase border-b-4 transition-all duration-100 select-none backdrop-blur-[2px]',
                      !isPressed && 'border-black/50 shadow-lg hover:translate-y-[1px] hover:border-b-2',
                      isPressed && !['correct', 'wrong'].includes(pressedKeyStatus) && 'border-transparent border-b-0',
                      isShift ? 'flex-grow text-xs' : 'min-w-[40px]', // Use flex-grow for shift keys
                      baseClass
                    )}
                  >
                    {isShift ? <ArrowUp size={16} /> : key}
                    {isTarget && finger && (
                        <div className={clsx("absolute -bottom-2 w-1 h-1 rounded-full opacity-50", fingerColors[finger])} />
                    )}
                  </div>
                );
              })}
            </div>
          ))}
          
          {/* Space Row */}
          <div className="flex justify-center mt-1">
             <div
                className={clsx(
                  'relative flex items-center justify-center w-[240px] h-[40px] rounded-lg text-xs font-bold uppercase border-b-4 transition-all duration-100 backdrop-blur-[2px]',
                   normalizedTarget === ' ' ? 'bg-white/10 text-white ring-2 ring-offset-2 ring-offset-black border-cyan-400' : 'bg-black/60 border-white/10 border-black/50 text-gray-500',
                   normalizedPressed === ' ' 
                      ? (pressedKeyStatus === 'correct' ? 'bg-emerald-500 text-white translate-y-0.5 border-b-0' 
                         : pressedKeyStatus === 'wrong' ? 'bg-rose-500 text-white translate-y-0.5 border-b-0'
                         : 'bg-white text-black translate-y-0.5 border-b-0')
                      : 'shadow-lg'
                )}
              >
                Space
              </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VirtualKeyboard;

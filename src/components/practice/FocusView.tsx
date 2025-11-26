import React from 'react';
import clsx from 'clsx';
import { PracticeProjection } from '../../hooks/usePracticeEngine';

type FocusViewProps = {
  projection: PracticeProjection['focusWindow'];
  wrongFlash?: boolean;
};

// Schreibmaschinen-Stil: Text gleitet, Cursor bleibt mittig, Farben zeigen Korrektheit.
export const FocusView: React.FC<FocusViewProps> = ({ projection, wrongFlash }) => {
  const charWidth = 20; // px – keep in sync with w-[20px] below
  const offsetPx = projection.cursorPos * charWidth;
  return (
    <div className="relative overflow-hidden flex items-center justify-center py-6">
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-black/10 to-transparent pointer-events-none" />
      <div className="absolute inset-y-6 left-1/2 w-px bg-primary/40" />

      <div
        className="flex items-center gap-0 text-3xl font-mono"
        style={{ transform: `translateX(calc(50% - ${offsetPx}px - 0.5px))` }}
      >
        {projection.tokens.map((tok, idx) => {
          const isCursor = idx === projection.cursorPos;
          return (
            <span
              key={`${idx}-${tok.char}`}
              className={clsx(
                'inline-flex w-[20px] justify-center py-0.5 rounded-md border border-transparent transition-colors duration-75',
                tok.state === 'correct' && 'text-gray-100',
                tok.state === 'wrong' && 'text-red-400 bg-red-500/10',
                tok.state === 'pending' && 'text-gray-600',
                isCursor && 'bg-white/10 border-primary shadow-inner',
                isCursor && wrongFlash && 'bg-red-500/30 border-red-500 text-white shadow-inner'
              )}
            >
              {tok.char === ' ' ? '·' : tok.char}
            </span>
          );
        })}
      </div>
    </div>
  );
};

export default FocusView;

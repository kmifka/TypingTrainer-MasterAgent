import React from 'react';
import clsx from 'clsx';
import { PracticeProjection } from '../../hooks/usePracticeEngine';

type VanishingWordViewProps = {
  projection: PracticeProjection['vanish'];
  wrongFlash?: boolean;
};

export const VanishingWordView: React.FC<VanishingWordViewProps> = ({ projection, wrongFlash }) => {
  const { currentWord, typedWord, remaining } = projection;
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="text-xs uppercase tracking-wide text-gray-400">
        Noch {remaining} Wort{remaining === 1 ? '' : 'e'}
      </div>
      <div className="text-4xl font-mono flex items-center gap-1">
        {currentWord.split('').map((ch, idx) => {
          const state = idx < typedWord.length ? (typedWord[idx] === ch ? 'correct' : 'wrong') : 'pending';
          return (
            <span
              key={idx}
              className={clsx(
                'px-1 border-b-2',
                state === 'correct' && 'text-white border-transparent',
                state === 'wrong' && 'text-red-400 border-transparent',
                state === 'pending' && 'text-gray-600 border-transparent',
                idx === typedWord.length && 'border-primary animate-pulse bg-white/5',
                idx === typedWord.length && wrongFlash && 'border-red-500 bg-red-500/25 text-white border-red-500'
              )}
            >
              {ch}
            </span>
          );
        })}
      </div>
    </div>
  );
};

export default VanishingWordView;

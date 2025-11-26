import React from 'react';
import clsx from 'clsx';
import { PracticeProjection } from '../../hooks/usePracticeEngine';

type BlockViewProps = {
  projection: PracticeProjection['blockTokens'];
  wrongFlash?: boolean;
};

export const BlockView: React.FC<BlockViewProps> = ({ projection, wrongFlash }) => {
  return (
    <div className="leading-relaxed break-all text-2xl font-mono space-x-0.5">
      {projection.map((token, idx) => (
        <span
          key={idx}
          className={clsx(
            'border-b-2 transition-colors duration-75',
            token.state === 'correct' && 'text-gray-100 border-transparent',
            token.state === 'wrong' && 'text-red-400 border-transparent bg-red-500/10',
            token.state === 'pending' && 'text-gray-600 border-transparent',
            token.isCursor && 'border-primary animate-pulse bg-white/5',
            token.isCursor && wrongFlash && 'bg-red-500/30 border-red-400 text-white'
          )}
        >
          {token.char}
        </span>
      ))}
    </div>
  );
};

export default BlockView;

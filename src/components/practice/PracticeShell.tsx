import React from 'react';
import clsx from 'clsx';
import { TypingStats } from '../../hooks/usePracticeEngine';

type PracticeShellProps = {
  status: 'idle' | 'running' | 'finished';
  stats: TypingStats;
  onReset: () => void;
  onRepeat?: () => void;
  showOverlay?: boolean;
  children: React.ReactNode;
};

export const PracticeShell: React.FC<PracticeShellProps> = ({
  status,
  stats,
  onReset,
  onRepeat,
  children,
}) => {
  return (
    <div className="relative p-8 border border-white/10 rounded-2xl bg-black/20 shadow-inner overflow-hidden">
      {status === 'finished' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm rounded-2xl z-10">
          <h2 className="text-3xl font-bold text-primary mb-4">Session Complete</h2>
          <div className="text-2xl mb-8 grid grid-cols-2 gap-x-10 gap-y-4 text-right">
            <span className="text-gray-400">WPM:</span> <span className="text-white">{stats.wpm}</span>
            <span className="text-gray-400">Accuracy:</span> <span className="text-white">{stats.accuracy}%</span>
            <span className="text-gray-400">Errors:</span> <span className="text-white">{stats.errors}</span>
            <span className="text-gray-400">Zeit:</span> <span className="text-white">{stats.time.toFixed(1)}s</span>
          </div>
          <div className="flex gap-3">
            <button
              onClick={onReset}
              className="flex items-center gap-2 px-6 py-3 bg-white/10 text-white rounded-xl font-bold hover:bg-white/20 transition-colors"
            >
              Neu starten
            </button>
            {onRepeat && (
              <button
                onClick={onRepeat}
                className="flex items-center gap-2 px-6 py-3 bg-primary text-background rounded-xl font-bold hover:bg-primary/90 transition-colors"
              >
                Nächste Übung
              </button>
            )}
          </div>
        </div>
      )}

      {status === 'idle' && (
        <div className="absolute top-4 right-4 text-gray-500 text-sm animate-pulse">Start typing...</div>
      )}

      <div className={clsx('relative', status === 'finished' && 'pointer-events-none opacity-40')}>
        {children}
      </div>
    </div>
  );
};

export default PracticeShell;

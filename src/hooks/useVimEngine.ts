import { useState, useCallback } from 'react';

export type VimMode = 'NORMAL' | 'INSERT';

interface Cursor {
  row: number;
  col: number;
}

export const useVimEngine = (initialText: string[]) => {
  const [buffer, setBuffer] = useState(initialText);
  const [cursor, setCursor] = useState<Cursor>({ row: 0, col: 0 });
  const [mode, setMode] = useState<VimMode>('NORMAL');
  const [commandBuffer, setCommandBuffer] = useState('');

  const updateCursor = (newCursor: Partial<Cursor>) => {
    setCursor(prev => {
      const next = { ...prev, ...newCursor };
      // Bounds check
      if (next.row < 0) next.row = 0;
      if (next.row >= buffer.length) next.row = buffer.length - 1;
      
      const lineLen = buffer[next.row].length;
      // In normal mode, cursor is on char, so max index is len-1 (unless empty)
      // In insert mode, can be len (append)
      const maxCol = mode === 'INSERT' ? lineLen : Math.max(0, lineLen - 1);
      
      if (next.col < 0) next.col = 0;
      if (next.col > maxCol) next.col = maxCol;
      
      return next;
    });
  };

  const handleKey = useCallback((key: string) => {
    if (mode === 'INSERT') {
      if (key === 'Escape') {
        setMode('NORMAL');
        // Move cursor left if possible when exiting insert
        updateCursor({ col: Math.max(0, cursor.col - 1) });
        return;
      }
      if (key === 'Backspace') {
        setBuffer(prev => {
          const line = prev[cursor.row];
          if (cursor.col === 0) return prev; // No wrapping for now
          const newLine = line.slice(0, cursor.col - 1) + line.slice(cursor.col);
          const newBuffer = [...prev];
          newBuffer[cursor.row] = newLine;
          return newBuffer;
        });
        updateCursor({ col: cursor.col - 1 });
        return;
      }
      if (key.length === 1) {
        setBuffer(prev => {
          const line = prev[cursor.row];
          const newLine = line.slice(0, cursor.col) + key + line.slice(cursor.col);
          const newBuffer = [...prev];
          newBuffer[cursor.row] = newLine;
          return newBuffer;
        });
        updateCursor({ col: cursor.col + 1 });
      }
      return;
    }

    // NORMAL MODE
    if (key === 'i') {
      setMode('INSERT');
      return;
    }
    
    // Motions
    switch (key) {
      case 'h': updateCursor({ col: cursor.col - 1 }); break;
      case 'l': updateCursor({ col: cursor.col + 1 }); break;
      case 'j': updateCursor({ row: cursor.row + 1 }); break;
      case 'k': updateCursor({ row: cursor.row - 1 }); break;
      case '0': updateCursor({ col: 0 }); break;
      case '$': updateCursor({ col: 9999 }); break; // Clamped by updateCursor
      case 'x':
        setBuffer(prev => {
          const line = prev[cursor.row];
          if (line.length === 0) return prev;
          const newLine = line.slice(0, cursor.col) + line.slice(cursor.col + 1);
          const newBuffer = [...prev];
          newBuffer[cursor.row] = newLine;
          return newBuffer;
        });
        // Cursor might need adjustment if at end
        break;
    }
    
    // Word motions (simplified)
    if (key === 'w') {
      // Find next space
      const line = buffer[cursor.row];
      const nextSpace = line.indexOf(' ', cursor.col + 1);
      if (nextSpace !== -1) {
        updateCursor({ col: nextSpace + 1 });
      } else {
        // Go to next line
        updateCursor({ row: cursor.row + 1, col: 0 });
      }
    }
    
  }, [buffer, cursor, mode]);

  return {
    buffer,
    cursor,
    mode,
    handleKey
  };
};

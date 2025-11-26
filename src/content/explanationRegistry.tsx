import React from 'react';
import { TypingBasicsExplanation } from '../components/explanations/TypingBasicsExplanation';

export const ExplanationRegistry: Record<string, React.FC<{ onComplete: () => void }>> = {
  'TypingBasics': TypingBasicsExplanation,
};

export const getExplanationComponent = (key: string | undefined) => {
  if (!key) return null;
  return ExplanationRegistry[key] || null;
};

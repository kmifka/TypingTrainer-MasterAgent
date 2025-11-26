import React, { useEffect, useState } from 'react';
import VirtualKeyboard from '../VirtualKeyboard';
import { ArrowRight } from 'lucide-react';

export const TypingBasicsExplanation: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  
  // Demo animation sequence
  const [highlight, setHighlight] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (step === 1) {
      // Show left hand home row
      const sequence = ['a', 's', 'd', 'f'];
      let i = 0;
      const interval = setInterval(() => {
        setHighlight(sequence[i % sequence.length]);
        i++;
      }, 800);
      return () => clearInterval(interval);
    }
    if (step === 2) {
      // Show right hand home row
      const sequence = ['j', 'k', 'l', 'ö'];
      let i = 0;
      const interval = setInterval(() => {
        setHighlight(sequence[i % sequence.length]);
        i++;
      }, 800);
      return () => clearInterval(interval);
    }
    setHighlight(undefined);
  }, [step]);

  return (
    <div className="max-w-4xl mx-auto p-8 flex flex-col items-center gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold text-primary">Die Grundstellung</h1>
        <p className="text-xl text-gray-400 max-w-2xl">
          Das Fundament für blindes Schreiben ist die <span className="text-accent">Home Row</span>. 
          Von hier aus erreichen deine Finger alle anderen Tasten.
        </p>
      </div>

      <div className="w-full bg-black/20 border border-white/10 rounded-3xl p-8 min-h-[400px] flex flex-col items-center justify-center relative overflow-hidden">
        <VirtualKeyboard 
          visible={true} 
          highlightKey={highlight} 
          layout="QWERTZ" 
          showHands={true}
        />
        
        <div className="absolute top-6 left-6 flex flex-col gap-2">
           <div className={step === 0 ? "opacity-100" : "opacity-40"}>
             <span className="text-accent font-bold">01.</span> Hände entspannen
           </div>
           <div className={step === 1 ? "opacity-100 font-bold text-white" : "opacity-40"}>
             <span className="text-accent font-bold">02.</span> Linke Hand: A S D F
           </div>
           <div className={step === 2 ? "opacity-100 font-bold text-white" : "opacity-40"}>
             <span className="text-accent font-bold">03.</span> Rechte Hand: J K L Ö
           </div>
        </div>
      </div>

      <div className="flex gap-4 mt-4">
        {step > 0 && (
          <button 
            onClick={() => setStep(s => s - 1)}
            className="px-6 py-3 rounded-xl border border-white/10 text-gray-400 hover:bg-white/5"
          >
            Zurück
          </button>
        )}
        
        {step < 2 ? (
           <button 
            onClick={() => setStep(s => s + 1)}
            className="px-8 py-3 rounded-xl bg-white/10 text-white font-bold hover:bg-white/20 flex items-center gap-2"
          >
            Weiter <ArrowRight size={18} />
          </button>
        ) : (
          <button 
            onClick={onComplete}
            className="px-8 py-3 rounded-xl bg-primary text-background font-bold hover:bg-primary/90 flex items-center gap-2 shadow-lg shadow-primary/20"
          >
            Alles klar, los geht's! <ArrowRight size={18} />
          </button>
        )}
      </div>
    </div>
  );
};

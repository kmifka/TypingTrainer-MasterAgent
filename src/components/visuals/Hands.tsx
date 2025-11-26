import React from 'react';
import clsx from 'clsx';
import { Finger, fingerColors } from '../../utils/fingerMap';

interface HandsProps {
  activeFingers?: Finger | Finger[] | null;
  scale?: number;
  className?: string;
}

const HandPath = ({
  d,
  finger,
  activeFingers,
  className,
}: {
  d: string;
  finger: Finger;
  activeFingers?: Finger[];
  className?: string;
}) => {
  const isActive = activeFingers?.includes(finger);
  const baseColor = fingerColors[finger].replace('/70', ''); 
  
  const colorClass = isActive 
    ? fingerColors[finger].replace('bg-', 'text-').replace('/70', '') 
    : 'text-gray-700';

  return (
    <path
      d={d}
      className={clsx(
        'transition-all duration-200 ease-out stroke-2',
        isActive ? 'stroke-white opacity-100' : 'stroke-gray-600 opacity-80',
        colorClass, 
        className
      )}
      fill="currentColor"
    />
  );
};

export const Hands: React.FC<HandsProps> = ({ activeFingers, scale = 1, className }) => {
  const activeList = Array.isArray(activeFingers) 
    ? activeFingers 
    : (activeFingers ? [activeFingers] : []);

  return (
    <div className={clsx("flex justify-center gap-12 pointer-events-none select-none", className)} style={{ transform: `scale(${scale})` }}>
      {/* Left Hand */}
      <svg width="200" height="200" viewBox="0 0 200 200" className="overflow-visible">
        {/* Wrist/Palm Base */}
        <path d="M60,180 Q100,200 140,180 L140,140 Q100,120 60,140 Z" className="text-gray-800" fill="currentColor" />
        
        {/* Fingers - approximated logic for stylized look */}
        
        {/* Left Pinky */}
        <HandPath
          finger="LPinky"
          activeFingers={activeList}
          d="M40,150 L30,90 Q30,80 40,80 L50,80 Q60,80 60,90 L70,145 Z"
        />
        {/* Left Ring */}
        <HandPath
          finger="LRing"
          activeFingers={activeList}
          d="M70,145 L65,70 Q65,60 75,60 L85,60 Q95,60 95,70 L100,140 Z"
        />
        {/* Left Middle */}
        <HandPath
          finger="LMiddle"
          activeFingers={activeList}
          d="M100,140 L95,50 Q95,40 105,40 L115,40 Q125,40 125,50 L130,140 Z"
        />
        {/* Left Index */}
        <HandPath
          finger="LIndex"
          activeFingers={activeList}
          d="M130,140 L130,60 Q130,50 140,50 L150,50 Q160,50 160,60 L160,145 Z"
        />
        {/* Left Thumb */}
        <HandPath
          finger="Thumb"
          activeFingers={activeList}
          d="M160,145 L190,110 Q200,110 200,120 L190,160 Z" 
        />
      </svg>

      {/* Right Hand */}
      <svg width="200" height="200" viewBox="0 0 200 200" className="overflow-visible">
         {/* Wrist/Palm Base */}
         <path d="M60,180 Q100,200 140,180 L140,140 Q100,120 60,140 Z" className="text-gray-800" fill="currentColor" transform="scale(-1, 1) translate(-200, 0)" />

        {/* Right Thumb */}
        <HandPath
          finger="Thumb"
          activeFingers={activeList}
          d="M40,145 L10,110 Q0,110 0,120 L10,160 Z"
        />
        {/* Right Index */}
        <HandPath
          finger="RIndex"
          activeFingers={activeList}
          d="M40,145 L40,60 Q40,50 50,50 L60,50 Q70,50 70,60 L70,140 Z"
        />
        {/* Right Middle */}
        <HandPath
          finger="RMiddle"
          activeFingers={activeList}
          d="M70,140 L75,50 Q75,40 85,40 L95,40 Q105,40 105,50 L100,140 Z"
        />
        {/* Right Ring */}
        <HandPath
          finger="RRing"
          activeFingers={activeList}
          d="M100,140 L105,70 Q105,60 115,60 L125,60 Q135,60 135,70 L130,145 Z"
        />
        {/* Right Pinky */}
        <HandPath
          finger="RPinky"
          activeFingers={activeList}
          d="M130,145 L140,90 Q140,80 150,80 L160,80 Q170,80 170,90 L160,150 Z"
        />
      </svg>
    </div>
  );
};

export default Hands;

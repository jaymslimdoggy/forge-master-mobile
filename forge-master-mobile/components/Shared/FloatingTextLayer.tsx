
import React from 'react';

export interface FloatingText {
  id: number;
  text: string;
  type: 'damage' | 'heal' | 'exp' | 'score' | 'score_crit' | 'durability_loss' | 'player_damage';
  x: number;
  y: number;
}

interface FloatingTextLayerProps {
  texts: FloatingText[];
}

export const FloatingTextLayer: React.FC<FloatingTextLayerProps> = ({ texts }) => {
  return (
    <div className="absolute inset-0 pointer-events-none z-[200] flex items-center justify-center overflow-hidden">
      {texts.map(ft => (
        <div 
           key={ft.id} 
           className={`absolute font-extrabold animate-floatUp pointer-events-none text-stroke whitespace-nowrap transition-transform ${
             ft.type === 'damage' ? 'text-yellow-400 text-2xl' :  
             ft.type === 'player_damage' ? 'text-red-600 text-2xl' :
             ft.type === 'durability_loss' ? 'text-red-500 text-xl' : 
             ft.type === 'heal' ? 'text-green-500 text-xl' : 
             ft.type === 'score' ? 'text-yellow-400 text-2xl drop-shadow-[0_0_5px_gold]' :
             ft.type === 'score_crit' ? 'text-amber-300 text-4xl drop-shadow-[0_0_10px_orange] z-50' : 
             'text-blue-400 text-xl'
           }`}
           style={{ 
             // Adjusted Y offset logic to push text slightly higher/wider to avoid center screen occlusion
             transform: `translate(${ft.x}px, ${ft.y - 40}px)`, 
             '--tw-translate-x': `${ft.x}px`,
             '--tw-translate-y': `${ft.y - 40}px`,
           } as React.CSSProperties}
        >
           {ft.text}
        </div>
      ))}
    </div>
  );
};

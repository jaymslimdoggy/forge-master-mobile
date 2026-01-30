
import React from 'react';
import { Equipment, Material, Quality } from '../../types';

interface ItemDetailModalProps {
  item: Equipment | Material;
  onClose: () => void;
  onAction?: () => void;
  actionLabel?: string;
  isForgeResult?: boolean;
  onSecondaryAction?: () => void;
  secondaryActionLabel?: string;
}

export const ItemDetailModal: React.FC<ItemDetailModalProps> = ({ item, onClose, onAction, actionLabel = "关闭", isForgeResult = false, onSecondaryAction, secondaryActionLabel }) => {
  // Guard type check
  const isEquipment = (i: any): i is Equipment => 'stats' in i;
  
  const durabilityRatio = isEquipment(item) ? item.currentDurability / item.maxDurability : 1;
  const price = isEquipment(item) ? item.value : item.price;
  
  return (
    <div className="fixed inset-0 bg-black/90 z-[160] flex items-center justify-center p-6 animate-fadeIn backdrop-blur-sm" onClick={onClose}>
      <div className="bg-zinc-800 border-2 border-zinc-600 rounded-3xl p-6 max-w-sm w-full shadow-[0_0_60px_rgba(0,0,0,0.5)] text-center relative overflow-hidden flex flex-col gap-4 max-h-[85vh]" onClick={e => e.stopPropagation()}>
        <div className={`absolute top-0 left-0 w-full h-2 opacity-50 bg-gradient-to-r from-transparent via-${item.quality === Quality.Rare ? 'yellow-500' : item.quality === Quality.Refined ? 'green-500' : 'zinc-500'} to-transparent`}></div>
        <h2 className="text-xl font-black mb-0 text-white italic tracking-widest uppercase drop-shadow-md shrink-0">
            {isForgeResult ? '神兵降世' : isEquipment(item) ? '装备详情' : '材料详情'}
        </h2>
        
        <div className="shrink-0 mb-2">
            <div className={`text-3xl font-black mb-3 quality-${item.quality} drop-shadow-lg break-words px-2`}>{item.name}</div>
            <div className="flex justify-center gap-2 mb-3">
                {isEquipment(item) ? (
                    <>
                        <span className={`text-xs px-3 py-1 rounded border font-bold ${item.type === 'WEAPON' ? 'text-red-400 border-red-900/50 bg-red-950/30' : 'text-blue-400 border-blue-900/50 bg-blue-950/30'}`}>{item.type === 'WEAPON' ? '武器' : '防具'}</span>
                        <div className="inline-block bg-zinc-900/80 px-3 py-1 rounded-full border border-zinc-700">
                            <span className="text-zinc-300 text-xs font-bold mr-2">评分</span>
                            <span className="text-yellow-400 font-mono text-lg font-black">{item.score || '???'}</span>
                        </div>
                    </>
                ) : (
                    <span className="text-xs px-3 py-1 rounded border font-bold text-zinc-400 border-zinc-700 bg-zinc-900/50">锻造材料</span>
                )}
            </div>
            
            {isEquipment(item) && (
                <>
                    <div className="w-full bg-zinc-900 h-2 rounded-full border border-zinc-700 overflow-hidden relative">
                        <div className={`h-full ${durabilityRatio < 0.3 ? 'bg-red-500' : 'bg-blue-400'}`} style={{width: `${durabilityRatio * 100}%`}}></div>
                    </div>
                    <div className="text-[10px] text-zinc-500 mt-1 font-mono">{item.currentDurability} / {item.maxDurability} 耐久</div>
                </>
            )}
        </div>

        <div className="bg-zinc-900/80 rounded-2xl p-4 border border-zinc-700/80 shadow-inner flex-1 overflow-y-auto scrollbar-thin text-left">
            {isEquipment(item) ? (
                <div className="space-y-3">
                    {item.stats.map((s, i) => (
                        <div key={i} className="flex justify-between items-center border-b border-zinc-800 pb-2 last:border-0 last:pb-0">
                        <span className="text-zinc-400 font-bold text-sm uppercase">{s.label}</span>
                        <span className="text-xl font-black text-white">+{s.value}{s.suffix}</span>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="space-y-4">
                    <div>
                        <div className="text-[10px] font-bold text-zinc-500 uppercase mb-1">效果</div>
                        <div className="text-zinc-200 text-sm font-bold">
                             {item.effectType === 'DURABILITY' && <span className="text-blue-400">耐久上限 +{item.effectValue}</span>}
                             {item.effectType === 'COST_REDUCTION' && <span className="text-green-400">耐久消耗 -{Math.round(item.effectValue*100)}%</span>}
                             {item.effectType === 'SCORE_MULT' && <span className="text-yellow-400">品质倍率 +{Math.round(item.effectValue*100)}%</span>}
                             {item.effectType.startsWith('SPECIAL') && <span className="text-purple-400">{item.description}</span>}
                             {item.effectType === 'NONE' && <span className="text-zinc-400 italic">无锻造特效</span>}
                        </div>
                    </div>
                    <div>
                        <div className="text-[10px] font-bold text-zinc-500 uppercase mb-1">描述</div>
                        <p className="text-zinc-400 text-xs leading-relaxed italic">"{item.description}"</p>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-zinc-800">
                         <div className="text-[10px] font-bold text-zinc-500 uppercase">基础价值</div>
                         <div className="text-yellow-500 font-mono font-black">{price} G</div>
                    </div>
                </div>
            )}
        </div>
        
        <div className="flex flex-col gap-2 shrink-0 mt-auto">
            <button 
                onClick={() => { if(onAction) onAction(); onClose(); }} 
                className={`w-full py-3 bg-zinc-700 hover:bg-zinc-600 text-white font-black rounded-xl transition shadow-lg tracking-widest uppercase transform active:scale-95 text-base`}
            >
                {isForgeResult ? '收下' : actionLabel}
            </button>
            
            {onSecondaryAction && (
                <button 
                    onClick={() => { onSecondaryAction(); onClose(); }}
                    className="w-full py-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-red-500 font-black rounded-xl transition shadow-lg tracking-widest uppercase transform active:scale-95 text-sm"
                >
                    {secondaryActionLabel}
                </button>
            )}
        </div>
      </div>
    </div>
  );
};

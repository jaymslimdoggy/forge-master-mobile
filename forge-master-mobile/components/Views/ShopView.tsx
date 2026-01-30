
import React from 'react';
import { Player, Quality, Equipment, Material } from '../../types';
import { MATERIALS } from '../../constants';

interface ShopViewProps {
  player: Player;
  groupedMaterials?: { mat: Material, count: number, instances: Material[] }[]; // Passed from App
  onBuyMaterial: (mat: Material, slotIndex?: number) => void;
  onSellItem: (item: Equipment) => void;
  onSellMaterial?: (mat: Material) => void;
}

export const ShopView: React.FC<ShopViewProps> = ({ player, groupedMaterials = [], onBuyMaterial, onSellItem, onSellMaterial }) => {
  const getMaterialUnlockLevel = (quality: Quality) => {
    if (quality === Quality.Common) return 1;
    if (quality === Quality.Refined) return 2;
    if (quality === Quality.Rare) return 3;
    return 1;
  };

  const isDiscount = player.persistentBuffs.shopDiscount;

  const renderMaterialCard = (mat: Material, isLocked: boolean, unlockLevel: number, isLimited: boolean = false, isSoldOut: boolean = false, slotIndex: number = -1) => {
      const price = isDiscount ? Math.floor(mat.price * 0.5) : mat.price;
      
      return (
        <div key={isLimited ? `limited-${slotIndex}` : mat.id} className={`bg-zinc-900 p-3 rounded-xl border flex flex-col items-center text-center shadow-lg relative overflow-hidden group ${isLocked || isSoldOut ? 'border-zinc-800 opacity-70 grayscale' : 'border-zinc-800'}`}>
            <div className={`absolute top-0 left-0 w-1.5 quality-${mat.quality} bg-current opacity-80`}></div>
            {isLimited && <div className="absolute top-2 right-2 text-purple-500 text-[10px] font-black uppercase border border-purple-500/30 px-1.5 py-0.5 rounded bg-purple-900/20">限购</div>}
            {isSoldOut && <div className="absolute inset-0 bg-black/80 z-20 flex items-center justify-center"><span className="text-red-500 font-black text-xl -rotate-12 border-4 border-red-500 px-2 py-1 rounded-xl">售罄</span></div>}
            
            <div className="flex flex-col items-center mb-3 w-full flex-1 justify-center">
                <div className={`w-12 h-12 rounded-xl bg-black/40 flex items-center justify-center text-2xl quality-${mat.quality} mb-2 border border-zinc-800/50`}>{isLocked ? <i className="fas fa-lock text-zinc-600"></i> : <i className={`fas ${mat.isDungeonOnly ? 'fa-gem' : 'fa-cube'}`}></i>}</div>
                <div className={`font-black text-sm quality-${mat.quality} truncate w-full`}>{mat.name}</div>
                <div className="text-[10px] text-zinc-400 font-bold mt-1 bg-zinc-800/80 px-1 py-0.5 rounded border border-zinc-700/50 flex items-center justify-center gap-1 w-full h-auto min-h-[1.5rem] leading-tight break-words whitespace-normal text-center">
                    {mat.effectType === 'DURABILITY' && <i className="fas fa-shield-alt text-zinc-400"></i>}
                    {mat.effectType === 'COST_REDUCTION' && <i className="fas fa-feather text-blue-400"></i>}
                    {mat.effectType === 'SCORE_MULT' && <i className="fas fa-star text-yellow-500"></i>}
                    <span>{mat.effectType === 'COST_REDUCTION' ? `消耗 -${Math.round(mat.effectValue*100)}%` : mat.description}</span>
                </div>
            </div>
            {isLocked ? (
                <button disabled className="w-full py-2 bg-zinc-800 text-zinc-500 font-bold rounded-lg border border-zinc-700 text-xs flex items-center justify-center gap-2 mt-auto"><i className="fas fa-lock"></i><span>LV.{unlockLevel}</span></button>
            ) : (
                <button onClick={() => onBuyMaterial(mat, slotIndex)} disabled={isSoldOut} className={`w-full py-2 ${isLimited ? 'bg-purple-900/20 border-purple-500/30 text-purple-300 hover:bg-purple-900/40' : 'bg-zinc-800 hover:bg-zinc-700 text-yellow-500 border-zinc-700'} font-bold rounded-lg border text-sm transition active:scale-95 flex items-center justify-center gap-2 mt-auto shadow-md disabled:opacity-50 disabled:grayscale relative`}>
                    {isDiscount && !isSoldOut && !isLimited && <div className="absolute -top-2 -right-2 bg-red-600 text-white text-[8px] font-black px-1 py-0.5 rounded-full animate-bounce">-50%</div>}
                    <i className="fas fa-coins text-xs"></i><span>{price}</span>
                </button>
            )}
        </div>
      );
  };

  const commonBaseMats = MATERIALS.filter(m => m.quality === Quality.Common && !m.isDungeonOnly && !m.isRareBase).slice(0, 3);
  const refinedBaseMats = MATERIALS.filter(m => m.quality === Quality.Refined && !m.isDungeonOnly && !m.isRareBase).slice(0, 3);

  const restockProgress = player.itemsSoldSinceRestock;
  const restockTarget = 10;
  const isBlackMarketUnlocked = player.level >= 3;

  return (
     <div className="space-y-4 animate-fadeIn overflow-y-auto h-full p-4 scrollbar-thin pb-24">
     
     {isDiscount && (
         <div className="bg-yellow-500 text-black font-black text-center py-2 rounded-xl animate-pulse text-sm">
             <i className="fas fa-tags mr-2"></i> 女神眷顾：下次购买半价！
         </div>
     )}

     <div className="bg-zinc-800 p-4 rounded-2xl border border-zinc-700">
      <h2 className="text-xl mb-3 font-black flex items-center text-zinc-200 uppercase tracking-widest"><i className="fas fa-shopping-cart mr-2 text-green-500"></i> 基础供应</h2>
      
      {/* 2 Cols for mobile */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-2">
          {commonBaseMats.map(mat => renderMaterialCard(mat, player.level < 1, 1))}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {refinedBaseMats.map(mat => renderMaterialCard(mat, player.level < 2, 2))}
      </div>
     </div>

     {/* Black Market */}
     <div className={`bg-zinc-950 p-4 rounded-2xl border ${isBlackMarketUnlocked ? 'border-purple-900/30' : 'border-zinc-800'} relative overflow-hidden`}>
         {!isBlackMarketUnlocked && (
             <div className="absolute inset-0 bg-zinc-950/80 z-20 flex flex-col items-center justify-center backdrop-blur-sm border-2 border-dashed border-zinc-800 rounded-2xl">
                 <i className="fas fa-lock text-4xl text-zinc-600 mb-2"></i>
                 <div className="text-lg font-black text-zinc-500 uppercase tracking-widest">黑市 (LV.3 解锁)</div>
             </div>
         )}
         
         <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20 pointer-events-none"></div>
         <div className="flex justify-between items-end mb-3 relative z-10">
             <h2 className="text-xl font-black text-purple-400 uppercase tracking-widest flex items-center"><i className="fas fa-mask mr-2"></i> 黑市</h2>
             <div className="text-[10px] font-bold text-zinc-500 bg-zinc-900 px-2 py-1 rounded-full border border-zinc-800">
                 进度: <span className={`${restockProgress >= restockTarget ? 'text-green-500' : 'text-orange-500'}`}>{restockProgress}</span>/{restockTarget}
             </div>
         </div>
         
         <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 relative z-10">
             {player.shopSlots && player.shopSlots.length > 0 ? player.shopSlots.map((slot, idx) => (
                 renderMaterialCard(slot.item, false, 0, true, slot.soldOut, idx)
             )) : <div className="col-span-2 text-center text-zinc-600 py-4">黑市暂时关闭...</div>}
         </div>
     </div>

     {/* SELL MATERIALS */}
     <div className="bg-zinc-800 p-4 rounded-2xl border border-zinc-700">
         <h3 className="text-base font-black mb-3 text-zinc-300 uppercase tracking-widest flex items-center"><i className="fas fa-cubes mr-2"></i> 出售材料</h3>
         <div className="grid grid-cols-3 gap-2">
             {groupedMaterials.length > 0 ? groupedMaterials.map(({mat, count}) => (
                 <div key={`${mat.name}_${mat.quality}`} className="bg-zinc-900 border border-zinc-700 rounded-xl p-2 flex flex-col items-center justify-between relative group shadow-sm hover:border-zinc-500 transition">
                     <div className="absolute top-1 right-1 bg-zinc-800 text-[10px] font-mono font-black px-1.5 rounded text-white border border-zinc-600 z-10">x{count}</div>
                     <div className="flex flex-col items-center w-full">
                         <div className={`text-2xl mb-1 quality-${mat.quality}`}><i className={`fas ${mat.isDungeonOnly ? 'fa-gem' : 'fa-cube'}`}></i></div>
                         <div className={`text-[10px] font-black quality-${mat.quality} truncate w-full text-center leading-tight`}>{mat.name}</div>
                     </div>
                     <button 
                        onClick={() => onSellMaterial && onSellMaterial(mat)} 
                        className="w-full mt-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-red-400 border border-zinc-700 hover:border-red-500/30 text-[10px] font-bold rounded-lg transition"
                     >
                         卖 {Math.floor(mat.price * 0.5)} G
                     </button>
                 </div>
             )) : <div className="col-span-3 text-center text-zinc-600 italic text-sm py-4">暂无材料...</div>}
         </div>
     </div>

     <div className="bg-zinc-800 p-4 rounded-2xl border border-zinc-700">
      <h3 className="text-base font-black mb-3 text-zinc-300 uppercase tracking-widest"><i className="fas fa-khanda mr-2"></i> 出售成品</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {player.inventory.map(item => {
           const isEquipped = player.equippedWeapon?.id === item.id || player.equippedArmor?.id === item.id;
           return (
            <div key={item.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex flex-col justify-between relative group shadow-lg">
                {isEquipped && <div className="absolute top-2 right-2 bg-green-600 text-white text-[10px] px-2 py-0.5 rounded font-bold shadow z-10">已装备</div>}
                <div><div className="flex justify-between items-start mb-2"><div className="flex items-center gap-3 overflow-hidden w-full"><div className={`w-10 h-10 rounded-lg bg-black/40 flex items-center justify-center border border-zinc-800 shrink-0 quality-${item.quality}`}><i className={`fas ${item.type === 'WEAPON' ? 'fa-khanda' : 'fa-shield-alt'} text-xl`}></i></div><div className="min-w-0 flex-1"><div className={`font-bold text-sm quality-${item.quality} truncate`}>{item.name}</div><div className={`text-[10px] font-bold ${item.type === 'WEAPON' ? 'text-red-400' : 'text-blue-400'}`}>{item.type === 'WEAPON' ? '武器' : '防具'}</div></div></div></div><div className="bg-black/20 rounded-lg p-2 mb-2 space-y-1 border border-zinc-800/50">{item.stats.map((s:any, i:number) => <div key={i} className="flex justify-between text-xs"><span className="text-zinc-300 font-bold">{s.label}</span><span className="text-zinc-200 font-bold">+{s.value}{s.suffix}</span></div>)}</div></div>
                <button onClick={() => onSellItem(item)} disabled={isEquipped} className={`w-full py-2 text-sm font-bold rounded-lg border transition ${isEquipped ? 'opacity-30 cursor-not-allowed border-transparent bg-zinc-900 text-zinc-500' : 'bg-zinc-800 hover:bg-zinc-700 text-red-500 border-zinc-700 hover:border-red-500/50'}`}>出售 {item.value} G</button>
            </div>
           )
        })}
      </div>
     </div>
  </div>
  );
};

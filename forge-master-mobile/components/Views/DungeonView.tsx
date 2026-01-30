
import React, { useRef, useEffect, useState } from 'react';
import { Player, DungeonState, BlessingTier, Blessing, Material, Equipment } from '../../types';
import { DUNGEON_CONFIG } from '../../constants';
import { FloatingText, FloatingTextLayer } from '../Shared/FloatingTextLayer';
import { ItemDetailModal } from '../Shared/ItemDetailModal';

interface DungeonViewProps {
  player: Player;
  dungeon: DungeonState | null;
  isPrepMode: boolean;
  prepSupplies: number;
  prepBlessing: Blessing | null;
  selectedStartFloor: number;
  floatingTexts: FloatingText[];
  supplyLogic: { maxSupplies: number, freeSupplies: number, supplyUnitCost: number }; 
  onOpenPrep: () => void;
  onClosePrep: () => void;
  onSetPrepSupplies: (v: number) => void;
  onPurchaseBlessing: (t: BlessingTier) => void;
  onPrevFloor: () => void;
  onNextFloor: () => void;
  onLaunchDungeon: () => void;
  onRepairItem: (type: 'WEAPON' | 'ARMOR') => void;
  onRepairAll: () => void;
  onProceedDungeon: () => void;
  onWithdraw: () => void;
  onStartBattle: () => void;
  onHandleDeath: () => void;
}

export const DungeonView: React.FC<DungeonViewProps> = ({
  player,
  dungeon,
  isPrepMode,
  prepSupplies,
  prepBlessing,
  selectedStartFloor,
  floatingTexts,
  supplyLogic, 
  onOpenPrep,
  onClosePrep,
  onSetPrepSupplies,
  onPurchaseBlessing,
  onPrevFloor,
  onNextFloor,
  onLaunchDungeon,
  onRepairItem,
  onRepairAll,
  onProceedDungeon,
  onWithdraw,
  onStartBattle,
  onHandleDeath
}) => {
    const dungeonLogRef = useRef<HTMLDivElement>(null);
    const [showLootModal, setShowLootModal] = useState(false);
    const [showBuffModal, setShowBuffModal] = useState(false);
    const [inspectedItem, setInspectedItem] = useState<Material | Equipment | null>(null);

    useEffect(() => {
        if (dungeonLogRef.current) {
            dungeonLogRef.current.scrollTop = 0; 
        }
    }, [dungeon?.log]);

    const currentFloorIndex = player.unlockedFloors.indexOf(selectedStartFloor);
    const currentSupplyCost = Math.max(0, prepSupplies - supplyLogic.freeSupplies) * supplyLogic.supplyUnitCost;
    
    // Calculate Total Prep Cost
    const portalCost = selectedStartFloor === 1 ? 0 : selectedStartFloor * 10;
    const blessingCost = prepBlessing ? [0, 200, 800, 2000][prepBlessing.tier] : 0;
    const totalPrepCost = portalCost + currentSupplyCost + blessingCost;
    const canAfford = player.gold >= totalPrepCost;

    const rareChanceBonus = dungeon ? Math.min(1.0, dungeon.depth / 30.0) : 0;
    const dropRateBonus = Math.floor(rareChanceBonus * 100) + (dungeon?.dungeonBuffs.rareDropBoost ? 50 : 0);

    const getDeathTaunt = () => {
        const desc = dungeon?.lastEventResult?.desc;
        if (!desc) return { title: '战斗失败', quote: '...' };
        const parts = desc.split(' - ');
        return {
            title: parts[0] || '战斗失败',
            quote: parts[1] || '...'
        };
    };

    // Helper to count active effects for the buff button
    const activeEffectCount = dungeon ? (
        (dungeon.blessing ? 1 : 0) + 
        (dungeon.dungeonBuffs.rareDropBoost ? 1 : 0) + 
        (dungeon.dungeonBuffs.deathProtection ? 1 : 0) +
        (dungeon.starvationDebuff ? 1 : 0) + 
        (dungeon.injuredDebuff ? 1 : 0)
    ) : 0;

    if (!dungeon) {
        return (
             <div className="h-full flex flex-col items-center justify-center animate-fadeIn bg-zinc-950 p-6 rounded-none relative overflow-hidden">
                 <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')] opacity-30"></div>
                 <div className="absolute inset-0 bg-gradient-to-b from-red-950/20 to-black/80 pointer-events-none"></div>
                 
                 {!isPrepMode ? (
                     <div className="z-10 text-center w-full flex flex-col h-full">
                         <div className="mt-12 mb-auto flex flex-col items-center">
                             <i className="fas fa-dungeon text-8xl text-red-800 mb-6 block animate-pulse drop-shadow-[0_0_15px_rgba(220,38,38,0.5)]"></i>
                             <h2 className="text-5xl font-black text-red-600 mb-2 uppercase tracking-widest drop-shadow-lg">深渊远征</h2>
                             <div className="text-zinc-500 font-bold uppercase tracking-wider">High Risk · High Reward</div>
                         </div>
                         
                         <div className="grid grid-cols-2 gap-4 mb-8 w-full">
                             <div className="bg-zinc-900/80 border border-green-900/50 p-4 rounded-xl backdrop-blur-sm text-left">
                                 <h3 className="text-green-500 font-bold uppercase text-sm mb-2"><i className="fas fa-gem mr-1"></i> 丰厚收益</h3>
                                 <ul className="text-zinc-400 text-xs space-y-1">
                                     <li>• 稀有锻造材料</li>
                                     <li>• 大量金币与经验</li>
                                     <li>• 解锁更深层传送门</li>
                                 </ul>
                             </div>
                             <div className="bg-zinc-900/80 border border-red-900/50 p-4 rounded-xl backdrop-blur-sm text-left">
                                 <h3 className="text-red-500 font-bold uppercase text-sm mb-2"><i className="fas fa-skull mr-1"></i> 死亡惩罚</h3>
                                 <ul className="text-zinc-400 text-xs space-y-1">
                                     <li>• 失去背包内战利品</li>
                                     <li>• 装备耐久大幅损耗</li>
                                     <li>• 需时刻注意补给</li>
                                 </ul>
                             </div>
                         </div>
                         
                         <button onClick={onOpenPrep} className="mb-12 w-full py-6 bg-gradient-to-r from-red-800 to-red-600 hover:from-red-700 hover:to-red-500 text-white font-black rounded-2xl text-3xl shadow-[0_0_40px_rgba(220,38,38,0.4)] transition transform active:scale-95 uppercase tracking-widest flex items-center justify-center gap-4 group shrink-0">
                             <span className="group-hover:translate-x-1 transition-transform">前往整备</span>
                             <i className="fas fa-arrow-right group-hover:translate-x-1 transition-transform"></i>
                         </button>
                     </div>
                 ) : (
                     <div className="fixed inset-0 z-[100] bg-zinc-900 flex flex-col animate-slideUp">
                         <div className="p-4 border-b border-zinc-700 flex justify-between items-center bg-zinc-900 pt-[calc(env(safe-area-inset-top)+1rem)] shrink-0 shadow-lg z-10">
                             <div>
                                <h2 className="text-xl font-black text-white uppercase tracking-widest"><i className="fas fa-clipboard-list mr-2"></i> 行前整备</h2>
                                <div className={`text-xs font-mono font-bold mt-1 ${canAfford ? 'text-yellow-500' : 'text-red-500 animate-pulse'}`}>
                                    持有: {player.gold} G
                                </div>
                             </div>
                             <button onClick={onClosePrep} className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-600 text-zinc-400 hover:text-white flex items-center justify-center"><i className="fas fa-times"></i></button>
                         </div>
                         
                         <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-40">
                             {/* Floor Selection */}
                             <div className="bg-zinc-800 rounded-xl p-4 border border-zinc-700">
                                 <label className="text-xs font-bold text-zinc-500 uppercase mb-2 block">选择入口</label>
                                 <div className="flex items-center justify-between gap-2">
                                     <button onClick={onPrevFloor} disabled={currentFloorIndex <= 0} className="w-10 h-10 rounded-lg bg-zinc-900 text-zinc-400 hover:text-white disabled:opacity-30 border border-zinc-600 flex items-center justify-center"><i className="fas fa-chevron-left"></i></button>
                                     <div className="text-center"><div className="text-2xl font-black text-white">第 {selectedStartFloor} 层</div><div className="text-xs text-red-400 font-bold mt-1">入场费: {selectedStartFloor === 1 ? 0 : selectedStartFloor * 10} G</div></div>
                                     <button onClick={onNextFloor} disabled={currentFloorIndex >= player.unlockedFloors.length - 1} className="w-10 h-10 rounded-lg bg-zinc-900 text-zinc-400 hover:text-white disabled:opacity-30 border border-zinc-600 flex items-center justify-center"><i className="fas fa-chevron-right"></i></button>
                                 </div>
                             </div>

                             {/* Repair Station */}
                             <div className="bg-zinc-800 rounded-xl p-4 border border-zinc-700">
                                 <div className="flex justify-between items-center mb-2"><div className="text-base font-black text-white"><i className="fas fa-hammer text-blue-400 mr-2"></i>装备维护</div></div>
                                 <div className="grid grid-cols-2 gap-2 mb-2">
                                     {/* Weapon Repair */}
                                     <div className="bg-zinc-900 p-2 rounded-lg border border-zinc-700 flex flex-col">
                                         <div className="text-[10px] text-zinc-500 mb-1">武器</div>
                                         {player.equippedWeapon ? (
                                             <>
                                                <div className="text-white font-bold text-sm">{player.equippedWeapon.currentDurability}/{player.equippedWeapon.maxDurability}</div>
                                                <div className="text-[10px] text-orange-400 mt-1">费用: {(player.equippedWeapon.maxDurability - player.equippedWeapon.currentDurability) * DUNGEON_CONFIG.REPAIR_COST_PER_POINT} G</div>
                                                <button onClick={() => onRepairItem('WEAPON')} disabled={player.equippedWeapon.currentDurability >= player.equippedWeapon.maxDurability} className="mt-1 text-[10px] bg-blue-900/50 text-blue-300 py-1 rounded disabled:opacity-30">修复</button>
                                             </>
                                         ) : <div className="text-zinc-600 italic text-xs">未装备</div>}
                                     </div>
                                     {/* Armor Repair */}
                                     <div className="bg-zinc-900 p-2 rounded-lg border border-zinc-700 flex flex-col">
                                         <div className="text-[10px] text-zinc-500 mb-1">防具</div>
                                         {player.equippedArmor ? (
                                             <>
                                                <div className="text-white font-bold text-sm">{player.equippedArmor.currentDurability}/{player.equippedArmor.maxDurability}</div>
                                                <div className="text-[10px] text-orange-400 mt-1">费用: {(player.equippedArmor.maxDurability - player.equippedArmor.currentDurability) * DUNGEON_CONFIG.REPAIR_COST_PER_POINT} G</div>
                                                <button onClick={() => onRepairItem('ARMOR')} disabled={player.equippedArmor.currentDurability >= player.equippedArmor.maxDurability} className="mt-1 text-[10px] bg-blue-900/50 text-blue-300 py-1 rounded disabled:opacity-30">修复</button>
                                             </>
                                         ) : <div className="text-zinc-600 italic text-xs">未装备</div>}
                                     </div>
                                 </div>
                                 <button onClick={onRepairAll} className="w-full py-2 bg-zinc-700 hover:bg-zinc-600 border border-zinc-500 text-zinc-300 rounded-lg font-bold transition text-sm">一键全修</button>
                             </div>

                             {/* Supplies */}
                             <div className="bg-zinc-800 rounded-xl p-4 border border-zinc-700">
                                 <div className="flex justify-between items-center mb-2"><div className="text-base font-black text-white"><i className="fas fa-bread-slice text-orange-400 mr-2"></i>行军补给</div><div className="text-orange-400 font-mono font-bold text-sm">{supplyLogic.supplyUnitCost}G/份</div></div>
                                 <div className="flex items-center gap-2 bg-zinc-900 p-2 rounded-lg border border-zinc-700 mb-2">
                                     <input type="range" min="0" max={supplyLogic.maxSupplies} value={prepSupplies} onChange={e => onSetPrepSupplies(Number(e.target.value))} className="flex-1 accent-orange-500 h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer"/>
                                     <div className="w-10 text-center font-black text-xl text-yellow-500">{prepSupplies}</div>
                                 </div>
                                 <div className="flex justify-between items-center">
                                     <div className="text-xs text-zinc-400 text-right font-bold ml-auto">花费: <span className="text-yellow-500 font-black">{currentSupplyCost}</span> G</div>
                                 </div>
                             </div>

                             {/* Blessings */}
                             <div className="bg-zinc-800 rounded-xl p-4 border border-zinc-700">
                                 <div className="text-base font-black text-white mb-2"><i className="fas fa-pray text-purple-400 mr-2"></i>女神祝福</div>
                                 <div className="grid grid-cols-3 gap-2">
                                     {[1, 2, 3].map(tier => (
                                         <button key={tier} onClick={() => onPurchaseBlessing(tier as BlessingTier)} disabled={false} className={`p-2 rounded-lg border flex flex-col items-center gap-1 transition relative overflow-hidden ${prepBlessing?.tier === tier ? 'bg-purple-900/50 border-purple-400' : 'bg-zinc-900 border-zinc-600 hover:border-zinc-500'}`}>
                                             {prepBlessing?.tier === tier && <div className="absolute top-0 right-0 bg-purple-500 text-white text-[8px] px-1 rounded-bl font-bold">已选</div>}
                                             <div className="text-xs font-bold text-zinc-300">{tier === 1 ? '初级' : tier === 2 ? '中级' : '高级'}</div>
                                             <div className="text-sm font-black text-yellow-500">{[0, 200, 800, 2000][tier]}G</div>
                                         </button>
                                     ))}
                                 </div>
                             </div>
                         </div>

                         {/* Sticky Footer */}
                         <div className="p-4 border-t border-zinc-700 bg-zinc-900 flex justify-between items-center shrink-0 z-50 shadow-[0_-5px_20px_rgba(0,0,0,0.5)] pb-[calc(env(safe-area-inset-bottom)+1rem)]">
                             <div className="text-left">
                                 <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">预计总花费</div>
                                 <div className={`text-2xl font-black ${canAfford ? 'text-yellow-500' : 'text-red-500 animate-pulse'}`}>
                                     {totalPrepCost} G
                                 </div>
                                 {!canAfford && <div className="text-[10px] text-red-500 font-bold mt-0.5">金币不足</div>}
                             </div>
                             <button 
                                onClick={onLaunchDungeon} 
                                disabled={!canAfford}
                                className={`px-8 py-3 font-black rounded-xl text-xl shadow-lg transition active:scale-95 flex items-center gap-2 ${canAfford ? 'bg-green-600 hover:bg-green-500 text-white' : 'bg-zinc-700 text-zinc-500 cursor-not-allowed grayscale'}`}
                             >
                                 <span>{canAfford ? '出发' : '不足'}</span>
                                 {canAfford && <i className="fas fa-chevron-right text-sm"></i>}
                             </button>
                         </div>
                     </div>
                 )}
             </div>
        )
    }

    const taunt = getDeathTaunt();
    const isDivineIntervention = dungeon.dungeonBuffs.deathProtection;

    // --- SUB-COMPONENTS (Modals) ---
    
    // 1. Buff Modal
    const BuffListModal = () => (
        <div className="fixed inset-0 bg-black/80 z-[150] flex items-center justify-center p-6 animate-fadeIn" onClick={() => setShowBuffModal(false)}>
            <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-sm p-4 shadow-2xl" onClick={e => e.stopPropagation()}>
                <h3 className="text-xl font-black text-white mb-4 border-b border-zinc-800 pb-2">当前状态</h3>
                <div className="space-y-3">
                    {/* Blessing */}
                    {dungeon.blessing ? (
                        <div className="bg-purple-900/20 border border-purple-500/30 p-3 rounded-xl flex gap-3 items-center">
                            <div className="text-2xl text-purple-400"><i className="fas fa-pray"></i></div>
                            <div>
                                <div className="font-bold text-purple-300">{dungeon.blessing.name}</div>
                                <div className="text-xs text-zinc-400">{dungeon.blessing.description}</div>
                            </div>
                        </div>
                    ) : <div className="text-zinc-600 text-sm italic">无女神祝福</div>}
                    
                    {/* Dungeon Buffs */}
                    {dungeon.dungeonBuffs.rareDropBoost && (
                        <div className="bg-green-900/20 border border-green-500/30 p-3 rounded-xl flex gap-3 items-center">
                            <div className="text-2xl text-green-400"><i className="fas fa-clover"></i></div>
                            <div>
                                <div className="font-bold text-green-300">幸运加持</div>
                                <div className="text-xs text-zinc-400">稀有物品掉落率大幅提升</div>
                            </div>
                        </div>
                    )}
                    {dungeon.dungeonBuffs.deathProtection && (
                         <div className="bg-yellow-900/20 border border-yellow-500/30 p-3 rounded-xl flex gap-3 items-center">
                            <div className="text-2xl text-yellow-400"><i className="fas fa-shield-alt"></i></div>
                            <div>
                                <div className="font-bold text-yellow-300">免死金牌</div>
                                <div className="text-xs text-zinc-400">死亡时保留背包战利品</div>
                            </div>
                        </div>
                    )}

                    {/* Debuffs */}
                    {dungeon.starvationDebuff && (
                        <div className="bg-red-900/20 border border-red-500/30 p-3 rounded-xl flex gap-3 items-center">
                            <div className="text-2xl text-red-500 animate-pulse"><i className="fas fa-exclamation-triangle"></i></div>
                            <div>
                                <div className="font-bold text-red-400">极度饥饿</div>
                                <div className="text-xs text-zinc-400">攻击力大幅下降，每层扣除生命值</div>
                            </div>
                        </div>
                    )}
                    {dungeon.injuredDebuff && (
                        <div className="bg-orange-900/20 border border-orange-500/30 p-3 rounded-xl flex gap-3 items-center">
                            <div className="text-2xl text-orange-500 animate-pulse"><i className="fas fa-crutch"></i></div>
                            <div>
                                <div className="font-bold text-orange-400">重伤</div>
                                <div className="text-xs text-zinc-400">防御力降低 30%</div>
                            </div>
                        </div>
                    )}
                </div>
                <button onClick={() => setShowBuffModal(false)} className="w-full mt-4 py-3 bg-zinc-800 rounded-xl font-bold text-zinc-400">关闭</button>
            </div>
        </div>
    );

    // 2. Loot Modal
    const LootListModal = () => (
        <div className="fixed inset-0 bg-black/90 z-[140] flex items-center justify-center p-6 animate-fadeIn" onClick={() => setShowLootModal(false)}>
            <div className="bg-zinc-800 border border-zinc-600 rounded-2xl w-full max-w-md p-4 shadow-2xl flex flex-col max-h-[80vh]" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-4 border-b border-zinc-700 pb-2">
                    <h3 className="text-xl font-black text-white"><i className="fas fa-sack-dollar mr-2 text-yellow-500"></i>战利品背包</h3>
                    <div className="text-right">
                        <div className="text-[10px] text-zinc-500 font-bold uppercase">获得金币</div>
                        <div className="text-xl font-black text-yellow-500">+{dungeon?.loot.gold} G</div>
                    </div>
                </div>
                
                <div className="flex-1 overflow-y-auto scrollbar-thin p-1">
                    <div className="grid grid-cols-4 gap-2">
                        {[...dungeon!.loot.inventory, ...dungeon!.loot.materials].map((item, i) => {
                             const isEquip = 'stats' in item;
                             return (
                                <button key={i} onClick={() => setInspectedItem(item)} className={`aspect-square bg-zinc-900 rounded-xl border border-zinc-700 hover:border-white transition flex flex-col items-center justify-center p-1 relative group`}>
                                    <div className={`text-2xl mb-1 quality-${item.quality}`}>
                                        <i className={`fas ${isEquip ? ((item as any).type === 'WEAPON' ? 'fa-khanda' : 'fa-shield-alt') : ((item as any).isDungeonOnly ? 'fa-gem' : 'fa-cube')}`}></i>
                                    </div>
                                    <div className={`text-[9px] font-bold text-center w-full truncate px-0.5 quality-${item.quality}`}>{item.name}</div>
                                </button>
                             );
                        })}
                        {/* Empty Slots visualization could go here */}
                        {Array.from({length: Math.max(0, dungeon!.maxBagCapacity - (dungeon!.loot.inventory.length + dungeon!.loot.materials.length))}).map((_, i) => (
                             <div key={`empty-${i}`} className="aspect-square bg-zinc-900/30 rounded-xl border border-dashed border-zinc-800 flex items-center justify-center">
                                 <i className="fas fa-plus text-zinc-800"></i>
                             </div>
                        ))}
                    </div>
                </div>
                
                <div className="mt-4 pt-2 border-t border-zinc-700 flex justify-between items-center">
                    <div className="text-xs text-zinc-500">
                        容量: <span className={`${(dungeon!.loot.materials.length + dungeon!.loot.inventory.length) >= dungeon!.maxBagCapacity ? 'text-red-500' : 'text-zinc-300'}`}>{dungeon!.loot.materials.length + dungeon!.loot.inventory.length}</span> / {dungeon!.maxBagCapacity}
                    </div>
                    <button onClick={() => setShowLootModal(false)} className="px-6 py-2 bg-zinc-700 hover:bg-zinc-600 rounded-lg font-bold text-white">关闭</button>
                </div>
            </div>
        </div>
    );

    return (
        <div className="h-full flex flex-col bg-zinc-950 animate-fadeIn relative">
        {showLootModal && <LootListModal />}
        {showBuffModal && <BuffListModal />}
        {inspectedItem && <ItemDetailModal item={inspectedItem} onClose={() => setInspectedItem(null)} />}

        {/* Status Header - Enhanced */}
        <div className="px-3 py-2 bg-zinc-900 border-b border-zinc-800 flex flex-col gap-2 shadow-lg shrink-0 z-20">
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <div className="bg-zinc-800 px-2 py-0.5 rounded border border-zinc-700 flex items-center gap-1">
                        <span className="text-zinc-500 text-[10px] font-bold">DEPTH</span>
                        <span className="text-lg font-black text-red-500">{dungeon.depth}</span>
                    </div>
                    {/* Consolidated Buff Icon */}
                    <button onClick={() => setShowBuffModal(true)} className={`flex items-center gap-1 px-2 py-1 rounded-lg border transition ${activeEffectCount > 0 ? 'bg-zinc-800 border-zinc-600 text-yellow-500' : 'bg-transparent border-transparent text-zinc-600'}`}>
                        <i className={`fas ${activeEffectCount > 0 ? 'fa-bolt' : 'fa-circle'} text-xs`}></i>
                        <span className="text-[10px] font-bold">状态 {activeEffectCount > 0 && `(${activeEffectCount})`}</span>
                    </button>
                </div>
                <div className="text-[10px] text-zinc-500 font-bold">掉率 +{dropRateBonus}%</div>
            </div>
            
            {/* RESOURCE STATUS BAR */}
            <div className="grid grid-cols-4 gap-2">
                {/* HP */}
                <div className="col-span-2 flex flex-col justify-center bg-zinc-950 p-1.5 rounded border border-zinc-800">
                    <div className="flex justify-between text-[10px] font-bold text-red-400 mb-0.5">
                        <span className="flex items-center gap-1"><i className="fas fa-heart"></i> HP</span>
                        <span>{dungeon.currentHP}/{dungeon.maxHP}</span>
                    </div>
                    <div className="w-full h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                        <div className="h-full bg-red-600 transition-all" style={{width: `${(dungeon.currentHP/dungeon.maxHP)*100}%`}}></div>
                    </div>
                </div>
                {/* Supplies */}
                <div className="flex flex-col justify-center items-center bg-zinc-950 p-1 rounded border border-zinc-800">
                        <div className={`text-lg font-black leading-none ${dungeon.supplies === 0 ? 'text-red-500 animate-pulse' : 'text-orange-400'}`}>{dungeon.supplies}</div>
                        <div className="text-[8px] text-zinc-500 font-bold uppercase">补给</div>
                </div>
                {/* Durability Enhanced Display */}
                <div className="flex flex-col justify-center gap-1 pl-1">
                    {/* Weapon */}
                    <div className="flex items-center gap-1 h-3">
                        <i className={`fas fa-khanda text-[8px] w-3 text-center ${player.equippedWeapon ? 'text-blue-400' : 'text-zinc-700'}`}></i>
                        <div className="flex-1 h-1.5 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800/50">
                            <div className="bg-blue-500 h-full" style={{width: player.equippedWeapon ? `${(player.equippedWeapon.currentDurability/player.equippedWeapon.maxDurability)*100}%` : '0%'}}></div>
                        </div>
                    </div>
                    {/* Armor */}
                    <div className="flex items-center gap-1 h-3">
                        <i className={`fas fa-shield-alt text-[8px] w-3 text-center ${player.equippedArmor ? 'text-blue-400' : 'text-zinc-700'}`}></i>
                        <div className="flex-1 h-1.5 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800/50">
                            <div className="bg-blue-500 h-full" style={{width: player.equippedArmor ? `${(player.equippedArmor.currentDurability/player.equippedArmor.maxDurability)*100}%` : '0%'}}></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        {/* Main Content Split: Event Top, Logs Bottom */}
        <div className="flex-1 min-h-0 flex flex-col relative">
            
            {/* Top Section: Event Area (Flex-1) */}
            <div className="flex-1 relative border-b border-zinc-800 overflow-hidden flex flex-col min-h-[50%]">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-zinc-900 via-zinc-950 to-black opacity-50 -z-10"></div>
                <FloatingTextLayer texts={floatingTexts} />

                {/* Event Area Content */}
                <div className="flex-1 flex flex-col items-center justify-center p-4 relative overflow-hidden">
                    {dungeon.activeChoice ? (
                        <div className="w-full max-w-sm bg-zinc-900/95 border border-zinc-600 rounded-2xl p-6 backdrop-blur shadow-2xl animate-fadeIn z-30">
                                <h2 className="text-2xl font-black text-white mb-2 text-center">{dungeon.activeChoice.title}</h2>
                                <p className="text-zinc-400 text-center mb-6 text-sm">{dungeon.activeChoice.desc}</p>
                                <div className="flex flex-col gap-3">
                                    {dungeon.activeChoice.options.map((opt, i) => (
                                        <button key={i} onClick={opt.action} className={`w-full py-3 bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 rounded-xl font-bold text-sm transition active:scale-95 flex items-center justify-center gap-2 ${opt.style || 'text-white'}`}>
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                        </div>
                    ) : dungeon.battle ? (
                        <div className="w-full max-w-xs bg-zinc-900/90 border border-red-900/50 rounded-2xl p-4 backdrop-blur-sm animate-bounce-in shadow-xl z-30">
                            <div className="flex justify-between items-center mb-4">
                                <div className="text-center w-20">
                                    <div className="text-blue-500 text-3xl mb-1"><i className="fas fa-user-shield"></i></div>
                                    <div className="h-3 bg-zinc-950 rounded border border-blue-900/50 overflow-hidden relative shadow-inner">
                                        <div className="h-full bg-gradient-to-r from-blue-600 to-blue-400 transition-all duration-300" style={{width: `${(dungeon.currentHP/dungeon.maxHP)*100}%`}}></div>
                                    </div>
                                    <div className="text-[10px] text-zinc-400 font-bold mt-1">{dungeon.currentHP}/{dungeon.maxHP}</div>
                                </div>
                                <div className="text-xl font-black text-zinc-700 italic">VS</div>
                                <div className="text-center w-20">
                                    <div className="text-red-500 text-3xl mb-1"><i className="fas fa-dragon"></i></div>
                                    <div className="h-3 bg-zinc-950 rounded border border-red-900/50 overflow-hidden relative shadow-inner">
                                        <div className="h-full bg-gradient-to-r from-red-600 to-red-400 transition-all duration-300" style={{width: `${(dungeon.battle.monsterHP/dungeon.battle.monsterMaxHP)*100}%`}}></div>
                                    </div>
                                    <div className="text-[10px] text-zinc-400 font-bold mt-1">{dungeon.battle.monsterHP}</div>
                                </div>
                            </div>
                            <div className="text-center mb-4">
                                <div className="text-sm font-black text-red-400 truncate">{dungeon.battle.monsterName}</div>
                            </div>

                            {!dungeon.battle.isStarted ? <button onClick={onStartBattle} className="w-full py-3 bg-red-600 text-white font-black rounded-lg text-lg shadow active:scale-95 uppercase">战斗</button> : dungeon.battle.isFinished ? <div className="flex gap-2">{dungeon.battle.victory ? <><button onClick={() => onProceedDungeon()} className="flex-[2] py-3 bg-green-600 text-white font-black rounded-lg text-sm shadow active:scale-95">继续</button><button onClick={onWithdraw} className="flex-1 py-3 bg-yellow-600 text-white font-black rounded-lg text-sm shadow active:scale-95">撤退</button></> : <button onClick={onHandleDeath} className="w-full p-4 bg-zinc-950 text-red-500 rounded-lg shadow border border-red-900/60 flex flex-col items-center gap-1 active:scale-95"><div className="text-xl font-black uppercase flex items-center gap-2"><i className="fas fa-skull"></i> 失败</div><div className="text-xs text-zinc-500 italic">点击离开</div></button>}</div> : <div className="text-center text-zinc-400 font-bold animate-pulse text-sm py-2">战斗中...</div>}
                        </div>
                    ) : dungeon.isDead ? (
                        <div className={`w-full max-w-xs border rounded-2xl p-6 backdrop-blur shadow-2xl text-center animate-bounce-in z-30 ${isDivineIntervention ? 'bg-zinc-900/95 border-yellow-500' : 'bg-zinc-900/95 border-red-900'}`}>
                             {isDivineIntervention ? (
                                 <>
                                    <div className="text-5xl text-yellow-500 mb-4"><i className="fas fa-hand-sparkles"></i></div>
                                    <h2 className="text-2xl font-black text-white mb-2 uppercase">女神干涉</h2>
                                    <div className="text-xs font-bold text-green-400 uppercase tracking-widest mb-4">战利品已保留</div>
                                    <button onClick={onHandleDeath} className="w-full py-3 bg-yellow-600 text-white font-black rounded-xl shadow active:scale-95">返回</button>
                                 </>
                             ) : (
                                 <>
                                    <div className="text-5xl text-red-600 mb-4"><i className="fas fa-skull"></i></div>
                                    <h2 className="text-2xl font-black text-white mb-2 uppercase">{taunt.title}</h2>
                                    <p className="text-zinc-400 text-sm mb-4 italic px-2">"{taunt.quote}"</p>
                                    <div className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-4">战利品遗失</div>
                                    <button onClick={onHandleDeath} className="w-full py-3 bg-zinc-800 text-white font-black rounded-xl shadow active:scale-95 border border-zinc-600">撤退</button>
                                 </>
                             )}
                        </div>
                    ) : (
                        <div className="text-center animate-fadeIn w-full max-w-xs z-30">
                            {dungeon.lastEventResult && (
                                <div className="mb-6 p-4 bg-zinc-900/40 rounded-2xl border border-white/5 backdrop-blur-sm">
                                    <div className={`text-6xl mb-4 drop-shadow-md ${dungeon.lastEventResult.color}`}><i className={`fas ${dungeon.lastEventResult.icon}`}></i></div>
                                    <h2 className="text-2xl font-black text-white mb-1 uppercase">{dungeon.lastEventResult.title}</h2>
                                    <p className={`text-sm font-bold ${dungeon.lastEventResult.color}`}>{dungeon.lastEventResult.desc}</p>
                                </div>
                            )}
                            {!dungeon.isProcessing && (
                                <div className="w-full flex gap-2 justify-center">
                                    <button onClick={() => onProceedDungeon()} className="flex-[2] py-4 bg-green-600 hover:bg-green-500 text-white font-black rounded-xl text-xl shadow-xl transition transform active:scale-95 tracking-widest uppercase border border-green-400/20">继续</button>
                                    <button onClick={onWithdraw} className="flex-1 py-4 bg-yellow-600 hover:bg-yellow-500 text-white font-black rounded-xl text-lg shadow-xl transition transform active:scale-95 border border-yellow-400/20">撤退</button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Bottom Section: Logs Only (Flex-1) */}
            <div className="flex-1 bg-zinc-950 flex flex-col min-h-[40%] border-t border-zinc-800 relative">
                <div className="absolute top-0 left-0 right-0 h-8 bg-gradient-to-b from-zinc-900 to-transparent pointer-events-none z-10"></div>
                
                {/* Loot Button Floating */}
                <div className="absolute top-[-1.5rem] right-4 z-20">
                     <button onClick={() => setShowLootModal(true)} className="bg-zinc-800 hover:bg-zinc-700 text-yellow-500 border border-zinc-600 px-4 py-2 rounded-xl shadow-lg font-black text-sm flex items-center gap-2 active:scale-95 transition">
                         <i className="fas fa-sack-dollar"></i> 战利品
                         <span className="bg-zinc-950 px-1.5 rounded text-xs text-zinc-400 border border-zinc-700">
                             {dungeon.loot.inventory.length + dungeon.loot.materials.length}/{dungeon.maxBagCapacity}
                         </span>
                     </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 pt-6 font-mono text-sm space-y-2 relative" ref={dungeonLogRef}>
                     <div className="text-[10px] text-zinc-600 font-bold uppercase mb-2 sticky top-0">冒险日志</div>
                     {dungeon.log.map((l, i) => (
                         <div key={i} className={`pb-1 border-b border-zinc-900/50 ${i === 0 ? 'text-white font-bold opacity-100' : 'text-zinc-500 opacity-80'}`}>
                             <span className="text-zinc-700 mr-2">[{dungeon.log.length - i}]</span>
                             {l}
                         </div>
                     ))}
                     {/* Padding for bottom safe area */}
                     <div className="h-12"></div>
                </div>
            </div>
        </div>
        </div>
    );
};


import React, { useRef, useEffect, useState } from 'react';
import { Player, ForgeSession, Material, Quality, EquipmentType } from '../../types';
import { FORGE_ACTIONS, HEAT_CONFIG } from '../../constants';
import { getForgeActionCost, getEffectStrength } from '../../services/gameLogic';
import { FloatingText, FloatingTextLayer } from '../Shared/FloatingTextLayer';

interface ForgeViewProps {
  player: Player;
  forgeSession: ForgeSession | null;
  forgeSlots: (Material | null)[];
  forgeType: EquipmentType;
  forgePreview: { durability: number, costRed: number, scoreMult: number };
  groupedMaterials: { mat: Material, count: number, instances: Material[] }[];
  floatingTexts: FloatingText[];
  onSetForgeType: (t: EquipmentType) => void;
  onAddSlot: (mat: Material, idx: number) => void;
  onRemoveSlot: (idx: number) => void;
  onStartForge: () => void;
  onForgeAction: (action: 'LIGHT' | 'HEAVY' | 'QUENCH' | 'POLISH') => void;
  onFinishForge: () => void;
  onMarkTutorialSeen: () => void;
}

export const ForgeView: React.FC<ForgeViewProps> = ({
  player,
  forgeSession,
  forgeSlots,
  forgeType,
  forgePreview,
  groupedMaterials,
  floatingTexts,
  onSetForgeType,
  onAddSlot,
  onRemoveSlot,
  onStartForge,
  onForgeAction,
  onFinishForge,
  onMarkTutorialSeen
}) => {
  const logsContainerRef = useRef<HTMLDivElement>(null);
  const isTempering = forgeSession && forgeSession.progress >= 100;
  
  const [scoreDelta, setScoreDelta] = useState<{ val: number, id: number } | null>(null);
  const [prevScore, setPrevScore] = useState(0);
  const [hitEffect, setHitEffect] = useState(false);

  useEffect(() => {
    if (logsContainerRef.current) {
      logsContainerRef.current.scrollTop = 0;
    }
  }, [forgeSession?.logs]);

  useEffect(() => {
      if (forgeSession) {
          if (forgeSession.qualityScore !== prevScore) {
              const diff = forgeSession.qualityScore - prevScore;
              if (diff !== 0) {
                  setScoreDelta({ val: diff, id: Date.now() });
                  setHitEffect(true);
                  setTimeout(() => setHitEffect(false), 150); 
              }
              setPrevScore(forgeSession.qualityScore);
          }
      } else {
          setPrevScore(0);
          setScoreDelta(null);
      }
  }, [forgeSession?.qualityScore]);

  const getSlotStatus = (index: number) => {
    const unlockLevel = [1, 2, 4][index];
    const isLocked = player.level < unlockLevel;
    return { isLocked, unlockLevel };
  };

  const activeMats = forgeSlots.filter((m): m is Material => m !== null);
  const totalQualityPoints = activeMats.reduce((sum, m) => sum + m.quality, 0);
  
  let predictedQualityStr = '???';
  let predictedQualityColor = 'text-zinc-500';
  
  if (activeMats.length > 0) {
      if (totalQualityPoints >= 8) {
          predictedQualityStr = '传说 (金)';
          predictedQualityColor = 'text-yellow-400';
      } else if (totalQualityPoints >= 5) {
          predictedQualityStr = '精工 (绿)';
          predictedQualityColor = 'text-green-400';
      } else {
          predictedQualityStr = '粗制 (白)';
          predictedQualityColor = 'text-zinc-300';
      }
  }

  const matTierBonus = 1.0 + Math.max(0, (totalQualityPoints - 3) * 0.1);

  // --- ACTIVE SESSION VIEW ---
  if (forgeSession) {
      const tempPercent = forgeSession.temperature;
      let zoneName = '低温';
      let zoneColor = 'text-blue-400';
      const isOverheat = tempPercent >= HEAT_CONFIG.OVERHEAT_START;

      if (isOverheat) {
          zoneName = '过热 (收益x2.5 / 消耗x2)';
          zoneColor = 'text-red-500 animate-pulse';
      } else if (tempPercent >= HEAT_CONFIG.OPTIMAL_START) {
          zoneName = '最佳 (收益x1.5)';
          zoneColor = 'text-green-400';
      }

      const durabilityRatio = forgeSession.currentDurability / forgeSession.maxDurability;

      const polishCost = getForgeActionCost(forgeSession, 'POLISH');
      const polishRisk = polishCost >= forgeSession.currentDurability;
      const riskColor = polishRisk ? 'text-red-500' : 'text-green-500';

      const baseScore = FORGE_ACTIONS.POLISH.baseScore || 100;
      const scoreGrowth = FORGE_ACTIONS.POLISH.scoreGrowth || 50;
      const expectedScore = baseScore + (forgeSession.polishCount * scoreGrowth);

      const lightCost = getForgeActionCost(forgeSession, 'LIGHT');
      const heavyCost = getForgeActionCost(forgeSession, 'HEAVY');

      return (
      <div className={`h-full bg-zinc-900 border-x border-zinc-800 flex flex-col relative overflow-hidden transition-colors duration-700 ${forgeSession.status === 'FAILURE' ? 'border-red-600' : isTempering ? 'border-purple-500 shadow-[inset_0_0_30px_rgba(168,85,247,0.2)]' : ''}`}>
        
        <FloatingTextLayer texts={floatingTexts} />
        
        {forgeSession.status === 'FAILURE' && (
          <div className="absolute inset-0 bg-black/80 z-[60] flex flex-col items-center justify-center animate-fadeIn">
             <i className="fas fa-heart-broken text-8xl text-red-600 mb-6 animate-bounce"></i>
             <div className="text-4xl font-black text-red-500 uppercase tracking-widest">装备碎裂</div>
             <div className="text-zinc-200 mt-4 text-xl">耐久耗尽</div>
          </div>
        )}
        <div className={`absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] opacity-30 pointer-events-none transition-all duration-1000 ${isTempering ? 'from-purple-900/40 via-zinc-900/80 to-zinc-950' : 'from-orange-900/20 via-zinc-900/50 to-zinc-950'}`}></div>
        
        {/* Top: Score & Info */}
        <div className={`shrink-0 p-4 bg-zinc-800/80 border-b border-zinc-700/50 backdrop-blur-sm z-10 flex flex-col items-center mb-1 transition-transform duration-100 relative ${hitEffect ? 'scale-[1.01] border-yellow-500/50' : ''}`}>
          <div className="flex justify-between w-full mb-1">
              <div className="flex flex-col items-start">
                  <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">材质加成</div>
                  <div className="text-yellow-500 font-mono font-black text-xl leading-none">x{forgeSession.materialTierBonus.toFixed(1)}</div>
              </div>
              <div className="text-right">
                  <span className="text-xs text-zinc-400 font-bold uppercase block">{isTempering ? '打磨阶段' : '品质评分'}</span>
                  <span className={`text-4xl font-black tabular-nums tracking-tighter drop-shadow-md transition-all ${isTempering ? 'text-purple-400' : 'text-yellow-400'} ${hitEffect ? 'scale-110 text-yellow-300' : ''}`}>
                         {forgeSession.qualityScore}
                  </span>
              </div>
          </div>
        </div>

        {/* Middle: Bars & Status */}
        <div className="flex-1 min-h-0 flex flex-col justify-start px-4 gap-2 z-10 relative overflow-y-auto">
           {isTempering ? (
               <div className={`animate-fadeIn ${polishRisk ? 'animate-shake' : ''}`}>
                  <div className="flex justify-between text-sm font-bold mb-1 uppercase tracking-wider text-red-400">
                    <span className="flex items-center gap-2"><i className="fas fa-heart mr-1"></i>当前耐久</span>
                    <span>{forgeSession.currentDurability} / {forgeSession.maxDurability}</span>
                  </div>
                  <div className={`h-4 bg-zinc-950 rounded-full overflow-hidden border shadow-inner mb-2 ${polishRisk ? 'border-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]' : 'border-zinc-700'}`}>
                     <div className={`h-full transition-all duration-300 ${polishRisk ? 'bg-red-600 animate-pulse' : 'bg-gradient-to-r from-red-800 to-red-600'}`} style={{ width: `${Math.max(0, durabilityRatio * 100)}%` }}></div>
                  </div>
                  <div className="flex justify-between text-[10px] font-bold mb-1 uppercase tracking-wider text-zinc-400 bg-black/30 p-1.5 rounded">
                    <span>打磨消耗 (指数递增)</span>
                    <span className={riskColor}>{polishCost}</span>
                  </div>
                  {polishRisk && (
                      <div className="text-center bg-red-900/80 text-white font-black text-xs py-1 rounded animate-pulse border border-red-500 mt-1">
                          <i className="fas fa-exclamation-triangle mr-1"></i> ⚠️ 碎裂风险：耗材大于耐久
                      </div>
                  )}
               </div>
           ) : (
               <div>
                  <div className="flex justify-between text-sm font-bold mb-1 uppercase tracking-wider text-red-400">
                    <span><i className="fas fa-heart mr-1"></i>耐久</span>
                    <span>{forgeSession.currentDurability} / {forgeSession.maxDurability}</span>
                  </div>
                  <div className="h-4 bg-zinc-950 rounded-full overflow-hidden border border-zinc-700 shadow-inner">
                     <div className={`h-full transition-all duration-300 ${forgeSession.currentDurability < 10 ? 'bg-red-600 animate-pulse' : 'bg-gradient-to-r from-red-800 to-red-600'}`} style={{ width: `${Math.max(0, durabilityRatio * 100)}%` }}></div>
                  </div>
               </div>
           )}

           {!isTempering && (
               <div>
                   <div className="flex justify-between text-sm font-bold mb-1 uppercase tracking-wider">
                       <span className={zoneColor}><i className="fas fa-thermometer-half mr-1"></i>{zoneName}</span>
                       <span className={zoneColor}>{forgeSession.temperature}°C</span>
                   </div>
                   <div className="h-4 bg-zinc-950 rounded-full overflow-hidden border border-zinc-700 shadow-inner relative flex">
                       <div className="absolute top-0 bottom-0 left-[30%] w-0.5 bg-white/20 z-10"></div> 
                       <div className="absolute top-0 bottom-0 left-[80%] w-0.5 bg-red-500/50 z-10"></div> 
                       <div className="h-full bg-gradient-to-r from-blue-500 via-yellow-400 to-red-600 transition-all duration-500" style={{width: `${forgeSession.temperature}%`}}></div>
                   </div>
               </div>
           )}

           <div className="flex gap-2 items-center mt-1">
               <div className="flex-1">
                  <div className="flex justify-between text-xs font-bold mb-1 text-green-400 uppercase tracking-wider">
                      <span>进度</span>
                      <span>{Math.min(100, forgeSession.progress)}%</span>
                  </div>
                  <div className="h-2 bg-zinc-950 rounded-full overflow-hidden border border-zinc-700">
                      <div className="h-full bg-green-500 transition-all duration-300 relative" style={{ width: `${Math.min(100, forgeSession.progress)}%` }}>
                          <div className="absolute right-0 top-0 bottom-0 w-1 bg-white/50 shadow-[0_0_5px_white]"></div>
                      </div>
                  </div>
               </div>
               
               {!isTempering && (
                   <div className="flex flex-col items-center justify-center bg-zinc-800 p-1.5 rounded border border-zinc-700 min-w-[3rem] shrink-0">
                       <div className="text-[8px] text-zinc-400 font-bold uppercase mb-0.5">专注</div>
                       <div className="flex gap-0.5 h-3 items-end">
                           {Array.from({length: forgeSession.maxFocus}).map((_, i) => (
                               <div key={i} className={`w-1.5 rounded-sm transition-all duration-300 border border-black/20 ${i < forgeSession.focus ? 'h-full bg-yellow-400 shadow-[0_0_4px_gold]' : 'h-1/2 bg-zinc-700'}`}></div>
                           ))}
                       </div>
                   </div>
               )}
           </div>

           {/* Active Materials - Detailed Row */}
           <div className="mt-2 bg-black/20 p-2 rounded-lg border border-zinc-800/50">
               <div className="text-[8px] text-zinc-500 uppercase font-bold mb-1">生效中的材料特效</div>
               <div className="flex flex-col gap-1">
               {forgeSession.materials.map((mat, idx) => (
                   <div key={`${mat.id}_${idx}`} className="flex items-center gap-2 text-xs">
                       <div className={`quality-${mat.quality}`}><i className={`fas ${mat.isDungeonOnly ? 'fa-gem' : 'fa-cube'}`}></i></div>
                       <div className="flex-1 text-zinc-300 truncate">{mat.name}</div>
                       <div className="text-zinc-500 text-[10px] bg-zinc-900 px-1 rounded border border-zinc-800">{mat.description}</div>
                   </div>
               ))}
               </div>
           </div>
        </div>
        
        {/* Buttons Area */}
        <div className="shrink-0 p-3 z-10 grid grid-cols-1 gap-2 mt-auto bg-zinc-900 border-t border-zinc-800">
           {!isTempering ? (
             <div className="grid grid-cols-3 gap-2 w-full h-32">
                <button onClick={() => onForgeAction('LIGHT')} disabled={forgeSession.status !== 'ACTIVE'} className={`bg-zinc-800 border border-zinc-600 rounded-xl p-1 flex flex-col items-center justify-between py-2 active:scale-95 transition relative shadow overflow-hidden ${forgeSession.comboActive ? 'border-green-400 shadow-[0_0_10px_rgba(74,222,128,0.3)] animate-pulse' : ''}`}>
                   <div className="flex items-center justify-center gap-1"><i className="fas fa-hammer text-blue-400 text-lg"></i><span className="font-black text-sm text-white">轻击</span></div>
                   <div className="text-[10px] text-zinc-400 text-center leading-tight">温度 +10<br/>专注 +1</div>
                   <div className="text-center w-full flex flex-col justify-center gap-0.5">
                       {forgeSession.comboActive ? (
                           <div className="text-[10px] font-black text-green-300 bg-green-900/50 px-1 rounded">免耗/双倍专注</div>
                       ) : (
                           <div className="flex items-baseline justify-center gap-0.5 text-zinc-400 text-[10px] font-bold">
                                <span>消耗</span><span className="text-red-500 font-black">{lightCost}</span><span>耐久</span>
                           </div>
                       )}
                   </div>
                </button>

                <button onClick={() => onForgeAction('HEAVY')} disabled={forgeSession.status !== 'ACTIVE'} className="bg-zinc-800 border border-orange-900/50 rounded-xl p-1 flex flex-col items-center justify-between py-2 active:scale-95 transition relative overflow-hidden shadow">
                   <div className={`absolute inset-0 bg-orange-900/10 transition-colors ${forgeSession.focus > 0 ? 'bg-orange-500/20 animate-pulse' : ''}`}></div>
                   <div className="flex items-center justify-center gap-1 z-10"><i className="fas fa-gavel text-orange-500 text-lg"></i><span className="font-black text-sm text-orange-100">重锤</span></div>
                   <div className="text-[10px] text-zinc-400 text-center z-10 leading-tight">温度 +25<br/>大量进度</div>
                   <div className="text-center z-10 w-full flex flex-col justify-center gap-0.5">
                       <div className="flex items-baseline justify-center gap-0.5 text-zinc-400 text-[10px] font-bold">
                          <span>消耗</span><span className={`text-red-500 font-black ${isOverheat ? 'text-lg animate-pulse' : ''}`}>{heavyCost}</span><span>耐久</span>
                       </div>
                   </div>
                </button>

                <button onClick={() => onForgeAction('QUENCH')} disabled={forgeSession.status !== 'ACTIVE'} className={`bg-zinc-800 border border-zinc-600 rounded-xl p-1 flex flex-col items-center justify-between py-2 active:scale-95 transition relative shadow`}>
                   <div className="flex items-center justify-center gap-1"><i className="fas fa-snowflake text-cyan-400 text-lg animate-pulse"></i><span className="font-black text-sm text-white">淬火</span></div>
                   <div className="text-[10px] text-zinc-400 text-center leading-tight">{getEffectStrength(forgeSession.materials, 'SPECIAL_QUENCH_HEAT_RISE') > 0 ? `[硫磺]温+${getEffectStrength(forgeSession.materials, 'SPECIAL_QUENCH_HEAT_RISE')}` : '温度 -35'}<br/>耐久 +20</div>
                   <div className="text-center w-full flex flex-col justify-center gap-0.5">
                       <div className="text-[10px] font-bold text-green-400">恢复耐久</div>
                   </div>
                </button>
             </div>
           ) : (
             <div className="grid grid-cols-2 gap-4 w-full h-32 items-end">
                <button onClick={onFinishForge} className="h-full flex flex-col items-center justify-center bg-gradient-to-br from-green-800 to-green-600 rounded-xl border border-green-400 shadow active:scale-95 transition">
                   <div className="text-xl font-black text-white uppercase tracking-widest flex items-center gap-2"><i className="fas fa-check-circle"></i>收下</div>
                   <div className="text-xs text-green-200 mt-1">结束锻造</div>
                </button>
                <div className="relative h-full">
                    <div className="absolute -top-6 left-0 right-0 text-center animate-bounce pointer-events-none">
                        <span className="text-xl font-black text-yellow-300 drop-shadow-md">+{expectedScore}</span>
                    </div>
                    <button onClick={() => onForgeAction('POLISH')} className={`h-full w-full flex flex-col items-center justify-center rounded-xl border shadow active:scale-95 transition relative overflow-hidden bg-gradient-to-br from-yellow-700 via-purple-900 to-red-900 border-yellow-500`}>
                        <div className="text-xl font-black text-white uppercase tracking-widest flex items-center gap-2 relative z-10"><i className="fas fa-gem animate-bounce text-yellow-300"></i>打磨</div>
                        <div className="text-[10px] text-yellow-200 relative z-10 mt-1">
                             消耗: {polishCost} 耐久 | 风险: {Math.round((polishCost / forgeSession.currentDurability) * 100)}%
                        </div>
                        {polishRisk && <div className="absolute bottom-2 left-0 right-0 text-center text-[10px] text-white bg-red-600/80 px-1 rounded animate-pulse z-10">碎裂风险</div>}
                    </button>
                </div>
             </div>
           )}
        </div>
        
        <div className="h-24 bg-black/40 p-2 overflow-y-auto text-xs font-mono space-y-1 border-t border-zinc-800 shrink-0" ref={logsContainerRef}>
          {forgeSession.logs.map((log, i) => <div key={i} className={`opacity-90 ${i === 0 ? 'text-white font-bold' : 'text-zinc-400'}`}>{i === 0 ? '> ' : ''}{log}</div>)}
        </div>
      </div>
    );
  }

  // --- PREP VIEW (Select Materials) ---
  return (
    <div className="flex flex-col h-full bg-zinc-950 relative">
        
       {!player.hasSeenForgeTutorial && (
            <div className="absolute inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-6 text-center animate-fadeIn rounded-none overflow-y-auto">
                <h2 className="text-3xl font-black text-yellow-500 mb-4 uppercase tracking-widest border-b-2 border-yellow-600 pb-2 shrink-0">锻造指南</h2>
                <div className="flex-1 w-full flex flex-col gap-3 mb-4 text-left overflow-y-auto">
                    <p className="text-zinc-300 text-sm leading-relaxed">
                        欢迎来到铁匠铺。在这里，你将利用材料打造神兵。
                        <br/>核心目标：在<span className="text-green-400">耐久归零前</span>，尽量堆高<span className="text-yellow-400">品质分</span>。
                    </p>
                    
                    <div className="bg-zinc-900 p-3 rounded-xl border border-zinc-800 text-xs space-y-2">
                        <h4 className="text-white font-bold border-b border-zinc-700 pb-1">1. 温度机制 (核心)</h4>
                        <div className="grid grid-cols-1 gap-1">
                            <div className="flex justify-between"><span className="text-blue-400">低温区 (0-30°C)</span> <span>消耗正常，收益 x0.8</span></div>
                            <div className="flex justify-between"><span className="text-green-400">最佳区 (30-80°C)</span> <span>消耗正常，收益 x1.5</span></div>
                            <div className="flex justify-between"><span className="text-red-500 font-bold">过热区 (80°C+)</span> <span>消耗翻倍，收益 x2.5</span></div>
                        </div>
                    </div>

                    <div className="bg-zinc-900 p-3 rounded-xl border border-zinc-800 text-xs space-y-2">
                         <h4 className="text-white font-bold border-b border-zinc-700 pb-1">2. 操作说明</h4>
                         <div className="space-y-1">
                             <div><strong className="text-blue-400">轻击：</strong>小幅升温，积攒【专注】点数。</div>
                             <div><strong className="text-orange-400">重锤：</strong>大幅升温，消耗【专注】造成巨额进度/分数。</div>
                             <div><strong className="text-cyan-400">淬火：</strong>降低温度，恢复耐久。</div>
                         </div>
                    </div>

                    <div className="bg-red-900/20 p-3 rounded-xl border border-red-800/50 text-xs">
                        <h4 className="text-red-400 font-bold mb-1"><i className="fas fa-exclamation-triangle"></i> 风险警告</h4>
                        <p className="text-zinc-400">
                            如果在操作时耐久不足以支付消耗，装备将<span className="text-red-500 font-bold">直接碎裂</span>，材料全部损失！
                            <br/>进度满后进入“打磨”阶段，消耗呈指数级增长，请量力而行。
                        </p>
                    </div>
                </div>
                <button onClick={onMarkTutorialSeen} className="w-full py-4 bg-yellow-600 text-white font-black text-lg rounded-xl shadow-lg active:scale-95 uppercase">明白了，开始锻造</button>
            </div>
       )}

       {/* --- Top Area (Compact Dashboard) --- */}
       <div className="flex-1 flex flex-col p-4 bg-zinc-900 relative overflow-hidden">
            <div className="absolute top-2 left-4 flex flex-col items-start opacity-70">
                <div className="text-[8px] text-zinc-500 font-bold uppercase">历史最高分</div>
                <div className="text-yellow-500 font-mono font-black text-lg">{player.maxScore}</div>
            </div>

            <h2 className="text-xl font-black text-zinc-200 uppercase tracking-widest mb-2 mt-4 text-center">锻造台</h2>
            
            {/* Toggle Type - Compact */}
            <div className="flex gap-2 mb-4 bg-zinc-950 p-1 rounded-lg w-full max-w-xs mx-auto border border-zinc-800 shrink-0">
                <button onClick={() => onSetForgeType('WEAPON')} className={`flex-1 py-1 rounded-md text-xs font-black transition uppercase ${forgeType === 'WEAPON' ? 'bg-red-900/50 text-red-100 shadow' : 'text-zinc-500'}`}><i className="fas fa-khanda mr-1"></i>武器</button>
                <button onClick={() => onSetForgeType('ARMOR')} className={`flex-1 py-1 rounded-md text-xs font-black transition uppercase ${forgeType === 'ARMOR' ? 'bg-blue-900/50 text-blue-100 shadow' : 'text-zinc-500'}`}><i className="fas fa-shield-alt mr-1"></i>防具</button>
            </div>

            {/* Slots - Compact */}
            <div className="flex justify-center items-start gap-2 mb-4 w-full px-2">
            {forgeSlots.map((slot, i) => {
                const { isLocked, unlockLevel } = getSlotStatus(i);
                return (
                <div key={i} onClick={() => !isLocked && onRemoveSlot(i)} className={`w-24 h-28 rounded-xl border-2 flex flex-col items-center justify-center transition relative group p-1 shrink-0 ${isLocked ? 'border-zinc-800 bg-zinc-950 opacity-50' : slot ? 'border-zinc-500 bg-zinc-800' : 'border-zinc-700 border-dashed hover:border-zinc-500'}`}>
                    {isLocked ? (
                        <div className="text-[10px] text-zinc-600 font-bold text-center">LV.{unlockLevel}<br/>解锁</div>
                    ) : slot ? (
                        <>
                            <div className={`text-2xl mb-1 quality-${slot.quality}`}><i className="fas fa-cube"></i></div>
                            <div className={`text-[10px] font-bold text-center leading-tight quality-${slot.quality} truncate w-full mb-1`}>{slot.name}</div>
                            <div className="flex-1 w-full min-h-0 flex items-center">
                                <div className="text-[8px] text-zinc-400 bg-black/40 px-0.5 py-0.5 rounded text-center leading-tight w-full h-auto min-h-[1.5rem] flex items-center justify-center border border-zinc-700/50 break-words whitespace-normal">
                                    {slot.effectType === 'DURABILITY' && `耐久+${slot.effectValue}`}
                                    {slot.effectType === 'COST_REDUCTION' && `消耗 -${Math.round(slot.effectValue*100)}%`}
                                    {slot.effectType === 'SCORE_MULT' && `倍率+${Math.round(slot.effectValue*100)}%`}
                                    {slot.effectType.startsWith('SPECIAL') && slot.description}
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="flex flex-col items-center text-zinc-700">
                            <i className="fas fa-plus text-xl mb-1"></i>
                            <span className="text-[8px] font-bold">添加材料</span>
                        </div>
                    )}
                </div>
                );
            })}
            </div>
            
            {/* Preview Stats - Compact */}
            <div className="w-full bg-zinc-950/50 rounded-lg p-2 border border-zinc-800 mb-4 grid grid-cols-4 gap-1 text-center shrink-0">
                <div className="border-r border-zinc-800 pr-1">
                    <div className="text-[8px] text-zinc-500 font-bold uppercase">品质</div>
                    <div className={`text-xs font-black ${predictedQualityColor}`}>{predictedQualityStr}</div>
                </div>
                <div className="border-r border-zinc-800 pr-1">
                    <div className="text-[8px] text-zinc-500 font-bold uppercase">加成</div>
                    <div className={`text-xs font-black ${matTierBonus > 1 ? 'text-yellow-400' : 'text-zinc-500'}`}>x{matTierBonus.toFixed(1)}</div>
                </div>
                <div className="border-r border-zinc-800 pr-1">
                    <div className="text-[8px] text-zinc-500 font-bold uppercase">初始耐久</div>
                    <div className="text-white font-mono font-black text-xs">{forgePreview.durability}</div>
                </div>
                <div>
                    <div className="text-[8px] text-zinc-500 font-bold uppercase">倍率</div>
                    <div className="text-yellow-500 font-mono font-black text-xs">x{forgePreview.scoreMult.toFixed(2)}</div>
                </div>
            </div>

            <button disabled={forgeSlots.filter(s => s !== null).length === 0} onClick={onStartForge} className={`w-full py-3 text-white font-black text-lg rounded-xl shadow-lg active:scale-95 transition tracking-widest bg-gradient-to-r from-orange-700 to-red-700 disabled:opacity-50 disabled:grayscale mt-auto mb-2`}>开始锻造</button>
       </div>

      {/* --- Bottom: Material Warehouse (Horizontal Scroll) --- */}
       <div className="h-44 bg-zinc-800 flex flex-col shrink-0 border-t border-zinc-700 shadow-[0_-5px_20px_rgba(0,0,0,0.3)] z-20">
        <div className="px-4 py-1.5 bg-zinc-800 border-b border-zinc-700 shadow-sm shrink-0 flex justify-between items-center">
            <h3 className="text-xs font-black text-zinc-400 uppercase tracking-widest"><i className="fas fa-cubes mr-2"></i> 材料仓库</h3>
            <span className="text-[10px] text-zinc-600">按品质排序</span>
        </div>
        <div className="flex-1 overflow-x-auto p-2 scrollbar-thin flex items-center gap-2">
            {groupedMaterials.length === 0 && <div className="w-full text-zinc-500 text-xs text-center">仓库空空如也...</div>}
            {groupedMaterials.map(({ mat, count, instances }) => (
                <button key={`${mat.name}_${mat.quality}`} onClick={() => { const emptyIndex = forgeSlots.findIndex((s, i) => s === null && !getSlotStatus(i).isLocked); if (emptyIndex !== -1 && instances.length > 0) onAddSlot(instances[0], emptyIndex); }} className={`w-24 h-full bg-zinc-900 rounded-lg border flex flex-col items-center justify-between p-1.5 active:scale-95 relative shadow-sm shrink-0 transition hover:border-zinc-500 ${mat.quality === Quality.Rare ? 'border-yellow-900/50' : mat.quality === Quality.Refined ? 'border-green-900/50' : 'border-zinc-700'}`}>
                    <div className="absolute top-1 right-1 bg-zinc-800 text-[10px] font-mono font-black px-1.5 rounded text-white border border-zinc-600 z-10 shadow">x{count}</div>
                    <div className={`text-3xl mt-3 mb-1 quality-${mat.quality}`}><i className="fas fa-cube"></i></div>
                    <div className={`text-[10px] font-black quality-${mat.quality} truncate w-full text-center leading-tight mb-1`}>{mat.name}</div>
                    <div className="text-[8px] text-zinc-400 leading-tight text-center bg-black/30 rounded px-1 py-0.5 w-full h-8 overflow-hidden border border-zinc-800">
                        {mat.description}
                    </div>
                </button>
            ))}
            {/* Spacer for right padding */}
            <div className="w-2 shrink-0"></div>
        </div>
      </div>
    </div>
  );
};

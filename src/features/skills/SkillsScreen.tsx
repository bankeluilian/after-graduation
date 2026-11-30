import React, { useState } from 'react';
import { SkillKey } from '../../engine/types';
import { SKILL_TREES } from '../../content/items';
import { SKILL_XP_THRESHOLDS } from '../../engine/actions';
import { useGameStore } from '../../store/gameStore';

export const SkillsScreen: React.FC = () => {
  const { game, setActiveScreen } = useGameStore();
  const [selectedKey, setSelectedKey] = useState<SkillKey>('cooking');

  const activeTree = SKILL_TREES.find((t) => t.key === selectedKey) ?? SKILL_TREES[0];
  const progress = game.skills[activeTree.key];
  const nextNeed = SKILL_XP_THRESHOLDS[progress.level] ?? 300;
  const pct = progress.level >= 5 ? 100 : Math.min(100, Math.round((progress.xp / nextNeed) * 100));

  return (
    <div className="cream-card p-4 sm:p-5 space-y-4 animate-pop-in">
      <div className="flex items-center justify-between border-b border-[#EAD3BA] pb-3">
        <div className="flex items-center gap-2">
          <img src="./assets/icons/skill.png" alt="技能成长" className="w-8 h-8 object-contain" />
          <div>
            <h2 className="text-xl font-black text-[#5A3E2B]">技能成长树</h2>
            <p className="text-xs text-[#8A6852]">每一次做饭、谈判、记账与维修都在悄悄变成底气</p>
          </div>
        </div>
        <button
          onClick={() => setActiveScreen('schedule')}
          className="cream-btn px-3 py-1 bg-[#FFE184] text-[#5A3E2B] text-xs font-black"
        >
          去日程练技能 →
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
        {/* Left Category List matching mockup Screen 5 */}
        <div className="sm:col-span-4 space-y-2">
          {SKILL_TREES.map((tree) => {
            const p = game.skills[tree.key];
            const isSel = tree.key === selectedKey;
            return (
              <button
                key={tree.key}
                onClick={() => setSelectedKey(tree.key)}
                className={`w-full p-2.5 rounded-2xl border-2 text-left flex items-center gap-2.5 transition cursor-pointer ${
                  isSel
                    ? 'bg-[#FFE184] border-[#5A3E2B]'
                    : 'bg-[#FFFDF9] border-[#DFBF9F] hover:border-[#C8A17E]'
                }`}
              >
                <img src={tree.icon} alt={tree.title} className="w-8 h-8 object-contain shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-black text-[#5A3E2B] truncate">
                    {tree.title.split('（')[0]}
                  </div>
                  <div className="text-[11px] font-bold text-[#7A5943] num-tabular">
                    Lv.{p.level}/5
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Skill Nodes Tree */}
        <div className="sm:col-span-8 cream-card-soft p-4 relative overflow-hidden space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-[#5A3E2B]">{activeTree.title}</h3>
                <span
                  className="px-2.5 py-0.5 rounded-full border border-[#5A3E2B] text-xs font-black num-tabular"
                  style={{ backgroundColor: activeTree.color }}
                >
                  Lv.{progress.level}
                </span>
              </div>
              <p className="text-xs text-[#7A5943] mt-0.5">{activeTree.subtitle}</p>
            </div>
          </div>

          {/* XP bar */}
          <div>
            <div className="flex justify-between text-[11px] font-bold text-[#7A5943] mb-1">
              <span>当前熟练度</span>
              <span className="num-tabular">
                {progress.level >= 5 ? '已满级 MAX' : `${progress.xp} / ${nextNeed} XP`}
              </span>
            </div>
            <div className="h-3.5 rounded-full bg-[#F5E6D3] border border-[#8A6852] overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${pct}%`, backgroundColor: activeTree.color }}
              />
            </div>
          </div>

          {/* Milestone Nodes Lv.1..Lv.5 */}
          <div className="space-y-2 relative z-10">
            {activeTree.nodes.map((node) => {
              const unlocked = progress.level >= node.level;
              const isCurrent = progress.level === node.level;
              return (
                <div
                  key={node.level}
                  className={`p-2.5 rounded-2xl border-2 flex items-center justify-between gap-2 transition ${
                    isCurrent
                      ? 'bg-[#FFFDF9] border-[#5A3E2B] shadow-xs'
                      : unlocked
                      ? 'bg-[#EAF8ED] border-[#82C692]'
                      : 'bg-[#F6EDE3] border-[#E4D5C5] opacity-70'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-8 h-8 rounded-xl border border-[#5A3E2B] flex items-center justify-center text-xs font-black shrink-0 ${
                        unlocked ? 'bg-[#FFE184]' : 'bg-[#EADFD2]'
                      }`}
                    >
                      Lv.{node.level}
                    </span>
                    <div>
                      <div className="text-xs font-black text-[#5A3E2B]">{node.name}</div>
                      <div className="text-[11px] text-[#7A5943]">{node.effect}</div>
                    </div>
                  </div>
                  <span className="text-xs font-bold shrink-0">
                    {unlocked ? '✅ 已解锁' : '🔒 未解锁'}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Cute Chef Cat Sticker matching mockup */}
          <img
            src="./assets/stickers/cat_chef.png"
            alt="小厨师猫咪"
            className="w-20 h-20 object-contain ml-auto -mb-2 pointer-events-none opacity-95"
          />
        </div>
      </div>
    </div>
  );
};

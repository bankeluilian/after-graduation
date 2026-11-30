import React, { useState } from 'react';
import { BackgroundId, MajorId } from '../../engine/types';
import { useGameStore } from '../../store/gameStore';

interface HotspotDef {
  id: string;
  label: string;
  xPct: number;
  yPct: number;
  dialogue: string;
}

const DORM_HOTSPOTS: HotspotDef[] = [
  {
    id: 'bed',
    label: '床铺',
    xPct: 24,
    yPct: 68,
    dialogue: '「睡了四年的小床铺，临走把床单叠整齐。以后就是一个人租房睡啦。」',
  },
  {
    id: 'wardrobe',
    label: '衣柜',
    xPct: 45,
    yPct: 41,
    dialogue: '「衣柜里挂着唯一一套面试衬衫，还有大一穿到现在的宽松卫衣。」',
  },
  {
    id: 'suitcase',
    label: '行李箱',
    xPct: 47,
    yPct: 79,
    dialogue: '「6×8 格的行李箱敞在地板上——装得下必需品，却装不下全部青春。」',
  },
  {
    id: 'box',
    label: '快递箱',
    xPct: 60,
    yPct: 64,
    dialogue: '「装不下的厚被子或电饭煲，还可以走快递寄到新城市，或者挂二手出掉。」',
  },
  {
    id: 'books',
    label: '专业书',
    xPct: 73,
    yPct: 48,
    dialogue: '「画满荧光笔迹的专业书，它们见证了无数个备考和赶论文的凌晨。」',
  },
  {
    id: 'desk',
    label: '笔记本',
    xPct: 84,
    yPct: 49,
    dialogue: '「大学四年，你在这里熬过无数个夜晚。如今，桌面上的东西也该整理了。」',
  },
  {
    id: 'diploma',
    label: '毕业证书',
    xPct: 91,
    yPct: 57,
    dialogue: '「恭喜毕业！接下来，没有老师点名也没有标准课表，你要开始经营自己的人生了。」',
  },
  {
    id: 'window',
    label: '公告栏/窗外',
    xPct: 66,
    yPct: 30,
    dialogue: '「退宿截止日期就在今天傍晚，窗外风很轻，陌生又宽广的世界正在招手。」',
  },
];

const MAJORS: { id: MajorId; label: string }[] = [
  { id: 'media', label: '新媒体/传播' },
  { id: 'cs', label: '计算机/软件' },
  { id: 'design', label: '视觉/交互设计' },
  { id: 'business', label: '工商管理/金融' },
  { id: 'literature', label: '汉语言/文史' },
  { id: 'medical', label: '护理/大健康' },
];

const BACKGROUNDS: { id: BackgroundId; label: string; desc: string; presetCash: number }[] = [
  { id: 'ordinary', label: '普通工薪家庭', desc: '积蓄有限，独立试错起步', presetCash: 6000 },
  { id: 'independent', label: '完全独立生活', desc: '无家庭补贴，心理韧性更强', presetCash: 3000 },
  { id: 'family_support', label: '家庭温和支持', desc: '每月家里固定转 ¥1,200 补贴', presetCash: 6000 },
  { id: 'welloff', label: '小康富足家庭', desc: '初始存款更充裕，容错率高', presetCash: 15000 },
  { id: 'skilled', label: '实习技能型应届', desc: '在校积累丰富，初始职场技能高', presetCash: 6000 },
  { id: 'fresh_zero', label: '零经验纯小白', desc: '技能从零起步，体验纯粹逆袭', presetCash: 3000 },
];

const FUND_PRESETS = [
  { label: '困难', amount: 1000 },
  { label: '拮据', amount: 3000 },
  { label: '普通', amount: 6000 },
  { label: '宽裕', amount: 15000 },
  { label: '富足', amount: 30000 },
];

export const DormOpeningScreen: React.FC = () => {
  const { game, examineDormHotspot, configureCharacter, setPhase } = useGameStore();
  const [activeNote, setActiveNote] = useState<string>(
    '点击宿舍里的物品唤醒毕业回忆，同时设定你的个人档案，准备出发！'
  );
  const [customFunds, setCustomFunds] = useState<number>(game.accounts.cash);

  const handleHotspot = (spot: HotspotDef) => {
    examineDormHotspot(spot.id);
    setActiveNote(spot.dialogue);
  };

  return (
    <div className="min-h-screen p-3 sm:p-6 flex items-center justify-center">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-5 animate-pop-in">
        {/* Left: Interactive University Dorm Scene */}
        <div className="lg:col-span-7 cream-card p-4 sm:p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#FFE184] border border-[#C8A17E]">
                序章 · 告别大学宿舍
              </span>
              <h2 className="text-xl font-black text-[#5A3E2B] mt-1">6月30日 · 退宿前的最后一小时</h2>
            </div>
            <span className="text-xs font-bold text-[#8A6852] num-tabular">
              已查看 {game.dormExaminedHotspots.length}/{DORM_HOTSPOTS.length} 处回忆
            </span>
          </div>

          <div className="relative rounded-2xl overflow-hidden border-2 border-[#C8A17E] bg-[#FFF2DF]">
            <img
              src="./assets/scenes/dorm_opening.png"
              alt="毕业大学宿舍"
              className="w-full aspect-[4/3] object-cover select-none"
            />
            {DORM_HOTSPOTS.map((spot) => {
              const seen = game.dormExaminedHotspots.includes(spot.id);
              return (
                <button
                  key={spot.id}
                  onClick={() => handleHotspot(spot)}
                  style={{ left: `${spot.xPct}%`, top: `${spot.yPct}%` }}
                  className={`-translate-x-1/2 -translate-y-1/2 absolute px-2.5 py-1 rounded-full text-xs font-black border-2 transition-transform hover:scale-105 cursor-pointer shadow-md ${
                    seen
                      ? 'bg-[#EAF8ED] border-[#457B52] text-[#285633]'
                      : 'bg-[#FF7373] border-[#5A3E2B] text-white animate-pulse'
                  }`}
                >
                  {seen ? '✓ ' : '✦ '}
                  {spot.label}
                </button>
              );
            })}
          </div>

          {/* Dialogue Bubble */}
          <div className="mt-3.5 p-3.5 rounded-2xl bg-[#FFF6E9] border-2 border-[#DFBF9F] flex items-center gap-3">
            <img
              src="./assets/protagonist/normal.png"
              alt="主角"
              className="w-12 h-12 rounded-xl bg-[#FFEED8] border border-[#C8A17E] object-contain shrink-0"
            />
            <p className="text-sm text-[#5A3E2B] font-medium leading-relaxed">{activeNote}</p>
          </div>
        </div>

        {/* Right: Natural Character Creation Sheet */}
        <div className="lg:col-span-5 cream-card p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between border-b border-[#EAD3BA] pb-2.5">
              <h3 className="text-lg font-black text-[#5A3E2B]">🎓 毕业生档案创建</h3>
              <span className="text-xs text-[#8A6852] font-semibold">起点不锁定未来</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#7A5943] mb-1">姓名</label>
                <input
                  type="text"
                  value={game.character.name}
                  maxLength={10}
                  onChange={(e) => configureCharacter({ name: e.target.value || '林小夏' })}
                  className="w-full px-3 py-2 rounded-xl bg-[#FFFDF9] border-2 border-[#D4B292] text-sm font-bold text-[#5A3E2B] focus:outline-none focus:border-[#FF9494]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#7A5943] mb-1">学历</label>
                <select
                  value={game.character.education}
                  onChange={(e) =>
                    configureCharacter({ education: e.target.value as '本科' | '大专' | '硕士' })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#FFFDF9] border-2 border-[#D4B292] text-sm font-bold text-[#5A3E2B]"
                >
                  <option value="本科">全日制本科</option>
                  <option value="硕士">硕士研究生</option>
                  <option value="大专">专科应届生</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#7A5943] mb-1">所学专业</label>
              <div className="grid grid-cols-2 gap-1.5">
                {MAJORS.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => configureCharacter({ major: m.id })}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border-2 text-left transition cursor-pointer ${
                      game.character.major === m.id
                        ? 'bg-[#FFE184] border-[#5A3E2B] text-[#5A3E2B]'
                        : 'bg-[#FFF8EE] border-[#E4C9AD] text-[#7A5943]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#7A5943] mb-1">成长背景</label>
              <div className="grid grid-cols-2 gap-1.5">
                {BACKGROUNDS.map((bg) => (
                  <button
                    key={bg.id}
                    onClick={() => {
                      setCustomFunds(bg.presetCash);
                      configureCharacter({ background: bg.id, initialFunds: bg.presetCash });
                    }}
                    className={`p-2 rounded-xl border-2 text-left transition cursor-pointer ${
                      game.character.background === bg.id
                        ? 'bg-[#FFDEDE] border-[#5A3E2B]'
                        : 'bg-[#FFF8EE] border-[#E4C9AD]'
                    }`}
                  >
                    <div className="text-xs font-extrabold text-[#5A3E2B]">{bg.label}</div>
                    <div className="text-[10px] text-[#7A5943] leading-tight mt-0.5">{bg.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-[#7A5943]">初始存款难度</label>
                <span className="text-sm font-black text-[#E97272] num-tabular">
                  ¥{customFunds.toLocaleString()}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {FUND_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    onClick={() => {
                      setCustomFunds(p.amount);
                      configureCharacter({ initialFunds: p.amount });
                    }}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border cursor-pointer ${
                      customFunds === p.amount
                        ? 'bg-[#94D3A2] border-[#5A3E2B] text-[#28422E]'
                        : 'bg-[#FFF8EE] border-[#D4B292] text-[#7A5943]'
                    }`}
                  >
                    {p.label} ¥{p.amount}
                  </button>
                ))}
              </div>
              <input
                type="range"
                min={1000}
                max={35000}
                step={500}
                value={customFunds}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setCustomFunds(val);
                  configureCharacter({ initialFunds: val });
                }}
                className="w-full accent-[#FF9494]"
              />
            </div>
          </div>

          <button
            onClick={() => setPhase('packing')}
            className="cream-btn w-full py-3 bg-[#FF9494] text-[#4C241E] text-base font-black"
          >
            打开行李箱，开始打包 →
          </button>
        </div>
      </div>
    </div>
  );
};

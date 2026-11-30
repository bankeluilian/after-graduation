import React from 'react';
import { useGameStore } from '../../store/gameStore';

export const TitleScreen: React.FC = () => {
  const { startNewGame, continueSavedGame, hasSavedGame, savedPreviewLabel } = useGameStore();

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-xl cream-card p-6 sm:p-8 relative overflow-hidden animate-pop-in">
        {/* Decorative top corner cat */}
        <img
          src="./assets/stickers/cat_peek.png"
          alt="小猫贴纸"
          className="w-16 h-12 object-contain absolute top-3 right-5 animate-float-slow pointer-events-none"
        />

        {/* Hero Artwork Banner */}
        <div className="rounded-2xl overflow-hidden border-2 border-[#D4B292] bg-[#FFF2DF] mb-5">
          <img
            src="./assets/stickers/hero_desk.png"
            alt="毕业之后主角与小猫"
            className="w-full h-44 sm:h-52 object-cover object-center"
          />
        </div>

        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE184] border border-[#C8A17E] text-xs font-extrabold text-[#5A3E2B] mb-2">
            🎓 中国现实主义开放式人生模拟经营
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-[#5A3E2B] tracking-tight">
            《毕业之后》
          </h1>
          <p className="text-xs tracking-widest text-[#9C7860] font-bold mt-1">
            AFTER GRADUATION · EDITION 1.0
          </p>
          <p className="text-sm text-[#7A5943] mt-3 leading-relaxed max-w-md mx-auto">
            离开大学宿舍的那天，没有标准答案，没有主角光环。
            选一座城市、整理好行李、找工作、看房避坑、做饭记账——认真经营属于你自己的小日子。
          </p>
        </div>

        <div className="flex flex-col gap-3 max-w-sm mx-auto">
          {hasSavedGame && (
            <button
              onClick={() => void continueSavedGame()}
              className="cream-btn w-full py-3.5 px-5 bg-[#94D3A2] text-[#2F4D35] flex flex-col items-center"
            >
              <span className="text-base font-black">▶ 继续经营我的人生</span>
              {savedPreviewLabel && (
                <span className="text-xs font-semibold opacity-85 mt-0.5">{savedPreviewLabel}</span>
              )}
            </button>
          )}

          <button
            onClick={startNewGame}
            className="cream-btn w-full py-3.5 px-5 bg-[#FF9494] text-[#4C241E] text-base font-black"
          >
            🎒 开始全新毕业旅程
          </button>
        </div>

        {/* Highlights row */}
        <div className="grid grid-cols-3 gap-2.5 mt-7 text-center">
          {[
            { icon: './assets/icons/rent.png', title: '看房排雷砍价', desc: '商用电与隔断逐一侦查' },
            { icon: './assets/icons/job.png', title: '面试与劳动权益', desc: '五险一金与个税汇算' },
            { icon: './assets/icons/pet.png', title: '做饭社交养毛孩', desc: '五城生态与时光相册' },
          ].map((f) => (
            <div key={f.title} className="cream-card-soft p-2.5 flex flex-col items-center">
              <img src={f.icon} alt={f.title} className="w-9 h-9 object-contain mb-1" />
              <div className="text-xs font-extrabold text-[#5A3E2B]">{f.title}</div>
              <div className="text-[11px] text-[#8A6852] leading-tight mt-0.5">{f.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

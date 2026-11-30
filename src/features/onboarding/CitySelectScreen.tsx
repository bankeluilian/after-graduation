import React, { useState } from 'react';
import { CityId } from '../../engine/types';
import { CITY_LIST } from '../../content/cities';
import { useGameStore } from '../../store/gameStore';

export const CitySelectScreen: React.FC = () => {
  const { game, chooseCityAndDepart, setPhase } = useGameStore();
  const [selectedCity, setSelectedCity] = useState<CityId>('hangzhou');
  const active = CITY_LIST.find((c) => c.id === selectedCity) ?? CITY_LIST[0];

  return (
    <div className="min-h-screen p-3 sm:p-6 flex items-center justify-center">
      <div className="w-full max-w-5xl cream-card p-5 sm:p-6 animate-pop-in space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAD3BA] pb-3">
          <div>
            <button
              onClick={() => setPhase('packing')}
              className="text-xs font-bold text-[#8A6852] hover:text-[#5A3E2B] cursor-pointer"
            >
              ← 返回调整行李
            </button>
            <h2 className="text-xl sm:text-2xl font-black text-[#5A3E2B]">
              🚄 选择毕业落脚城市
            </h2>
          </div>
          <span className="cream-pill px-3.5 py-1.5 text-xs font-extrabold num-tabular bg-[#FFF6E9]">
            {game.character.name} · 当前可用存款 ¥{game.accounts.cash.toLocaleString()}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* City cards selector */}
          <div className="md:col-span-5 space-y-2.5">
            {CITY_LIST.map((city) => {
              const isSel = city.id === selectedCity;
              return (
                <button
                  key={city.id}
                  onClick={() => setSelectedCity(city.id)}
                  className={`w-full p-3.5 rounded-2xl border-2 text-left transition cursor-pointer flex items-center justify-between gap-3 ${
                    isSel
                      ? 'bg-[#FFEED8] border-[#5A3E2B] shadow-[0_3px_0_#D8B594]'
                      : 'bg-[#FFFDF9] border-[#E4C9AD] hover:border-[#C8A17E]'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full border border-[#5A3E2B]"
                        style={{ backgroundColor: city.accentColor }}
                      />
                      <span className="text-base font-black text-[#5A3E2B]">{city.name}</span>
                      <span className="text-xs font-bold text-[#8A6852]">· {city.alias}</span>
                    </div>
                    <p className="text-xs text-[#7A5943] mt-1">{city.tagline}</p>
                  </div>
                  <span className="text-xs font-extrabold text-[#5A3E2B] shrink-0 num-tabular">
                    车票 ¥{city.transitTicketFromDorm}
                  </span>
                </button>
              );
            })}
          </div>

          {/* City Details Panel */}
          <div className="md:col-span-7 cream-card-soft p-5 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-4 items-start">
                <img
                  src={active.thumb}
                  alt={active.name}
                  className="w-full sm:w-44 h-32 object-cover rounded-2xl border-2 border-[#C8A17E]"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-2xl font-black text-[#5A3E2B]">{active.name}</h3>
                    <span
                      className="text-xs font-extrabold px-2.5 py-0.5 rounded-full border border-[#5A3E2B]"
                      style={{ backgroundColor: active.accentColor }}
                    >
                      {active.alias}
                    </span>
                  </div>
                  <p className="text-sm text-[#6E503C] mt-2 leading-relaxed">{active.description}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                <div className="bg-[#FFFDF9] rounded-2xl border border-[#DFBF9F] p-2.5">
                  <div className="text-[11px] text-[#8A6852] font-bold">参考月薪</div>
                  <div className="text-sm font-black text-[#4D9B5F] num-tabular mt-0.5">
                    {(active.salaryRange[0] / 1000).toFixed(1)}-{(active.salaryRange[1] / 1000).toFixed(1)}K
                  </div>
                </div>
                <div className="bg-[#FFFDF9] rounded-2xl border border-[#DFBF9F] p-2.5">
                  <div className="text-[11px] text-[#8A6852] font-bold">月租区间</div>
                  <div className="text-sm font-black text-[#E97272] num-tabular mt-0.5">
                    ¥{active.rentRange[0]}-{active.rentRange[1]}
                  </div>
                </div>
                <div className="bg-[#FFFDF9] rounded-2xl border border-[#DFBF9F] p-2.5">
                  <div className="text-[11px] text-[#8A6852] font-bold">标准公积金</div>
                  <div className="text-sm font-black text-[#5A3E2B] num-tabular mt-0.5">
                    {Math.round(active.socialInsuranceRate.housingFund * 100)}% 双边
                  </div>
                </div>
                <div className="bg-[#FFFDF9] rounded-2xl border border-[#DFBF9F] p-2.5">
                  <div className="text-[11px] text-[#8A6852] font-bold">基础餐费</div>
                  <div className="text-sm font-black text-[#5A3E2B] num-tabular mt-0.5">
                    ~¥{active.mealCostBase}/餐
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-[#FFFDF9] rounded-2xl border border-[#DFBF9F] p-3">
                  <div className="font-extrabold text-[#5A3E2B] mb-1.5">✦ 城市专属玩法</div>
                  <ul className="space-y-1 text-[#7A5943]">
                    {active.specialties.map((s) => (
                      <li key={s}>• {s}</li>
                    ))}
                  </ul>
                </div>
                <div className="bg-[#FFFDF9] rounded-2xl border border-[#DFBF9F] p-3">
                  <div className="font-extrabold text-[#5A3E2B] mb-1.5">💡 生存贴士</div>
                  <ul className="space-y-1 text-[#457B52] font-semibold">
                    {active.perks.map((p) => (
                      <li key={p}>✓ {p}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <button
              onClick={() => chooseCityAndDepart(active.id)}
              className="cream-btn w-full py-3.5 bg-[#FF9494] text-[#4C241E] text-base font-black"
            >
              🚄 购票出发前往{active.name}（车票 ¥{active.transitTicketFromDorm}）
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

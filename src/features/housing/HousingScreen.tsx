import React, { useMemo, useState } from 'react';
import { HouseDefect, HouseListing } from '../../engine/types';
import { getHousesByCity } from '../../content/houses';
import { CITIES } from '../../content/cities';
import { FURNITURE_CATALOG } from '../../content/items';
import {
  inspectHouseSpot,
  INSPECTION_SPOTS,
  MAX_INSPECTION_PROBES,
  negotiateLeaseOffer,
  NegotiationResult,
} from '../../engine/housing';
import { useGameStore } from '../../store/gameStore';

export const HousingScreen: React.FC = () => {
  const { game, signLease, buyFurniture, setToast } = useGameStore();
  const [tab, setTab] = useState<'rent' | 'decor'>('rent');
  const houses = useMemo(() => getHousesByCity(game.cityId), [game.cityId]);
  const [selectedHouseId, setSelectedHouseId] = useState<string>(houses[0].id);
  const selectedHouse = houses.find((h) => h.id === selectedHouseId) ?? houses[0];

  // Inspection & Bargaining local state per viewing session
  const [probedSpots, setProbedSpots] = useState<HouseDefect['spot'][]>([]);
  const [discoveredDefects, setDiscoveredDefects] = useState<HouseDefect[]>([]);
  const [selectedChipIds, setSelectedChipIds] = useState<string[]>([]);
  const [demandRepair, setDemandRepair] = useState<boolean>(false);
  const [probeMsg, setProbeMsg] = useState<string>(
    '点击下方 10 处房屋细节进行排查（每次看房共 5 次排查机会），发现问题可作砍价筹码！'
  );
  const [negotiation, setNegotiation] = useState<NegotiationResult | null>(null);

  const city = CITIES[game.cityId];

  const selectHouseToView = (h: HouseListing) => {
    setSelectedHouseId(h.id);
    setProbedSpots([]);
    setDiscoveredDefects([]);
    setSelectedChipIds([]);
    setDemandRepair(false);
    setNegotiation(null);
    setProbeMsg('已来到新房源现场！你有 5 次仔细检查角落的机会，小心隐形坑点～');
  };

  const handleProbe = (spot: HouseDefect['spot']) => {
    const res = inspectHouseSpot(selectedHouse, spot, probedSpots);
    setProbedSpots(res.probedSpots);
    setProbeMsg(res.result.message);
    if (res.newlyDiscovered.length > 0) {
      setDiscoveredDefects((prev) => {
        const merged = [...prev];
        for (const d of res.newlyDiscovered) {
          if (!merged.some((m) => m.id === d.id)) merged.push(d);
        }
        return merged;
      });
      setSelectedChipIds((prev) => [
        ...new Set([...prev, ...res.newlyDiscovered.map((d) => d.id)]),
      ]);
      setNegotiation(null);
    }
  };

  const handleBargain = () => {
    const res = negotiateLeaseOffer({
      house: selectedHouse,
      selectedDefectIds: selectedChipIds,
      demandRepair,
      careerSkillLevel: game.skills.career.level,
      landlordAffinity: game.npcs.landlady?.affinity ?? 20,
    });
    setNegotiation(res);
  };

  const currentOfferRent = negotiation ? negotiation.finalRent : selectedHouse.baseRent;
  const totalSignCost = currentOfferRent * (selectedHouse.depositMonths + 1);

  return (
    <div className="space-y-4 animate-pop-in">
      <div className="cream-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <img src="./assets/icons/rent.png" alt="看房" className="w-8 h-8 object-contain" />
            <div>
              <h2 className="text-xl font-black text-[#5A3E2B]">安居家 · 看房与装修</h2>
              <p className="text-xs text-[#8A6852]">{city.name}真实租房排雷与电子签约</p>
            </div>
          </div>
          <div className="flex gap-1.5">
            <button
              onClick={() => setTab('rent')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border-2 cursor-pointer ${
                tab === 'rent'
                  ? 'bg-[#FF9494] border-[#5A3E2B] text-white'
                  : 'bg-[#FFF8EE] border-[#DFBF9F] text-[#7A5943]'
              }`}
            >
              看房排雷 ({houses.length})
            </button>
            <button
              onClick={() => setTab('decor')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border-2 cursor-pointer ${
                tab === 'decor'
                  ? 'bg-[#FF9494] border-[#5A3E2B] text-white'
                  : 'bg-[#FFF8EE] border-[#DFBF9F] text-[#7A5943]'
              }`}
            >
              房间装修 ({game.lease?.furnitureIds.length ?? 0}/{FURNITURE_CATALOG.length})
            </button>
          </div>
        </div>

        {tab === 'rent' ? (
          <div className="space-y-4">
            {/* House Switcher Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {houses.map((h) => {
                const isSel = h.id === selectedHouse.id;
                const isCurrentLease = game.lease?.houseId === h.id;
                return (
                  <button
                    key={h.id}
                    onClick={() => selectHouseToView(h)}
                    className={`px-3 py-2 rounded-2xl border-2 text-left shrink-0 transition cursor-pointer ${
                      isSel
                        ? 'bg-[#FFE184] border-[#5A3E2B]'
                        : 'bg-[#FFFDF9] border-[#DFBF9F] hover:border-[#C8A17E]'
                    }`}
                  >
                    <div className="text-xs font-black text-[#5A3E2B]">
                      {isCurrentLease ? '🏠 ' : ''}
                      {h.district} · {h.houseType}
                    </div>
                    <div className="text-[11px] font-bold text-[#E97272] num-tabular">
                      ¥{h.baseRent}/月 · 通勤{h.commuteMinutes}分
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected House Card matching mockup Screen 4 */}
            <div className="cream-card-soft p-4 space-y-3.5">
              <div className="relative rounded-2xl overflow-hidden border-2 border-[#C8A17E]">
                <img
                  src={selectedHouse.sceneImage}
                  alt={selectedHouse.title}
                  className="w-full h-44 sm:h-52 object-cover"
                />
                <span className="absolute top-2.5 right-2.5 px-3 py-1 rounded-full bg-[#FFE184]/95 border border-[#5A3E2B] text-xs font-black text-[#5A3E2B]">
                  {selectedHouse.houseType} · 押{selectedHouse.depositMonths}付1
                </span>
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <div className="text-xl font-black text-[#E97272] num-tabular">
                    ¥{selectedHouse.baseRent.toLocaleString()}/月
                  </div>
                  <div className="text-sm font-black text-[#5A3E2B]">
                    {city.name} · {selectedHouse.title}
                  </div>
                  <div className="text-xs text-[#7A5943] mt-0.5">
                    📍 {selectedHouse.district} · 地铁通勤约 {selectedHouse.commuteMinutes} 分钟 · 电价 ¥
                    {selectedHouse.elecRate}/度
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedHouse.tags.map((t) => (
                    <span
                      key={t}
                      className="px-2.5 py-0.5 rounded-full bg-[#FFFDF9] border border-[#DFBF9F] text-[11px] font-bold text-[#6E503C]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              {/* 5-Probe Inspection Mini-Game */}
              <div className="bg-[#FFFDF9] rounded-2xl border-2 border-[#DFBF9F] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-[#5A3E2B]">
                    🔍 看房排雷侦查（剩余 {MAX_INSPECTION_PROBES - probedSpots.length}/5 次机会）
                  </span>
                </div>
                <p className="text-xs text-[#7A5943] bg-[#FFF8EE] p-2.5 rounded-xl border border-[#EAD3BA]">
                  {probeMsg}
                </p>

                <div className="grid grid-cols-5 gap-1.5">
                  {INSPECTION_SPOTS.map((spot) => {
                    const probed = probedSpots.includes(spot);
                    const hasHit = probed && discoveredDefects.some((d) => d.spot === spot);
                    return (
                      <button
                        key={`${selectedHouse.id}-${spot}`}
                        disabled={probed || probedSpots.length >= MAX_INSPECTION_PROBES}
                        onClick={() => handleProbe(spot)}
                        className={`py-1.5 px-1 rounded-xl border text-[11px] font-bold ${
                          hasHit
                            ? 'bg-[#FFD6D6] border-[#E97272] text-[#7A2020]'
                            : probed
                            ? 'bg-[#E5F6E8] border-[#82C692] text-[#2F5938]'
                            : probedSpots.length >= MAX_INSPECTION_PROBES
                            ? 'bg-[#F2EAE0] border-[#DFD2C3] text-[#AA9887]'
                            : 'bg-[#FFF5E6] border-[#C8A17E] text-[#5A3E2B] hover:bg-[#FFE184] cursor-pointer'
                        }`}
                      >
                        {hasHit ? '⚠️' : probed ? '✓ ' : ''}
                        {spot}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Discovered Defects as Bargaining Chips matching mockup */}
              <div className="bg-[#FFFDF9] rounded-2xl border-2 border-[#DFBF9F] p-3.5 space-y-2.5">
                <div className="text-xs font-black text-[#5A3E2B]">
                  发现的问题（勾选作为砍价筹码）：
                </div>
                {discoveredDefects.length > 0 ? (
                  <div className="space-y-2">
                    {discoveredDefects.map((def) => {
                      const checked = selectedChipIds.includes(def.id);
                      return (
                        <label
                          key={def.id}
                          className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#FFF6E9] border border-[#E5CCB2] cursor-pointer text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                setSelectedChipIds((prev) =>
                                  e.target.checked
                                    ? [...prev, def.id]
                                    : prev.filter((x) => x !== def.id)
                                );
                                setNegotiation(null);
                              }}
                              className="accent-[#E97272] w-4 h-4"
                            />
                            <div>
                              <div className="font-extrabold text-[#5A3E2B]">{def.label}</div>
                              <div className="text-[11px] text-[#8A6852]">{def.detail}</div>
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-[#FF9494] text-white text-[11px] font-black shrink-0 num-tabular">
                            砍价 -{def.rentDiscount}
                          </span>
                        </label>
                      );
                    })}
                    <label className="flex items-center gap-2 text-xs font-bold text-[#5A3E2B] pt-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={demandRepair}
                        onChange={(e) => {
                          setDemandRepair(e.target.checked);
                          setNegotiation(null);
                        }}
                        className="accent-[#94D3A2] w-4 h-4"
                      />
                      <span>同时要求房东入住前上门修好可修复的瑕疵（略减现金折扣）</span>
                    </label>
                  </div>
                ) : (
                  <div className="text-xs text-[#8A6852]">
                    尚未发现明显缺陷。你可以继续点上方部位排查，或者直接按报价谈判签约。
                  </div>
                )}

                {negotiation && (
                  <div className="p-3 rounded-xl bg-[#FFF3DC] border-2 border-[#C8A17E] flex items-start gap-2.5">
                    <img
                      src="./assets/npcs/landlady.png"
                      alt="房东阿姨"
                      className="w-10 h-10 rounded-xl bg-[#FFEED8] border border-[#C8A17E] object-contain shrink-0"
                    />
                    <div className="text-xs text-[#5A3E2B] font-semibold leading-relaxed">
                      {negotiation.reply}
                    </div>
                  </div>
                )}

                {/* Bottom Action Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-[#EAD3BA]">
                  <div className="text-xs">
                    <span className="text-[#8A6852] font-bold">当前协商报价：</span>
                    <span className="text-base font-black text-[#5A3E2B] num-tabular">
                      ¥{currentOfferRent}/月
                    </span>
                    <div className="text-[11px] text-[#8A6852] num-tabular">
                      签约需付：首月租+押金 = ¥{totalSignCost.toLocaleString()}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={handleBargain}
                      className="cream-btn px-4 py-2 bg-[#FFE184] text-[#5A3E2B] text-xs font-black"
                    >
                      🔨 去砍价
                    </button>
                    {game.lease?.houseId === selectedHouse.id ? (
                      <span className="px-4 py-2 rounded-full bg-[#94D3A2] border-2 border-[#5A3E2B] text-xs font-black text-[#26412B]">
                        ✓ 已入住本房
                      </span>
                    ) : (
                      <button
                        onClick={() => {
                          const res = signLease(
                            selectedHouse,
                            currentOfferRent,
                            discoveredDefects.map((d) => d.id),
                            negotiation?.repairedDefectIds ?? []
                          );
                          if (!res.ok && res.reason) {
                            setToast(res.reason);
                          }
                        }}
                        className="cream-btn px-4 py-2 bg-[#94D3A2] text-[#26412B] text-xs font-black"
                      >
                        ✍️ 签电子合同入住
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Furniture & Decoration Tab */
          <div className="space-y-3">
            {game.lease ? (
              <div className="p-3 rounded-2xl bg-[#E5F6E8] border border-[#82C692] text-xs font-bold text-[#2F5938] flex items-center justify-between">
                <span>
                  🏠 当前小窝：{game.lease.houseTitle}（舒适度加成 +{game.lease.comfortBonus}）
                </span>
                <span>购置家具会提升睡眠恢复与每天心情！</span>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-[#FFF3DC] border border-[#DFBF9F] text-xs font-bold text-[#7A5943]">
                💡 先签下租房合约，就能把喜欢的台灯、地毯和绿植搬进房间啦！
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {FURNITURE_CATALOG.map((item) => {
                const owned = game.lease?.furnitureIds.includes(item.id) ?? false;
                return (
                  <div
                    key={item.id}
                    className="cream-card-soft p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={item.icon}
                        alt={item.name}
                        className="w-11 h-11 rounded-xl bg-[#FFFDF9] border border-[#DFBF9F] p-1 object-contain shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-black text-[#5A3E2B]">{item.name}</div>
                        <div className="text-[11px] text-[#7A5943]">{item.description}</div>
                        <div className="text-[11px] font-extrabold text-[#4D9B5F] mt-0.5">
                          舒适度 +{item.comfortBonus}
                        </div>
                      </div>
                    </div>
                    {owned ? (
                      <span className="px-2.5 py-1 rounded-full bg-[#94D3A2] border border-[#5A3E2B] text-xs font-black shrink-0">
                        已布置
                      </span>
                    ) : (
                      <button
                        onClick={() => {
                          const res = buyFurniture(item.id);
                          if (!res.ok && res.reason) setToast(res.reason);
                        }}
                        className="cream-btn px-3 py-1.5 bg-[#FFE184] text-[#5A3E2B] text-xs font-black shrink-0 num-tabular"
                      >
                        ¥{item.price} 购置
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

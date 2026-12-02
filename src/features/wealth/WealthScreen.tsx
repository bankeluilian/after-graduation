import React, { useState } from 'react';
import { CITIES } from '../../content/cities';
import {
  INVESTMENT_PRODUCTS,
  LIFESTYLE_UPGRADES,
  PROPERTY_CATALOG,
  TRAVEL_PACKAGES,
  VEHICLE_CATALOG,
} from '../../content/wealth';
import { computePortfolioValue, computeTotalNetWorth } from '../../engine/economy';
import { getCityPropertyQuote } from '../../engine/wealth';
import { useGameStore } from '../../store/gameStore';

type WealthTab = 'property' | 'vehicle' | 'invest' | 'travel';

export const WealthScreen: React.FC = () => {
  const {
    game,
    buyProperty,
    prepayPropertyLoan,
    buyVehicle,
    investInProduct,
    redeemInvestmentProduct,
    bookTravel,
    buyLifestyleItem,
    setToast,
  } = useGameStore();

  const [tab, setTab] = useState<WealthTab>('property');
  const [investAmount, setInvestAmount] = useState<number>(5000);

  const city = CITIES[game.cityId];
  const liquidity = Math.round(game.accounts.cash + game.accounts.savings);
  const portfolioVal = computePortfolioValue(game);
  const portfolioCost = Object.values(game.investments).reduce((s, h) => s + h.principal, 0);
  const portfolioProfit = Math.round(portfolioVal - portfolioCost);
  const netWorth = computeTotalNetWorth(game);

  const hasRoadTripCar = Boolean(
    game.ownedVehicle &&
      (game.ownedVehicle.id === 'veh_suv' || game.ownedVehicle.id === 'veh_coupe')
  );

  const tabs: { id: WealthTab; label: string }[] = [
    { id: 'property', label: '🏠 买房置业' },
    { id: 'vehicle', label: '🚗 买车代步' },
    { id: 'invest', label: '📈 金融理财' },
    { id: 'travel', label: '✈️ 旅游与品质' },
  ];

  return (
    <div className="space-y-4 animate-pop-in">
      <div className="cream-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img src="./assets/icons/finance.png" alt="置业与享乐" className="w-8 h-8 object-contain" />
            <div>
              <h2 className="text-xl font-black text-[#5A3E2B]">城市置业 · 座驾 · 理财与游享</h2>
              <p className="text-xs text-[#8A6852]">
                {city.name}生活进阶 · 挣来的每分底气都能变成向往的房子、车子、收益与风景
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-xs num-tabular">
            <span className="px-3 py-1 rounded-full bg-[#FFEED8] border border-[#C8A17E] font-black text-[#5A3E2B]">
              可用现金+储蓄：¥{liquidity.toLocaleString()}
            </span>
            <span className="px-3 py-1 rounded-full bg-[#E5F6E8] border border-[#82C692] font-black text-[#26412B]">
              总净资产：¥{netWorth.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border-2 cursor-pointer transition ${
                tab === t.id
                  ? 'bg-[#FF9494] border-[#5A3E2B] text-white'
                  : 'bg-[#FFF8EE] border-[#DFBF9F] text-[#7A5943] hover:border-[#C8A17E]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* =============== 1. 买房置业 =============== */}
        {tab === 'property' && (
          <div className="space-y-4">
            {game.ownedProperty ? (
              <div className="cream-card-soft p-4 space-y-3 border-2 border-[#82C692]">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                  <img
                    src={game.ownedProperty.sceneImage}
                    alt={game.ownedProperty.title}
                    className="w-full sm:w-44 h-32 rounded-2xl object-cover border-2 border-[#C8A17E] shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#94D3A2] border border-[#5A3E2B] text-[11px] font-black text-[#26412B]">
                        🏡 我的自有房产
                      </span>
                      <span className="text-sm font-black text-[#5A3E2B]">
                        {game.ownedProperty.title}（{game.ownedProperty.area}㎡）
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs num-tabular">
                      <div className="bg-[#FFFDF9] rounded-xl border border-[#EAD3BA] p-2">
                        <div className="text-[10px] text-[#8A6852]">当前估值</div>
                        <div className="font-black text-[#4D9B5F]">
                          ¥{game.ownedProperty.marketValue.toLocaleString()}
                        </div>
                      </div>
                      <div className="bg-[#FFFDF9] rounded-xl border border-[#EAD3BA] p-2">
                        <div className="text-[10px] text-[#8A6852]">待还房贷</div>
                        <div className="font-black text-[#E97272]">
                          ¥{game.ownedProperty.loanRemaining.toLocaleString()}
                        </div>
                      </div>
                      <div className="bg-[#FFFDF9] rounded-xl border border-[#EAD3BA] p-2">
                        <div className="text-[10px] text-[#8A6852]">月供 / 物业费</div>
                        <div className="font-black text-[#5A3E2B]">
                          ¥{game.ownedProperty.monthlyMortgage} + ¥{game.ownedProperty.monthlyPropertyFee}
                        </div>
                      </div>
                      <div className="bg-[#FFFDF9] rounded-xl border border-[#EAD3BA] p-2">
                        <div className="text-[10px] text-[#8A6852]">居住舒适加成</div>
                        <div className="font-black text-[#5A3E2B]">
                          +{game.ownedProperty.comfortBonus}
                        </div>
                      </div>
                    </div>

                    {game.ownedProperty.loanRemaining > 0 ? (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          onClick={() => {
                            const res = prepayPropertyLoan(10000);
                            if (!res.ok && res.reason) setToast(res.reason);
                          }}
                          className="cream-btn px-3 py-1.5 bg-[#FFE184] text-[#5A3E2B] text-xs font-black num-tabular"
                        >
                          提前还本金 ¥10,000
                        </button>
                        <button
                          onClick={() => {
                            const res = prepayPropertyLoan(game.ownedProperty!.loanRemaining);
                            if (!res.ok && res.reason) setToast(res.reason);
                          }}
                          className="cream-btn px-3 py-1.5 bg-[#94D3A2] text-[#26412B] text-xs font-black num-tabular"
                        >
                          一键结清余贷 ¥{game.ownedProperty.loanRemaining.toLocaleString()}
                        </button>
                      </div>
                    ) : (
                      <div className="text-xs font-extrabold text-[#2F5938]">
                        ✓ 房贷已全部结清，每月只需象征性缴纳 ¥{game.ownedProperty.monthlyPropertyFee} 物业费！
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-[#FFF3DC] border border-[#DFBF9F] text-xs font-bold text-[#7A5943]">
                💡 公积金账户目前有{' '}
                <strong className="text-[#4D9B5F] num-tabular">
                  ¥{game.accounts.housingFund.toLocaleString()}
                </strong>
                ，买房时可 <strong>直接全额冲抵首付款</strong>！拥有自己的房子后不再缴纳房租，退租押金也会自动退回。
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {PROPERTY_CATALOG.map((prop) => {
                const isOwned = game.ownedProperty?.id === prop.id;
                const mort = getCityPropertyQuote(
                  prop,
                  game.cityId,
                  game.accounts.housingFund,
                  'mortgage'
                );
                const full = getCityPropertyQuote(
                  prop,
                  game.cityId,
                  game.accounts.housingFund,
                  'full'
                );
                return (
                  <div key={prop.id} className="cream-card-soft p-3.5 flex flex-col justify-between gap-3">
                    <div className="space-y-2.5">
                      <div className="relative rounded-2xl overflow-hidden border-2 border-[#C8A17E]">
                        <img
                          src={prop.sceneImage}
                          alt={prop.title}
                          className="w-full h-36 object-cover"
                        />
                        <span className="absolute top-2 right-2 px-2.5 py-0.5 rounded-full bg-[#FFE184]/95 border border-[#5A3E2B] text-[11px] font-black text-[#5A3E2B]">
                          {prop.tierName}
                        </span>
                      </div>

                      <div>
                        <div className="text-base font-black text-[#5A3E2B]">{prop.title}</div>
                        <div className="text-sm font-black text-[#E97272] num-tabular">
                          {city.name}总价 ¥{mort.totalPrice.toLocaleString()}
                        </div>
                        <p className="text-[11px] text-[#7A5943] mt-1 leading-relaxed">
                          {prop.description}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {prop.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded-full bg-[#FFFDF9] border border-[#DFBF9F] text-[10px] font-bold text-[#6E503C]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      <div className="bg-[#FFFDF9] rounded-xl border border-[#EAD3BA] p-2.5 text-[11px] space-y-0.5 num-tabular">
                        <div className="flex justify-between">
                          <span className="text-[#8A6852]">两成首付需现金：</span>
                          <span className="font-black text-[#5A3E2B]">
                            ¥{mort.cashNeeded.toLocaleString()}
                            {mort.housingFundUsed > 0 ? ` (公积金已抵¥${mort.housingFundUsed.toLocaleString()})` : ''}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#8A6852]">参考月供 / 舒适度：</span>
                          <span className="font-bold text-[#4D9B5F]">
                            ¥{mort.monthlyMortgage}/月 · +{prop.comfortBonus}
                          </span>
                        </div>
                      </div>
                    </div>

                    {isOwned ? (
                      <span className="w-full text-center py-2 rounded-full bg-[#94D3A2] border-2 border-[#5A3E2B] text-xs font-black text-[#26412B]">
                        ✓ 当前已入住此房产
                      </span>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => {
                            const res = buyProperty(prop.id, 'mortgage');
                            if (!res.ok && res.reason) setToast(res.reason);
                          }}
                          className="cream-btn py-2 px-2 bg-[#FFE184] text-[#5A3E2B] text-xs font-black"
                        >
                          {game.ownedProperty ? '置换按揭' : '首付按揭'}
                        </button>
                        <button
                          onClick={() => {
                            const res = buyProperty(prop.id, 'full');
                            if (!res.ok && res.reason) setToast(res.reason);
                          }}
                          title={`全款需现金 ¥${full.cashNeeded.toLocaleString()}`}
                          className="cream-btn py-2 px-2 bg-[#94D3A2] text-[#26412B] text-xs font-black"
                        >
                          全款购置
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* =============== 2. 买车代步 =============== */}
        {tab === 'vehicle' && (
          <div className="space-y-4">
            {game.ownedVehicle ? (
              <div className="cream-card-soft p-3.5 border-2 border-[#82C692] flex flex-col sm:flex-row sm:items-center gap-3.5">
                <img
                  src={game.ownedVehicle.sceneImage}
                  alt={game.ownedVehicle.name}
                  className="w-full sm:w-40 h-28 rounded-2xl object-cover border-2 border-[#C8A17E] shrink-0"
                />
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#94D3A2] border border-[#5A3E2B] text-[11px] font-black text-[#26412B]">
                      🚗 我的座驾
                    </span>
                    <span className="text-sm font-black text-[#5A3E2B]">{game.ownedVehicle.name}</span>
                  </div>
                  <p className="text-[#7A5943]">{game.ownedVehicle.description}</p>
                  <div className="font-bold text-[#4D9B5F] num-tabular">
                    估值 ¥{game.ownedVehicle.marketValue.toLocaleString()}（升级新车可直接 75 折置换抵扣 ¥
                    {Math.round(game.ownedVehicle.marketValue * 0.75).toLocaleString()}） · 月养护 ¥
                    {game.ownedVehicle.monthlyUpkeep}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-[#FFF3DC] border border-[#DFBF9F] text-xs font-bold text-[#7A5943]">
                💡 买一台属于自己的小车或电摩，不仅大幅省去通勤费、下雨天不挤地铁，还能解锁周末自驾优惠与每日心情加成！
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {VEHICLE_CATALOG.map((veh) => {
                const isOwned = game.ownedVehicle?.id === veh.id;
                const tradeIn = game.ownedVehicle
                  ? Math.round(game.ownedVehicle.marketValue * 0.75)
                  : 0;
                const netPay = Math.max(0, veh.price - tradeIn);
                return (
                  <div key={veh.id} className="cream-card-soft p-3.5 flex flex-col justify-between gap-3">
                    <div className="flex gap-3">
                      <img
                        src={veh.sceneImage}
                        alt={veh.name}
                        className="w-24 h-20 rounded-xl object-cover border border-[#C8A17E] shrink-0"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded-full bg-[#FFE184] border border-[#C8A17E] text-[10px] font-black text-[#5A3E2B]">
                            {veh.tierName}
                          </span>
                          <span className="text-sm font-black text-[#5A3E2B]">{veh.name}</span>
                        </div>
                        <div className="text-xs font-black text-[#E97272] num-tabular">
                          指导价 ¥{veh.price.toLocaleString()}
                          {tradeIn > 0 && !isOwned && (
                            <span className="text-[#4D9B5F] ml-1.5">
                              (置换只需 ¥{netPay.toLocaleString()})
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#7A5943]">{veh.description}</p>
                        <div className="text-[11px] font-extrabold text-[#4D9B5F]">
                          ✦ {veh.perkSummary} · 月养 ¥{veh.monthlyUpkeep}
                        </div>
                      </div>
                    </div>

                    {isOwned ? (
                      <span className="w-full text-center py-1.5 rounded-full bg-[#94D3A2] border border-[#5A3E2B] text-xs font-black text-[#26412B]">
                        ✓ 当前座驾
                      </span>
                    ) : (
                      <button
                        onClick={() => {
                          const res = buyVehicle(veh.id);
                          if (!res.ok && res.reason) setToast(res.reason);
                        }}
                        className="cream-btn w-full py-2 bg-[#FFE184] text-[#5A3E2B] text-xs font-black num-tabular"
                      >
                        {tradeIn > 0 ? `置换升级（付 ¥${netPay.toLocaleString()}）` : `全款提车（¥${veh.price.toLocaleString()}）`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* =============== 3. 金融理财 =============== */}
        {tab === 'invest' && (
          <div className="space-y-4">
            <div className="cream-card-soft p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2 num-tabular">
                <span className="px-2.5 py-1 rounded-full bg-[#FFFDF9] border border-[#C8A17E] font-black text-[#5A3E2B]">
                  📊 都市综合指数：{game.marketIndex.toFixed(1)}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#FFFDF9] border border-[#C8A17E] font-black text-[#5A3E2B]">
                  持仓总市值：¥{portfolioVal.toLocaleString()}
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full border font-black ${
                    portfolioProfit >= 0
                      ? 'bg-[#E5F6E8] border-[#82C692] text-[#285633]'
                      : 'bg-[#FFE4E4] border-[#E97272] text-[#7A2020]'
                  }`}
                >
                  累计盈亏：{portfolioProfit >= 0 ? '+' : ''}¥{portfolioProfit.toLocaleString()}
                </span>
              </div>
              <span className="text-[11px] font-bold text-[#7A5943]">
                理财规划 Lv.{game.skills.finance.level}（每日跨天按市场结算）
              </span>
            </div>

            {/* Investment amount preset strip */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-black text-[#5A3E2B]">单笔申购金额：</span>
              {[500, 1000, 5000, 20000, 50000].map((amt) => (
                <button
                  key={amt}
                  onClick={() => setInvestAmount(amt)}
                  className={`px-2.5 py-1 rounded-full border font-black cursor-pointer num-tabular ${
                    investAmount === amt
                      ? 'bg-[#FFE184] border-[#5A3E2B] text-[#5A3E2B]'
                      : 'bg-[#FFFDF9] border-[#DFBF9F] text-[#7A5943]'
                  }`}
                >
                  ¥{amt.toLocaleString()}
                </button>
              ))}
              <input
                type="number"
                min={100}
                step={500}
                value={investAmount}
                onChange={(e) => setInvestAmount(Math.max(100, Number(e.target.value)))}
                className="w-24 px-2 py-1 rounded-xl bg-[#FFFDF9] border border-[#C8A17E] font-black num-tabular"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {INVESTMENT_PRODUCTS.map((prod) => {
                const holding = game.investments[prod.id];
                const riskBg =
                  prod.risk === 'low'
                    ? '#E5F6E8'
                    : prod.risk === 'medium'
                    ? '#FFEED8'
                    : '#FFE2E2';
                return (
                  <div key={prod.id} className="cream-card-soft p-3.5 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-black text-[#5A3E2B]">{prod.name}</span>
                        <span
                          style={{ backgroundColor: riskBg }}
                          className="px-2 py-0.5 rounded-full border border-[#C8A17E] text-[10px] font-black text-[#5A3E2B] shrink-0"
                        >
                          {prod.expectedAnnualPct}
                        </span>
                      </div>
                      <div className="text-[11px] font-bold text-[#8A6852]">{prod.categoryLabel}</div>
                      <p className="text-xs text-[#6E503C]">{prod.description}</p>

                      {holding && (
                        <div className="bg-[#FFFDF9] rounded-xl border border-[#EAD3BA] p-2.5 text-[11px] space-y-0.5 num-tabular">
                          <div className="flex justify-between">
                            <span className="text-[#8A6852]">当前持仓市值：</span>
                            <span className="font-black text-[#5A3E2B]">
                              ¥{holding.currentValue.toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#8A6852]">累计收益 / 昨日涨跌：</span>
                            <span
                              className={`font-black ${
                                holding.cumulativeProfit >= 0 ? 'text-[#4D9B5F]' : 'text-[#E97272]'
                              }`}
                            >
                              {holding.cumulativeProfit >= 0 ? '+' : ''}¥
                              {holding.cumulativeProfit.toLocaleString()} (
                              {holding.lastDailyPct >= 0 ? '+' : ''}
                              {holding.lastDailyPct}%)
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => {
                          const buyAmt = Math.max(prod.minAmount, investAmount);
                          const res = investInProduct(prod.id, buyAmt);
                          if (!res.ok && res.reason) setToast(res.reason);
                        }}
                        className="cream-btn flex-1 py-1.5 px-3 bg-[#FFE184] text-[#5A3E2B] text-xs font-black num-tabular"
                      >
                        申购 ¥{Math.max(prod.minAmount, investAmount).toLocaleString()}
                      </button>
                      {holding && (
                        <>
                          <button
                            onClick={() => {
                              const res = redeemInvestmentProduct(prod.id, 0.5);
                              if (!res.ok && res.reason) setToast(res.reason);
                            }}
                            className="cream-btn py-1.5 px-2.5 bg-[#FFFDF9] text-[#5A3E2B] text-xs font-black"
                          >
                            赎回50%
                          </button>
                          <button
                            onClick={() => {
                              const res = redeemInvestmentProduct(prod.id, 1);
                              if (!res.ok && res.reason) setToast(res.reason);
                            }}
                            className="cream-btn py-1.5 px-2.5 bg-[#94D3A2] text-[#26412B] text-xs font-black"
                          >
                            全部落袋
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* =============== 4. 旅游与品质消费 =============== */}
        {tab === 'travel' && (
          <div className="space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="text-sm font-black text-[#5A3E2B]">
                  ✈️ 说走就走的治愈旅行（已打卡 {game.travelCount} 次）
                </h3>
                {hasRoadTripCar && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E5F6E8] border border-[#82C692] text-[11px] font-black text-[#26412B]">
                    🚗 自驾座驾生效：指定国内行程享 85 折！
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {TRAVEL_PACKAGES.map((pkg) => {
                  const discounted = Boolean(pkg.selfDriveDiscountable && hasRoadTripCar);
                  const finalPrice = discounted ? Math.round(pkg.price * 0.85) : pkg.price;
                  return (
                    <div key={pkg.id} className="cream-card-soft p-3.5 flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <div className="relative rounded-2xl overflow-hidden border border-[#C8A17E]">
                          <img
                            src={pkg.sceneImage}
                            alt={pkg.title}
                            className="w-full h-32 object-cover"
                          />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#FFFDF9]/92 border border-[#8A6852] text-[10px] font-black text-[#5A3E2B]">
                            📍 {pkg.destination}
                          </span>
                          <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#FFE184]/95 border border-[#5A3E2B] text-[10px] font-black text-[#5A3E2B]">
                            {pkg.daysLabel}
                          </span>
                        </div>

                        <div>
                          <div className="text-sm font-black text-[#5A3E2B]">{pkg.title}</div>
                          <p className="text-xs text-[#7A5943] mt-0.5">{pkg.description}</p>
                        </div>

                        <div className="text-[11px] font-bold text-[#4D9B5F]">
                          ✦ 心情+{pkg.statsBoost.mood} · 压力{pkg.statsBoost.stress} · 体力+
                          {pkg.statsBoost.energy} · 情绪韧性+{pkg.resilienceXp} · 收录相册明信片
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          const res = bookTravel(pkg.id);
                          if (!res.ok && res.reason) setToast(res.reason);
                        }}
                        className="cream-btn w-full py-2 bg-[#FFE184] text-[#5A3E2B] text-xs font-black num-tabular"
                      >
                        出发度假（{discounted ? `自驾85折 ¥${finalPrice.toLocaleString()}` : `¥${finalPrice.toLocaleString()}`}）
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-[#EAD3BA]">
              <h3 className="text-sm font-black text-[#5A3E2B]">
                ✨ 高阶人生质感与心意消费（永久成长与资产升级）
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {LIFESTYLE_UPGRADES.map((item) => {
                  const unlocked = game.purchasedLifestyleIds.includes(item.id);
                  return (
                    <div key={item.id} className="cream-card-soft p-3.5 flex flex-col justify-between gap-2.5">
                      <div className="flex items-start gap-3">
                        <img
                          src={item.icon}
                          alt={item.title}
                          className="w-11 h-11 rounded-xl bg-[#FFFDF9] border border-[#DFBF9F] p-1.5 object-contain shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-2 py-0.5 rounded-full bg-[#FFEED8] border border-[#DFBF9F] text-[10px] font-black text-[#5A3E2B]">
                              {item.badge}
                            </span>
                            <span className="text-sm font-black text-[#5A3E2B]">{item.title}</span>
                          </div>
                          <p className="text-xs text-[#7A5943] mt-1">{item.description}</p>
                          <div className="text-[11px] font-extrabold text-[#4D9B5F] mt-1">
                            ✦ {item.perkSummary}
                          </div>
                        </div>
                      </div>

                      {unlocked ? (
                        <span className="w-full text-center py-1.5 rounded-full bg-[#94D3A2] border border-[#5A3E2B] text-xs font-black text-[#26412B]">
                          ✓ 已拥有此品质升级
                        </span>
                      ) : (
                        <button
                          onClick={() => {
                            const res = buyLifestyleItem(item.id);
                            if (!res.ok && res.reason) setToast(res.reason);
                          }}
                          className="cream-btn w-full py-2 bg-[#FF9494] text-white text-xs font-black num-tabular"
                        >
                          购置升级（¥{item.price.toLocaleString()}）
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

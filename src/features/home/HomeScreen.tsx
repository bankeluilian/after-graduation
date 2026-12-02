import React from 'react';
import { CITIES } from '../../content/cities';
import { HOUSE_LISTINGS } from '../../content/houses';
import { FURNITURE_CATALOG } from '../../content/items';
import { NPC_PROFILES } from '../../content/npcs';
import { LIFE_QUESTS } from '../../content/quests';
import { MONTH_THEMES } from '../../engine/clock';
import { summarizeMonthLedger } from '../../engine/economy';
import { getRoomComfortTier } from '../../engine/housing';
import { ProtagonistAvatar, StatBar } from '../../components/CreamUi';
import { useGameStore } from '../../store/gameStore';

export const HomeScreen: React.FC = () => {
  const { game, setActiveScreen, claimLifeQuest } = useGameStore();
  const city = CITIES[game.cityId];
  const monthSummary = summarizeMonthLedger(game.ledger, game.year, game.month);
  const budgetLeft = Math.round(game.monthlyBudget - monthSummary.totalExpense);
  const theme = MONTH_THEMES[game.month];
  const livingInOwnedHome =
    game.ownedProperty !== null && game.ownedProperty.cityId === game.cityId;
  const leasedHouse = game.lease
    ? HOUSE_LISTINGS.find((h) => h.id === game.lease!.houseId)
    : undefined;
  const roomBackdrop = livingInOwnedHome
    ? game.ownedProperty!.sceneImage
    : leasedHouse?.sceneImage ??
      (game.lease ? './assets/scenes/rental_cozy.png' : './assets/scenes/room_thumb.png');
  const activeComfortBonus = livingInOwnedHome
    ? game.ownedProperty!.comfortBonus
    : game.lease?.comfortBonus;
  const comfortTier = activeComfortBonus !== undefined ? getRoomComfortTier(activeComfortBonus) : null;

  const furnitureBadges = (
    (livingInOwnedHome ? game.ownedProperty!.furnitureIds : game.lease?.furnitureIds) ?? []
  )
    .map((id) => FURNITURE_CATALOG.find((f) => f.id === id))
    .filter(Boolean);

  const visibleQuests = LIFE_QUESTS.filter((q) => !game.claimedQuestIds.includes(q.id))
    .sort((a, b) => Number(b.isCompleted(game)) - Number(a.isCompleted(game)))
    .slice(0, 3);

  return (
    <div className="space-y-4 animate-pop-in">
      {/* Main Room Card (faithful to mockup screen 1) */}
      <div className="cream-card p-3.5 sm:p-4">
        <div className="relative rounded-2xl overflow-hidden border-2 border-[#C8A17E] bg-[#FFF2DF]">
          <img
            src={roomBackdrop}
            alt="当前住所"
            className="w-full h-60 sm:h-72 object-cover"
          />

          {/* Top-left floating quick rail matching mockup */}
          <div className="absolute left-2.5 top-2 flex flex-col gap-1 sm:gap-1.5">
            {[
              { screen: 'wealth' as const, icon: './assets/icons/life.png', label: '置业游' },
              { screen: 'secondhand' as const, icon: './assets/icons/shop.png', label: '背包' },
              { screen: 'skills' as const, icon: './assets/icons/skill.png', label: '技能' },
              { screen: 'social' as const, icon: './assets/icons/social.png', label: '人际' },
              { screen: 'album' as const, icon: './assets/icons/album.png', label: '相册' },
              { screen: 'gov' as const, icon: './assets/icons/growth.png', label: '政务' },
            ].map((btn) => (
              <button
                key={btn.label}
                onClick={() => setActiveScreen(btn.screen)}
                className="flex items-center gap-1.5 px-2 py-0.5 sm:py-1 rounded-full bg-[#FFFDF9]/92 border-[1.5px] border-[#8A6852] shadow-xs hover:scale-105 transition-transform cursor-pointer"
              >
                <img src={btn.icon} alt={btn.label} className="w-4 h-4 sm:w-5 sm:h-5 object-contain" />
                <span className="text-[11px] font-extrabold text-[#5A3E2B] pr-1">{btn.label}</span>
              </button>
            ))}
          </div>

          {/* Top-right room status badge */}
          <div className="absolute right-2.5 top-2.5 flex flex-col items-end gap-1.5">
            <button
              onClick={() => setActiveScreen(livingInOwnedHome ? 'wealth' : 'housing')}
              className="px-3 py-1 rounded-full bg-[#FFFDF9]/92 border-[1.5px] border-[#8A6852] text-xs font-extrabold text-[#5A3E2B] hover:scale-105 transition-transform cursor-pointer"
            >
              {livingInOwnedHome
                ? `🏡 自有 · ${game.ownedProperty!.title}`
                : game.lease
                ? `🏠 ${game.lease.houseTitle}`
                : '🛏️ 过渡青年旅舍'}
            </button>
            {comfortTier && activeComfortBonus !== undefined && (
              <span
                style={{ backgroundColor: comfortTier.badgeBg }}
                className="px-2.5 py-0.5 rounded-full border border-[#8A6852] text-[11px] font-extrabold text-[#5A3E2B]"
              >
                {comfortTier.emoji} {comfortTier.label} · 舒适+{activeComfortBonus}
              </span>
            )}
            {game.partnerNpcId && (
              <button
                onClick={() => setActiveScreen('social')}
                className="px-2.5 py-0.5 rounded-full bg-[#FFE2E8]/95 border border-[#E97272] text-[11px] font-extrabold text-[#7A2020] cursor-pointer hover:scale-105 transition-transform"
              >
                💞 与{NPC_PROFILES[game.partnerNpcId]?.name.split('（')[0]}同居
              </button>
            )}
            {game.ownedVehicle && (
              <button
                onClick={() => setActiveScreen('wealth')}
                className="px-2.5 py-0.5 rounded-full bg-[#E5F6E8]/95 border border-[#4D9B5F] text-[11px] font-extrabold text-[#26412B] cursor-pointer hover:scale-105 transition-transform"
              >
                🚗 {game.ownedVehicle.name}
              </button>
            )}
            {theme && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#FFE184]/95 border border-[#8A6852] text-[11px] font-bold text-[#5A3E2B]">
                ✨ {theme.title}
              </span>
            )}
          </div>

          {/* Placed furniture & adopted pet overlays */}
          <div className="absolute left-24 sm:left-28 bottom-2.5 right-2.5 flex items-end justify-between pointer-events-none">
            <div className="hidden sm:flex flex-wrap gap-1">
              {furnitureBadges.map((f) => (
                <span
                  key={f!.id}
                  className="px-2 py-0.5 rounded-full bg-[#FFFDF9]/90 border border-[#C8A17E] text-[10px] font-bold text-[#5A3E2B] flex items-center gap-1"
                >
                  <img src={f!.icon} alt={f!.name} className="w-3.5 h-3.5 object-contain" />
                  {f!.name.slice(0, 4)}
                </span>
              ))}
            </div>

            {game.pet.adopted && (
              <div className="pointer-events-auto ml-auto flex items-center gap-1.5 bg-[#FFFDF9]/95 border-2 border-[#5A3E2B] rounded-full px-2.5 py-1 shadow-sm animate-float-slow">
                <img src="./assets/stickers/cat_peek.png" alt={game.pet.name} className="w-8 h-6 object-contain" />
                <span className="text-xs font-black text-[#5A3E2B]">{game.pet.name}</span>
              </div>
            )}
          </div>
        </div>

        {/* Mobile-friendly furniture chips row below room scene */}
        {furnitureBadges.length > 0 && (
          <div className="flex sm:hidden flex-wrap gap-1 mt-2">
            {furnitureBadges.map((f) => (
              <span
                key={f!.id}
                className="px-2 py-0.5 rounded-full bg-[#FFF5E6] border border-[#C8A17E] text-[10px] font-bold text-[#5A3E2B] flex items-center gap-1"
              >
                <img src={f!.icon} alt={f!.name} className="w-3.5 h-3.5 object-contain" />
                {f!.name.slice(0, 5)}
              </span>
            ))}
          </div>
        )}

        {/* Character Info + 3 Core Bars + Extra Status */}
        <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-center">
          <div className="sm:col-span-5 flex items-center gap-3">
            <ProtagonistAvatar stats={game.stats} hasEvent={Boolean(game.pendingEvent)} size={68} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-base font-black text-[#5A3E2B]">{game.character.name}</span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FFEED8] border border-[#DFBF9F]">
                  {game.character.age}岁 · 应届生
                </span>
              </div>
              <div className="text-xs text-[#7A5943] font-bold mt-0.5">
                📍 城市：{city.name} · {game.job ? `💼 ${game.job.companyName}` : '🔍 求职探索中'}
              </div>
              <div className="flex items-center gap-2 mt-1 text-[11px] font-bold text-[#8A6852]">
                <span>🍚 饱腹 {game.stats.hunger}</span>
                <span>✨ 卫生 {game.stats.hygiene}</span>
                <span>🌙 压力 {game.stats.stress}</span>
              </div>
            </div>
          </div>

          <div className="sm:col-span-7 space-y-1.5">
            <StatBar label="心态" icon="❤️" value={game.stats.mood} color="#FF9494" />
            <StatBar label="体力" icon="⚡" value={game.stats.energy} color="#FFE184" />
            <StatBar label="健康" icon="✚" value={game.stats.health} color="#94D3A2" />
          </div>
        </div>

        {/* Bottom 3 Economy Summary Pills matching mockup */}
        <div className="grid grid-cols-3 gap-2 mt-3.5 text-center">
          <button
            onClick={() => setActiveScreen('finance')}
            className="cream-card-soft py-2 px-1.5 hover:bg-[#FFEED8] transition cursor-pointer"
          >
            <div className="text-[11px] text-[#8A6852] font-bold whitespace-nowrap">总存款(现+储)</div>
            <div className="text-sm font-black text-[#5A3E2B] num-tabular whitespace-nowrap">
              ¥{(game.accounts.cash + game.accounts.savings).toLocaleString()}
            </div>
          </button>
          <button
            onClick={() => setActiveScreen('finance')}
            className="cream-card-soft py-2 px-1.5 hover:bg-[#FFEED8] transition cursor-pointer"
          >
            <div className="text-[11px] text-[#8A6852] font-bold whitespace-nowrap">本月预算剩余</div>
            <div
              className={`text-sm font-black num-tabular whitespace-nowrap ${
                budgetLeft >= 0 ? 'text-[#4D9B5F]' : 'text-[#E97272]'
              }`}
            >
              ¥{budgetLeft.toLocaleString()}
            </div>
          </button>
          <button
            onClick={() => setActiveScreen(livingInOwnedHome ? 'wealth' : 'housing')}
            className="cream-card-soft py-2 px-1.5 hover:bg-[#FFEED8] transition cursor-pointer"
          >
            <div className="text-[11px] text-[#8A6852] font-bold whitespace-nowrap">
              {livingInOwnedHome ? '自有产权' : '居住周期'}
            </div>
            <div className="text-sm font-black text-[#5A3E2B] num-tabular whitespace-nowrap">
              {livingInOwnedHome
                ? game.ownedProperty!.loanRemaining > 0
                  ? `余贷 ¥${Math.round(game.ownedProperty!.loanRemaining / 1000)}k`
                  : '全款自有 🏡'
                : game.lease
                ? `剩 ${game.lease.daysUntilDue} 天`
                : '未签约租房'}
            </div>
          </button>
        </div>
      </div>

      {/* Interactive Milestone Quest Goals */}
      {visibleQuests.length > 0 && (
        <div className="cream-card p-3.5 sm:p-4 space-y-2.5">
          <div className="flex items-center justify-between flex-wrap gap-1">
            <h3 className="text-sm font-black text-[#5A3E2B]">
              🎯 毕业成长清单（领赏金 {game.claimedQuestIds.length}/{LIFE_QUESTS.length}）
            </h3>
            <span className="text-[11px] font-bold text-[#8A6852]">
              完成目标立领现金与心情补贴！
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {visibleQuests.map((q) => {
              const done = q.isCompleted(game);
              return (
                <div
                  key={q.id}
                  className={`p-3 rounded-2xl border-2 flex flex-col justify-between gap-2 ${
                    done
                      ? 'bg-[#EAF8ED] border-[#4D9B5F]'
                      : 'bg-[#FFFDF9] border-[#EAD3BA]'
                  }`}
                >
                  <div>
                    <div className="text-xs font-black text-[#5A3E2B] flex items-center gap-1">
                      <span>{done ? '✅' : '🌱'}</span>
                      <span>{q.title}</span>
                    </div>
                    <p className="text-[11px] text-[#7A5943] mt-0.5 leading-snug">
                      {q.description}
                    </p>
                  </div>
                  {done ? (
                    <button
                      onClick={() => claimLifeQuest(q.id)}
                      className="cream-btn w-full py-1.5 bg-[#94D3A2] text-[#26412B] text-xs font-black"
                    >
                      🎁 领取 {q.rewardText}
                    </button>
                  ) : (
                    <div className="text-[10px] font-extrabold text-[#E97272] bg-[#FFF5E6] px-2 py-1 rounded-lg border border-[#EAD3BA] text-center">
                      奖励：{q.rewardText}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Contextual Newcomer / Goal Prompt + Quick Function Tiles */}
      <div className="cream-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-[#5A3E2B]">📌 今日生活快捷入口</h3>
          <span className="text-xs text-[#8A6852] font-bold">
            已安排 {Object.values(game.dayPlan).filter(Boolean).length}/4 时段
          </span>
        </div>

        {/* Smart onboarding hint */}
        {((!game.lease && !livingInOwnedHome) || !game.job) && (
          <div className="p-3 rounded-2xl bg-[#FFF6DF] border border-[#E6C78B] text-xs text-[#6B4B2B] flex items-center justify-between gap-2">
            <span>
              💡 <strong>初期指南：</strong>
              {!game.lease && !livingInOwnedHome
                ? '目前暂住日结青旅每天扣费，建议先打开「看房租房」排查砍价租下一套小窝；'
                : '已经安家落户啦！'}
              {!game.job ? ' 同时去「找工作」投递简历参加面试，才有稳定工资和五险一金哦！' : ''}
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            onClick={() => setActiveScreen('schedule')}
            className="cream-card-soft p-3 flex flex-col items-center text-center hover:bg-[#FFEED8] cursor-pointer transition"
          >
            <img src="./assets/icons/schedule.png" alt="日程" className="w-10 h-10 object-contain mb-1" />
            <span className="text-xs font-black text-[#5A3E2B]">安排今日日程</span>
            <span className="text-[10px] text-[#8A6852]">推进时间与生活</span>
          </button>

          <button
            onClick={() => setActiveScreen('jobs')}
            className="cream-card-soft p-3 flex flex-col items-center text-center hover:bg-[#FFEED8] cursor-pointer transition"
          >
            <img src="./assets/icons/job.png" alt="找工作" className="w-10 h-10 object-contain mb-1" />
            <span className="text-xs font-black text-[#5A3E2B]">
              {game.job ? '职场与维权' : '找工作面试'}
            </span>
            <span className="text-[10px] text-[#8A6852]">
              {game.job ? `月薪 ¥${game.job.monthlySalary}` : '招聘通应届岗位'}
            </span>
          </button>

          <button
            onClick={() => setActiveScreen('housing')}
            className="cream-card-soft p-3 flex flex-col items-center text-center hover:bg-[#FFEED8] cursor-pointer transition"
          >
            <img src="./assets/icons/rent.png" alt="看房" className="w-10 h-10 object-contain mb-1" />
            <span className="text-xs font-black text-[#5A3E2B]">
              {game.lease ? '装修与续租' : '看房排雷砍价'}
            </span>
            <span className="text-[10px] text-[#8A6852]">
              {game.lease ? '添置家居好物' : '5次排查避坑'}
            </span>
          </button>

          <button
            onClick={() => setActiveScreen('shop')}
            className="cream-card-soft p-3 flex flex-col items-center text-center hover:bg-[#FFEED8] cursor-pointer transition"
          >
            <img src="./assets/icons/life.png" alt="生活商城" className="w-10 h-10 object-contain mb-1" />
            <span className="text-xs font-black text-[#5A3E2B]">逛超市与买菜</span>
            <span className="text-[10px] text-[#8A6852]">晚间生鲜7折优惠</span>
          </button>
        </div>
      </div>
    </div>
  );
};

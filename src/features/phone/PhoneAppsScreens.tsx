import React, { useState } from 'react';
import { CITIES } from '../../content/cities';
import { MALL_ITEMS } from '../../content/items';
import { NPC_PROFILES } from '../../content/npcs';
import { CAPSULE_PRIZES, CapsulePrizeDef } from '../../content/quests';
import { CityId } from '../../engine/types';
import { settleAnnualTax, computeTotalNetWorth } from '../../engine/economy';
import { ActiveScreen, useGameStore } from '../../store/gameStore';

// ================== 1. 手机桌面（15款原创虚拟APP） ==================
export const PhoneDesktopScreen: React.FC = () => {
  const { game, setActiveScreen } = useGameStore();
  const unreadChats = game.chatMessages.filter((m) => m.choices && !m.resolvedChoiceId).length;

  const apps: {
    title: string;
    subtitle: string;
    icon: string;
    screen: ActiveScreen;
    badge?: number;
    bg: string;
  }[] = [
    { title: '招聘通', subtitle: '求职·面试', icon: './assets/icons/job.png', screen: 'jobs', bg: '#FFE8D6' },
    { title: '安居家', subtitle: '看房·租房', icon: './assets/icons/rent.png', screen: 'housing', bg: '#FFE2E2' },
    { title: '置业·理财', subtitle: '买房买车基金', icon: './assets/icons/finance.png', screen: 'wealth', bg: '#FFEED8' },
    {
      title: '社交圈',
      subtitle: '室友·前辈',
      icon: './assets/icons/social.png',
      screen: 'social',
      badge: unreadChats,
      bg: '#E8F6EA',
    },
    { title: '钱包', subtitle: '五账·预算', icon: './assets/icons/finance.png', screen: 'finance', bg: '#FFF4CC' },
    { title: '悦享游', subtitle: '度假·品质', icon: './assets/icons/life.png', screen: 'wealth', bg: '#E5F6E8' },
    { title: '城市地图', subtitle: '街区·导航', icon: './assets/icons/map.png', screen: 'map', bg: '#E4F1FF' },
    { title: '二手集市', subtitle: '闲置变现', icon: './assets/icons/shop.png', screen: 'secondhand', bg: '#FFEAD2' },
    { title: '内容社区', subtitle: '副业·接单', icon: './assets/icons/sidehustle.png', screen: 'sidehustle', bg: '#E7F6E5' },
    { title: '生活商城', subtitle: '晚市7折菜', icon: './assets/icons/life.png', screen: 'shop', bg: '#FFE6EA' },
    { title: '政务服务', subtitle: '社保·公积金', icon: './assets/icons/growth.png', screen: 'gov', bg: '#ECE4FF' },
    { title: '技能树', subtitle: '成长·进阶', icon: './assets/icons/skill.png', screen: 'skills', bg: '#E8F4FF' },
    { title: '日历', subtitle: '日程·排班', icon: './assets/icons/schedule.png', screen: 'schedule', bg: '#FFF2D8' },
    { title: '时光相册', subtitle: '成长纪念', icon: './assets/icons/album.png', screen: 'album', bg: '#FFE3EC' },
    { title: '宠物家园', subtitle: '领养·照护', icon: './assets/icons/pet.png', screen: 'pet', bg: '#FFEED9' },
  ];

  return (
    <div className="cream-card p-4 sm:p-5 max-w-md mx-auto animate-pop-in space-y-4">
      <div className="flex items-center justify-between px-2 text-xs font-extrabold text-[#7A5943]">
        <span>📶 5G · 信号满格</span>
        <span className="num-tabular">
          {game.month}月{game.dayOfMonth}日 · {game.weather}
        </span>
        <span>🔋 94%</span>
      </div>

      <div className="bg-[#FFF6E9] rounded-3xl border-2 border-[#DFBF9F] p-4 grid grid-cols-3 gap-3.5">
        {apps.map((app) => (
          <button
            key={app.title}
            onClick={() => setActiveScreen(app.screen)}
            className="flex flex-col items-center gap-1.5 group cursor-pointer relative"
          >
            {app.badge !== undefined && app.badge > 0 && (
              <span className="absolute -top-1 right-2 px-1.5 py-0.2 rounded-full bg-[#E97272] text-white text-[10px] font-black border border-white z-10">
                {app.badge}
              </span>
            )}
            <div
              style={{ backgroundColor: app.bg }}
              className="w-14 h-14 rounded-2xl border-2 border-[#C8A17E] flex items-center justify-center p-2 shadow-xs group-hover:scale-105 transition-transform"
            >
              <img src={app.icon} alt={app.title} className="w-full h-full object-contain" />
            </div>
            <div className="text-center">
              <div className="text-xs font-black text-[#5A3E2B] leading-tight">{app.title}</div>
              <div className="text-[10px] text-[#8A6852] leading-tight">{app.subtitle}</div>
            </div>
          </button>
        ))}
      </div>

      <button
        onClick={() => setActiveScreen('profile')}
        className="cream-btn w-full py-2.5 bg-[#FFFDF9] text-[#5A3E2B] text-xs font-black flex items-center justify-center gap-2"
      >
        <img src="./assets/icons/settings.png" alt="设置" className="w-4 h-4 object-contain" />
        个人档案、成就与存档管理
      </button>
    </div>
  );
};

// ================== 2. 社交圈与恋爱/人际 ==================
export const SocialScreen: React.FC = () => {
  const {
    game,
    replyToChat,
    chatWithNpc,
    goOnDateOrHangout,
    sendNpcGift,
    invitePartnerCoLive,
    setToast,
  } = useGameStore();
  const [selectedNpc, setSelectedNpc] = useState<string>('roommate_sunny');
  const npcList = Object.values(NPC_PROFILES);
  const activeNpc = NPC_PROFILES[selectedNpc];
  const rel = game.npcs[selectedNpc];
  const msgs = game.chatMessages.filter((m) => m.npcId === selectedNpc);
  const isCoLivingWithSelected = game.partnerNpcId === activeNpc.id;

  return (
    <div className="cream-card p-4 sm:p-5 space-y-4 animate-pop-in">
      <div className="flex items-center gap-2 border-b border-[#EAD3BA] pb-3">
        <img src="./assets/icons/social.png" alt="人际" className="w-8 h-8 object-contain" />
        <div>
          <h2 className="text-xl font-black text-[#5A3E2B]">社交圈 · 邻里、同事与恋人</h2>
          <p className="text-xs text-[#8A6852]">每人都有自己的生活节奏，真诚沟通会让关系升温</p>
        </div>
      </div>

      {/* NPC horizontal avatar strip */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {npcList.map((npc) => {
          const r = game.npcs[npc.id];
          const isSel = npc.id === selectedNpc;
          return (
            <button
              key={npc.id}
              onClick={() => setSelectedNpc(npc.id)}
              className={`p-2 rounded-2xl border-2 shrink-0 w-24 text-center cursor-pointer transition ${
                isSel ? 'bg-[#FFE184] border-[#5A3E2B]' : 'bg-[#FFFDF9] border-[#DFBF9F]'
              }`}
            >
              <img
                src={npc.avatar}
                alt={npc.name}
                className="w-12 h-12 rounded-xl mx-auto object-contain bg-[#FFEED8]"
              />
              <div className="text-[11px] font-black text-[#5A3E2B] truncate mt-1">
                {npc.name.split('（')[0]}
              </div>
              <div className="text-[10px] font-bold text-[#8A6852]">
                {r?.stage ?? '初识'} · ❤️{r?.affinity ?? 0}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected NPC Detail & Chat Thread */}
      <div className="cream-card-soft p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <img
              src={activeNpc.avatar}
              alt={activeNpc.name}
              className="w-12 h-12 rounded-2xl bg-[#FFEED8] border-2 border-[#C8A17E] object-contain"
            />
            <div>
              <h3 className="text-sm font-black text-[#5A3E2B]">{activeNpc.name}</h3>
              <div className="text-[11px] text-[#7A5943]">
                {activeNpc.role} · 关系：<strong>{rel?.stage}</strong>（好感 {rel?.affinity}/100）
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => {
                const msg = chatWithNpc(activeNpc.id);
                const greet =
                  activeNpc.greetings[Math.floor(Math.random() * activeNpc.greetings.length)];
                setToast(`${activeNpc.name.split('（')[0]}：「${greet}」(${msg})`);
              }}
              className="cream-btn px-2.5 py-1 bg-[#FFFDF9] text-xs font-black text-[#5A3E2B]"
            >
              💬 闲聊问候
            </button>
            <button
              onClick={() => {
                const res = goOnDateOrHangout(activeNpc.id);
                if (!res.ok) setToast(res.message);
              }}
              className="cream-btn px-2.5 py-1 bg-[#FF9494] text-white text-xs font-black"
            >
              {activeNpc.canDate ? '☕ 约咖啡/约会 (-¥88)' : '🍜 请吃饭小聚 (-¥88)'}
            </button>
            <button
              onClick={() => {
                const res = sendNpcGift(activeNpc.id, 'snack');
                if (!res.ok) setToast(res.message);
              }}
              className="cream-btn px-2.5 py-1 bg-[#FFEED8] text-[#5A3E2B] text-xs font-black"
            >
              🧋 送甜品 (-¥58)
            </button>
            <button
              onClick={() => {
                const res = sendNpcGift(activeNpc.id, 'luxury');
                if (!res.ok) setToast(res.message);
              }}
              className="cream-btn px-2.5 py-1 bg-[#FFE184] text-[#5A3E2B] text-xs font-black"
            >
              💐 送礼盒 (-¥188)
            </button>
            {activeNpc.canDate && (
              isCoLivingWithSelected ? (
                <span className="px-2.5 py-1 rounded-full bg-[#94D3A2] border border-[#5A3E2B] text-xs font-black text-[#26412B]">
                  💞 已同居生活
                </span>
              ) : (rel?.affinity ?? 0) >= 75 && !game.partnerNpcId ? (
                <button
                  onClick={() => {
                    const res = invitePartnerCoLive(activeNpc.id);
                    if (!res.ok) setToast(res.message);
                  }}
                  className="cream-btn px-2.5 py-1 bg-[#94D3A2] text-[#26412B] text-xs font-black"
                >
                  💞 邀请同居（分担35%房租）
                </button>
              ) : null
            )}
          </div>
        </div>

        <p className="text-xs text-[#6E503C] bg-[#FFFDF9] p-2.5 rounded-xl border border-[#EAD3BA]">
          {activeNpc.bio} · 性格：{activeNpc.personality}
        </p>

        {/* Interactive Chat Bubbles */}
        <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
          {msgs.length === 0 ? (
            <div className="text-xs text-[#8A6852] text-center py-4">
              还没有聊天记录，点上方「闲聊问候」开启对话吧！
            </div>
          ) : (
            msgs.map((m) => (
              <div key={m.id} className="space-y-1.5">
                <div
                  className={`p-2.5 rounded-2xl text-xs max-w-[90%] ${
                    m.sender === 'player'
                      ? 'ml-auto bg-[#FFE184] border border-[#C8A17E] text-[#5A3E2B] font-bold'
                      : 'bg-[#FFFDF9] border border-[#DFBF9F] text-[#5A3E2B]'
                  }`}
                >
                  {m.text}
                </div>
                {m.choices && !m.resolvedChoiceId && (
                  <div className="flex flex-wrap gap-1.5 pl-2">
                    {m.choices.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => replyToChat(m.id, c.id)}
                        className="px-3 py-1 rounded-full bg-[#FF9494] text-white border border-[#5A3E2B] text-[11px] font-bold cursor-pointer hover:brightness-105"
                      >
                        回复：{c.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

// ================== 3. 生活商城（晚市折扣） & 奶油幸运扭蛋机 ==================
export const ShopScreen: React.FC = () => {
  const { game, buyMallItem, playCapsuleMachine, setToast } = useGameStore();
  const [lastPrize, setLastPrize] = useState<CapsulePrizeDef | null>(null);
  const isEvening =
    game.completedSlots.includes('afternoon') || game.completedSlots.includes('evening');
  const playsUsed = game.capsuleLastDay === game.day ? game.capsulePlaysToday : 0;
  const playsLeft = Math.max(0, 3 - playsUsed);

  return (
    <div className="cream-card p-4 sm:p-5 space-y-5 animate-pop-in">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAD3BA] pb-3">
        <div className="flex items-center gap-2">
          <img src="./assets/icons/life.png" alt="生活商城" className="w-8 h-8 object-contain" />
          <div>
            <h2 className="text-xl font-black text-[#5A3E2B]">生活商城 & 晚市生鲜超市</h2>
            <p className="text-xs text-[#8A6852]">合理采购补给，还能去周叔门口玩几局奶油扭蛋盲盒</p>
          </div>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-xs font-black border ${
            isEvening
              ? 'bg-[#94D3A2] border-[#5A3E2B] text-[#28422E]'
              : 'bg-[#FFF3E0] border-[#DFBF9F] text-[#7A5943]'
          }`}
        >
          {isEvening ? '🌙 晚市生鲜 7 折进行中！' : '☀️ 下午时段后生鲜开启 7 折'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {MALL_ITEMS.map((item) => {
          const discounted = item.eveningDiscount && isEvening;
          const finalPrice = discounted ? Math.round(item.price * 0.7) : item.price;
          return (
            <div key={item.id} className="cream-card-soft p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={item.icon}
                  alt={item.name}
                  className="w-11 h-11 rounded-xl bg-[#FFFDF9] border border-[#DFBF9F] p-1 object-contain shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-sm font-black text-[#5A3E2B]">{item.name}</div>
                  <div className="text-[11px] text-[#7A5943]">{item.effectText}</div>
                </div>
              </div>
              <button
                onClick={() => {
                  const res = buyMallItem(item.id);
                  if (!res.ok) setToast(res.message);
                }}
                className="cream-btn px-3 py-1.5 bg-[#FFE184] text-[#5A3E2B] text-xs font-black shrink-0 num-tabular"
              >
                {discounted ? `7折 ¥${finalPrice}` : `¥${finalPrice}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Lucky Capsule Gacha Machine */}
      <div className="cream-card-soft p-4 space-y-3 border-2 border-[#C8A17E]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-black text-[#5A3E2B]">
              🎰 周叔便利店门口 · 奶油幸运扭蛋机
            </h3>
            <p className="text-xs text-[#7A5943]">
              ¥38/次（今日剩余 <strong>{playsLeft}/3</strong> 次）· 集齐手办与隐藏款锦鲤福袋（已收集 {game.collectedCapsules.length}/{CAPSULE_PRIZES.length}）
            </p>
          </div>
          <button
            disabled={playsLeft <= 0}
            onClick={() => {
              const res = playCapsuleMachine();
              if (!res.ok) {
                setToast(res.message);
              } else if (res.prize) {
                setLastPrize(res.prize);
              }
            }}
            className="cream-btn px-4 py-2 bg-[#FF9494] text-white text-xs font-black shrink-0"
          >
            {playsLeft > 0 ? '🎲 投币抽盲盒 (-¥38)' : '今日次数已用完'}
          </button>
        </div>

        {lastPrize && (
          <div className="p-3 rounded-2xl bg-[#FFFDF9] border-2 border-[#FFE184] flex items-center gap-3 animate-pop-in">
            <span className="text-2xl">{lastPrize.emoji}</span>
            <div className="text-xs">
              <div className="font-black text-[#5A3E2B]">
                刚刚抽中【{lastPrize.rarity}】{lastPrize.name}！
              </div>
              <div className="text-[#7A5943]">{lastPrize.description}</div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {CAPSULE_PRIZES.map((p) => {
            const got = game.collectedCapsules.includes(p.id);
            return (
              <span
                key={p.id}
                className={`px-2.5 py-1 rounded-full border text-[11px] font-bold ${
                  got
                    ? 'bg-[#E5F6E8] border-[#82C692] text-[#26412B]'
                    : 'bg-[#F5EDE4] border-[#DFBF9F] text-[#9A8575]'
                }`}
              >
                {got ? `${p.emoji} ${p.name}` : `❓ ${p.rarity}未解锁`}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const SecondhandScreen: React.FC = () => {
  const { game, sellPackedOrInventoryItem } = useGameStore();
  return (
    <div className="cream-card p-4 sm:p-5 space-y-4 animate-pop-in">
      <div className="flex items-center gap-2 border-b border-[#EAD3BA] pb-3">
        <img src="./assets/icons/shop.png" alt="背包与二手" className="w-8 h-8 object-contain" />
        <div>
          <h2 className="text-xl font-black text-[#5A3E2B]">个人背包 & 二手集市</h2>
          <p className="text-xs text-[#8A6852]">查看随身物品加成，也可以把闲置物品变现回血</p>
        </div>
      </div>

      {game.inventory.length === 0 ? (
        <div className="p-6 text-center text-xs text-[#8A6852]">背包空空如也～</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {game.inventory.map((it) => (
            <div key={it.id} className="cream-card-soft p-3 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={it.icon}
                  alt={it.name}
                  className="w-10 h-10 rounded-xl bg-[#FFFDF9] border border-[#DFBF9F] p-1 object-contain shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-black text-[#5A3E2B]">{it.name}</div>
                  <div className="text-[11px] text-[#7A5943]">{it.description}</div>
                </div>
              </div>
              {it.resaleValue > 0 && (
                <button
                  onClick={() => sellPackedOrInventoryItem(it.id)}
                  className="cream-btn px-2.5 py-1 bg-[#FFFDF9] text-[#5A3E2B] text-[11px] font-black shrink-0 num-tabular"
                >
                  出二手 +¥{it.resaleValue}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ================== 4. 副业与内容社区 ==================
export const SideHustleScreen: React.FC = () => {
  const { game, setActiveScreen } = useGameStore();
  return (
    <div className="cream-card p-4 sm:p-5 space-y-4 animate-pop-in">
      <div className="flex items-center gap-2 border-b border-[#EAD3BA] pb-3">
        <img src="./assets/icons/sidehustle.png" alt="副业" className="w-8 h-8 object-contain" />
        <div>
          <h2 className="text-xl font-black text-[#5A3E2B]">副业与内容社区</h2>
          <p className="text-xs text-[#8A6852]">下班与周末的多种可能：跑腿、自媒体、自由职业与夜市摆摊</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
        <div className="cream-card-soft p-3">
          <div className="text-[11px] text-[#8A6852] font-bold">账号粉丝</div>
          <div className="text-lg font-black text-[#E97272] num-tabular">{game.sideHustle.followers}</div>
        </div>
        <div className="cream-card-soft p-3">
          <div className="text-[11px] text-[#8A6852] font-bold">已发作品</div>
          <div className="text-lg font-black text-[#5A3E2B] num-tabular">{game.sideHustle.postsPublished} 篇</div>
        </div>
        <div className="cream-card-soft p-3">
          <div className="text-[11px] text-[#8A6852] font-bold">外包交付</div>
          <div className="text-lg font-black text-[#5A3E2B] num-tabular">{game.sideHustle.freelanceDone} 单</div>
        </div>
        <div className="cream-card-soft p-3">
          <div className="text-[11px] text-[#8A6852] font-bold">累计副业创收</div>
          <div className="text-lg font-black text-[#4D9B5F] num-tabular">
            ¥{game.sideHustle.totalIncome.toLocaleString()}
          </div>
        </div>
      </div>

      <div className="cream-card-soft p-4 text-xs text-[#6E503C] space-y-2">
        <p>• <strong>内容型自媒体</strong>：粉丝突破 300 后每次发文可解锁商单激励，适合长期滚雪球。</p>
        <p>• <strong>自由职业接单</strong>：需持有笔记本电脑，单价随「职场能力」与「理财规划」等级提升！</p>
        <p>• <strong>夜市摆摊</strong>：挑晴朗傍晚出摊利润可观，暴雨台风天则建议改约其他活动。</p>
        <button
          onClick={() => setActiveScreen('schedule')}
          className="cream-btn px-4 py-2 bg-[#FF9494] text-white text-xs font-black mt-2"
        >
          去「日程安排」安排今晚副业 →
        </button>
      </div>
    </div>
  );
};

// ================== 5. 政务服务（社保·公积金提取·个税汇算） ==================
export const GovServiceScreen: React.FC = () => {
  const { game, withdrawHousingFund, setToast } = useGameStore();
  const city = CITIES[game.cityId];
  const monthsWorkedInCalYear =
    game.year === 1 ? Math.max(1, game.month - 6) : Math.max(1, game.month);
  const taxPreview = settleAnnualTax(game.tax, monthsWorkedInCalYear);
  const arch = game.tax.previousYearArchive;
  const archivePreview = arch
    ? settleAnnualTax(
        {
          year: arch.year,
          cumulativeGross: arch.cumulativeGross,
          cumulativeSocial: arch.cumulativeSocial,
          cumulativeSpecialDeduction: arch.cumulativeSpecialDeduction,
          cumulativeTaxPaid: arch.cumulativeTaxPaid,
          settledYears: game.tax.settledYears,
        },
        arch.monthsWorked
      )
    : null;

  return (
    <div className="cream-card p-4 sm:p-5 space-y-4 animate-pop-in">
      <div className="flex items-center gap-2 border-b border-[#EAD3BA] pb-3">
        <img src="./assets/icons/growth.png" alt="政务服务" className="w-8 h-8 object-contain" />
        <div>
          <h2 className="text-xl font-black text-[#5A3E2B]">政务服务 · 五险一金与个税</h2>
          <p className="text-xs text-[#8A6852]">{city.name}本地社保缴存、租房提取公积金与个税年度汇算</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="cream-card-soft p-4 space-y-2">
          <div className="text-xs font-bold text-[#8A6852]">住房公积金账户余额</div>
          <div className="text-2xl font-black text-[#4D9B5F] num-tabular">
            ¥{game.accounts.housingFund.toLocaleString()}
          </div>
          <p className="text-xs text-[#7A5943]">
            凭本地租房记录可申请「租房提取公积金」直接打入现金账户缓解房租压力。
          </p>
          <button
            onClick={() => {
              const res = withdrawHousingFund();
              if (!res.ok) setToast(res.message);
            }}
            className="cream-btn w-full py-2 bg-[#94D3A2] text-[#28422E] text-xs font-black"
          >
            申请租房提取公积金
          </button>
        </div>

        <div className="cream-card-soft p-4 space-y-2">
          <div className="text-xs font-bold text-[#8A6852]">本年度个税汇算实时试算</div>
          <div className="text-sm font-black text-[#5A3E2B] num-tabular">
            累计应税收入：¥{game.tax.cumulativeGross.toLocaleString()}
          </div>
          <div className="text-xs text-[#7A5943] space-y-0.5 num-tabular">
            <div>专项附加扣除（含租房¥1500/月）：¥{game.tax.cumulativeSpecialDeduction.toLocaleString()}</div>
            <div>已预扣个税：¥{game.tax.cumulativeTaxPaid.toLocaleString()}</div>
            <div>
              次年 3 月汇算预计：
              <strong className="text-[#4D9B5F]">
                {taxPreview.refundOrOwe >= 0
                  ? `退税 ¥${taxPreview.refundOrOwe}`
                  : `补税 ¥${Math.abs(taxPreview.refundOrOwe)}`}
              </strong>
            </div>
            {archivePreview && arch && (
              <div className="pt-1 text-[#5A3E2B] font-bold">
                上年度（第{arch.year}年）待3月汇算：
                {archivePreview.refundOrOwe >= 0
                  ? `预计退税 ¥${archivePreview.refundOrOwe}`
                  : `预计补税 ¥${Math.abs(archivePreview.refundOrOwe)}`}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ================== 6. 宠物领养与照护 ==================
export const PetScreen: React.FC = () => {
  const { game, adoptPet, carePet, enterPetContest, setToast, setActiveScreen } = useGameStore();
  const [petName, setPetName] = useState('年糕');
  const [species, setSpecies] = useState<'cat' | 'dog'>('cat');
  const contestedToday = (game.petContestLastDay ?? 0) === game.day;

  return (
    <div className="cream-card p-4 sm:p-5 space-y-4 animate-pop-in">
      <div className="flex items-center gap-2 border-b border-[#EAD3BA] pb-3">
        <img src="./assets/icons/pet.png" alt="宠物" className="w-8 h-8 object-contain" />
        <div>
          <h2 className="text-xl font-black text-[#5A3E2B]">毛孩子小窝 · 宠物系统</h2>
          <p className="text-xs text-[#8A6852]">养宠是一份长期的陪伴与照护责任，房东允许或自有房产即可领养</p>
        </div>
      </div>

      {game.pet.adopted ? (
        <div className="cream-card-soft p-4 space-y-3">
          <div className="flex items-center gap-4">
            <img src="./assets/stickers/cat_peek.png" alt={game.pet.name} className="w-20 h-16 object-contain" />
            <div>
              <h3 className="text-lg font-black text-[#5A3E2B]">
                {game.pet.name}（{game.pet.species === 'cat' ? '橘猫' : '柴犬'} · 陪伴第 {game.pet.daysOwned} 天）
              </h3>
              <p className="text-xs text-[#7A5943]">亲密度：{game.pet.intimacy}/100</p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-center">
            {[
              { label: '饱腹', val: game.pet.hunger },
              { label: '清洁', val: game.pet.hygiene },
              { label: '健康', val: game.pet.health },
              { label: '开心', val: game.pet.mood },
            ].map((s) => (
              <div key={s.label} className="bg-[#FFFDF9] p-2 rounded-xl border border-[#DFBF9F]">
                <div className="text-[#8A6852]">{s.label}</div>
                <div className="font-black text-[#5A3E2B] num-tabular">{s.val}/100</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              onClick={() => {
                const res = carePet('feed');
                if (!res.ok) setToast(res.message);
              }}
              className="cream-btn py-2 px-3 bg-[#FFEED8] text-[#5A3E2B] text-xs font-black"
            >
              🍖 喂鲜肉零食 (-¥18)
            </button>
            <button
              onClick={() => {
                const res = carePet('bath');
                if (!res.ok) setToast(res.message);
              }}
              className="cream-btn py-2 px-3 bg-[#E5F6E8] text-[#26412B] text-xs font-black"
            >
              🛁 温水泡泡浴 (-¥25)
            </button>
            <button
              disabled={contestedToday}
              onClick={() => {
                const res = enterPetContest();
                if (!res.ok) setToast(res.message);
              }}
              className="cream-btn py-2 px-3 bg-[#FF9494] text-white text-xs font-black"
            >
              {contestedToday ? '✓ 今日才艺赛已参加' : '🏆 社区萌宠才艺赛'}
            </button>
          </div>

          <button
            onClick={() => setActiveScreen('schedule')}
            className="cream-btn w-full py-2.5 bg-[#FFE184] text-[#5A3E2B] text-xs font-black"
          >
            在「日程安排」里陪它玩耍喂食 →
          </button>
        </div>
      ) : (
        <div className="cream-card-soft p-4 space-y-3">
          <div className="flex items-center gap-3">
            <img src="./assets/stickers/cat_peek.png" alt="领养" className="w-16 h-12 object-contain" />
            <div className="text-xs text-[#6E503C]">
              领养需要：<strong>有稳定租房（房东允许）或购置自有房产</strong>，首套疫苗驱虫与猫砂用具花费 <strong>¥220</strong>。
            </div>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <button
              onClick={() => setSpecies('cat')}
              className={`px-3 py-1.5 rounded-full text-xs font-black border-2 cursor-pointer ${
                species === 'cat' ? 'bg-[#FFE184] border-[#5A3E2B]' : 'bg-[#FFFDF9] border-[#DFBF9F]'
              }`}
            >
              🐱 领养软萌小橘猫
            </button>
            <button
              onClick={() => setSpecies('dog')}
              className={`px-3 py-1.5 rounded-full text-xs font-black border-2 cursor-pointer ${
                species === 'dog' ? 'bg-[#FFE184] border-[#5A3E2B]' : 'bg-[#FFFDF9] border-[#DFBF9F]'
              }`}
            >
              🐶 领养阳光小柴犬
            </button>
            <input
              type="text"
              value={petName}
              maxLength={8}
              onChange={(e) => setPetName(e.target.value)}
              placeholder="给它取个名字"
              className="px-3 py-1.5 rounded-xl bg-[#FFFDF9] border-2 border-[#C8A17E] text-xs font-bold"
            />
          </div>
          <button
            onClick={() => {
              const res = adoptPet(species, petName);
              if (!res.ok) setToast(res.message);
            }}
            className="cream-btn w-full py-2.5 bg-[#FF9494] text-white text-xs font-black"
          >
            接「{petName || '年糕'}」回家！（-¥220）
          </button>
        </div>
      )}
    </div>
  );
};

// ================== 7. 城市地图与跨城高铁站 ==================
export const CityMapScreen: React.FC = () => {
  const { game, setActiveScreen, relocateToCity, setToast } = useGameStore();
  const city = CITIES[game.cityId];
  const hasCar = Boolean(
    game.ownedVehicle && (game.ownedVehicle.id === 'veh_suv' || game.ownedVehicle.id === 'veh_coupe')
  );
  const ticketCost = hasCar ? 120 : 380;

  const places = [
    {
      name: '居住区 · 我的小窝',
      desc: game.ownedProperty && game.ownedProperty.cityId === game.cityId
        ? `自有房产：${game.ownedProperty.title}`
        : game.lease
        ? game.lease.houseTitle
        : '暂住青旅（点击看房）',
      screen: (game.ownedProperty && game.ownedProperty.cityId === game.cityId ? 'wealth' : 'housing') as ActiveScreen,
      icon: './assets/icons/rent.png',
    },
    { name: '中央商业区 · 职场', desc: game.job ? game.job.companyName : '点击浏览校招岗位', screen: 'jobs' as const, icon: './assets/icons/job.png' },
    { name: '城市置业与汽车城', desc: '买房置业（支持公积金）· 选购座驾', screen: 'wealth' as const, icon: './assets/icons/finance.png' },
    { name: '滨江旅行社与品质生活', desc: '基金股票理财 · 度假旅行 · 父母心意', screen: 'wealth' as const, icon: './assets/icons/life.png' },
    { name: '生活街区 · 超市菜场', desc: '买菜做饭、晚7点后生鲜7折', screen: 'shop' as const, icon: './assets/icons/life.png' },
    { name: '街角夜市 · 副业点', desc: '摆摊、自媒体打卡、街头漫步', screen: 'sidehustle' as const, icon: './assets/icons/sidehustle.png' },
    { name: '政务大厅 · 便民中心', desc: '五险一金查询与租房提取', screen: 'gov' as const, icon: './assets/icons/growth.png' },
    { name: '公园与咖啡馆 · 社交', desc: '运动散步、约友聚会散心', screen: 'social' as const, icon: './assets/icons/social.png' },
  ];

  const otherCities = Object.values(CITIES).filter((c) => c.id !== game.cityId);

  return (
    <div className="space-y-4 animate-pop-in">
      <div className="cream-card p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#EAD3BA] pb-3">
          <div className="flex items-center gap-2">
            <img src="./assets/icons/map.png" alt="地图" className="w-8 h-8 object-contain" />
            <div>
              <h2 className="text-xl font-black text-[#5A3E2B]">{city.name} · 城市生活地图</h2>
              <p className="text-xs text-[#8A6852]">{city.tagline}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {places.map((p) => (
            <button
              key={p.name}
              onClick={() => setActiveScreen(p.screen)}
              className="cream-card-soft p-3.5 flex items-center gap-3 text-left hover:bg-[#FFEED8] transition cursor-pointer"
            >
              <img src={p.icon} alt={p.name} className="w-11 h-11 object-contain shrink-0" />
              <div>
                <div className="text-sm font-black text-[#5A3E2B]">{p.name}</div>
                <div className="text-xs text-[#7A5943] mt-0.5">{p.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Cross-City Relocation HSR Hub */}
      <div className="cream-card p-4 sm:p-5 space-y-3">
        <div>
          <h3 className="text-base font-black text-[#5A3E2B]">
            🚄 高铁站 · 跨城换城发展（{hasCar ? `自驾转场特惠 ¥${ticketCost}` : `车票 ¥${ticketCost}`}）
          </h3>
          <p className="text-xs text-[#7A5943] mt-0.5">
            换一座城市体验不同物价、房价与岗位！存款、基金、车辆、宠物及名下房产（异地还能收租）全部保留，仅结清当前租房押金并结束本地坐班。
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {otherCities.map((c) => (
            <div key={c.id} className="cream-card-soft p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={c.thumb}
                  alt={c.name}
                  className="w-14 h-11 rounded-xl object-cover border border-[#C8A17E] shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-sm font-black text-[#5A3E2B]">
                    {c.name} · <span className="text-xs font-bold text-[#8A6852]">{c.alias}</span>
                  </div>
                  <div className="text-[11px] text-[#7A5943] truncate">{c.tagline}</div>
                </div>
              </div>
              <button
                onClick={() => {
                  const res = relocateToCity(c.id as CityId);
                  if (!res.ok) setToast(res.message);
                }}
                className="cream-btn px-3 py-1.5 bg-[#FFE184] text-[#5A3E2B] text-xs font-black shrink-0 num-tabular"
              >
                去{c.name} (¥{ticketCost})
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ================== 8. 时光相册 ==================
export const AlbumScreen: React.FC = () => {
  const { game } = useGameStore();
  return (
    <div className="cream-card p-4 sm:p-5 space-y-4 animate-pop-in">
      <div className="flex items-center justify-between border-b border-[#EAD3BA] pb-3">
        <div className="flex items-center gap-2">
          <img src="./assets/icons/album.png" alt="相册" className="w-8 h-8 object-contain" />
          <div>
            <h2 className="text-xl font-black text-[#5A3E2B]">时光相册 · 人生纪念墙</h2>
            <p className="text-xs text-[#8A6852]">记录你从空荡出租屋走向自己小家的每个重要时刻</p>
          </div>
        </div>
        <span className="text-xs font-black text-[#8A6852] num-tabular">
          已收录 {game.album.length} 张记忆
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {game.album.map((photo) => (
          <div key={photo.id} className="cream-card-soft p-3 space-y-2">
            <div className="rounded-xl overflow-hidden border border-[#D4B292] bg-[#FFFDF9]">
              <img src={photo.image} alt={photo.title} className="w-full h-36 object-cover" />
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#8A6852] font-bold">
              <span>{photo.dateLabel}</span>
              <span className="px-2 py-0.5 rounded-full bg-[#FFE184] border border-[#C8A17E] text-[#5A3E2B]">
                {photo.category}
              </span>
            </div>
            <h4 className="text-sm font-black text-[#5A3E2B]">{photo.title}</h4>
            <p className="text-xs text-[#7A5943] leading-relaxed">{photo.caption}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

// ================== 9. 我的档案、成就与存档重置 ==================
export const ProfileScreen: React.FC = () => {
  const { game, resetAllAndRestart, importSaveState, setToast } = useGameStore();
  const city = CITIES[game.cityId];
  const netWorth = computeTotalNetWorth(game);

  const exportSaveJson = () => {
    const blob = new Blob([JSON.stringify(game, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `after_graduation_${game.character.name}_day${game.day}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setToast('已导出当前人生存档 JSON 备份！');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const txt = typeof reader.result === 'string' ? reader.result : '';
      const res = await importSaveState(txt);
      if (!res.ok) setToast(res.message);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const stageTitle =
    netWorth >= 1_000_000
      ? '✨ 百万新贵生活家'
      : game.ownedProperty
      ? '🏡 扎根城市的买房一族'
      : game.soloStudioActive
      ? '🎨 自由创意工作室主理人'
      : game.job
      ? `💼 ${game.job.title}`
      : '🌱 怀揣梦想的城市新人';

  return (
    <div className="cream-card p-4 sm:p-5 space-y-4 animate-pop-in">
      <div className="flex items-center gap-3 border-b border-[#EAD3BA] pb-3">
        <img
          src="./assets/protagonist/happy.png"
          alt="档案"
          className="w-14 h-14 rounded-2xl bg-[#FFEED8] border-2 border-[#C8A17E] object-contain"
        />
        <div>
          <h2 className="text-xl font-black text-[#5A3E2B]">{game.character.name} 的人生档案</h2>
          <p className="text-xs text-[#8A6852]">
            {city.name} · {game.character.education} · 毕业第 {game.day} 天 · 净资产 ¥
            {netWorth.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Life Stage Summary Card */}
      <div className="cream-card-soft p-4 space-y-2.5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-sm font-black text-[#5A3E2B]">🪪 都市生涯名片</span>
          <span className="px-2.5 py-0.5 rounded-full bg-[#FFE184] border border-[#5A3E2B] text-xs font-black text-[#5A3E2B]">
            {stageTitle}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-center num-tabular">
          <div className="bg-[#FFFDF9] p-2 rounded-xl border border-[#EAD3BA]">
            <div className="text-[10px] text-[#8A6852]">住房/置业</div>
            <div className="font-black text-[#5A3E2B] truncate">
              {game.ownedProperty ? game.ownedProperty.title : game.lease ? game.lease.houseType : '暂住青旅'}
            </div>
          </div>
          <div className="bg-[#FFFDF9] p-2 rounded-xl border border-[#EAD3BA]">
            <div className="text-[10px] text-[#8A6852]">座驾与出行</div>
            <div className="font-black text-[#5A3E2B] truncate">
              {game.ownedVehicle ? game.ownedVehicle.name : '地铁公交'}
            </div>
          </div>
          <div className="bg-[#FFFDF9] p-2 rounded-xl border border-[#EAD3BA]">
            <div className="text-[10px] text-[#8A6852]">旅游 / 盲盒图鉴</div>
            <div className="font-black text-[#5A3E2B]">
              {game.travelCount} 次 / {game.collectedCapsules.length}/{CAPSULE_PRIZES.length}
            </div>
          </div>
          <div className="bg-[#FFFDF9] p-2 rounded-xl border border-[#EAD3BA]">
            <div className="text-[10px] text-[#8A6852]">成长清单进度</div>
            <div className="font-black text-[#4D9B5F]">{game.claimedQuestIds.length}/8</div>
          </div>
        </div>
      </div>

      <div className="cream-card-soft p-4 space-y-2">
        <div className="text-sm font-black text-[#5A3E2B]">🏆 已达成人生里程碑</div>
        <div className="flex flex-wrap gap-2">
          {game.achievements.map((a) => (
            <span
              key={a}
              className="px-3 py-1 rounded-full bg-[#FFE184] border border-[#5A3E2B] text-xs font-black text-[#5A3E2B]"
            >
              ✦ {a}
            </span>
          ))}
        </div>
      </div>

      <div className="cream-card-soft p-4 space-y-3">
        <div className="text-sm font-black text-[#5A3E2B]">💾 存档备份、恢复与重开</div>
        <p className="text-xs text-[#7A5943]">
          游戏每次行动与跨天都会自动保存至浏览器本地 IndexedDB（版本号 v{game.version}）；支持导出 JSON 存档跨设备导入恢复。
        </p>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={exportSaveJson}
            className="cream-btn px-4 py-2 bg-[#94D3A2] text-[#28422E] text-xs font-black"
          >
            导出 JSON 存档备份
          </button>
          <label className="cream-btn px-4 py-2 bg-[#FFE184] text-[#5A3E2B] text-xs font-black inline-flex items-center">
            <span>导入 JSON 恢复</span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </label>
          <button
            onClick={() => {
              if (window.confirm('确定要清空当前进度，重新从大学宿舍开启新的人生吗？')) {
                void resetAllAndRestart();
              }
            }}
            className="cream-btn px-4 py-2 bg-[#FFE2E2] text-[#7A2020] text-xs font-black"
          >
            重开一段新的人生
          </button>
        </div>
      </div>
    </div>
  );
};

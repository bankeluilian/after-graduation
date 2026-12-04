import React, { Suspense, lazy, useEffect, useState } from 'react';
import { CITIES } from './content/cities';
import { formatDateLabel } from './engine/clock';
import { isSoundEnabled, playSfx, setSoundEnabled } from './engine/sound';
import { ActiveScreen, useGameStore } from './store/gameStore';
import {
  BatchSummaryModal,
  EventTriggerModal,
  ProtagonistAvatar,
  SettlementNoticesModal,
} from './components/CreamUi';
import { TitleScreen } from './features/onboarding/TitleScreen';
import { DormOpeningScreen } from './features/onboarding/DormOpeningScreen';
import { PackingScreen } from './features/onboarding/PackingScreen';
import { CitySelectScreen } from './features/onboarding/CitySelectScreen';
import { HomeScreen } from './features/home/HomeScreen';
import { ScheduleScreen } from './features/schedule/ScheduleScreen';
import {
  AlbumScreen,
  CityMapScreen,
  GovServiceScreen,
  PetScreen,
  PhoneDesktopScreen,
  ProfileScreen,
  SecondhandScreen,
  ShopScreen,
  SideHustleScreen,
  SocialScreen,
} from './features/phone/PhoneAppsScreens';
import { computeTotalNetWorth } from './engine/economy';

const JobsScreen = lazy(() =>
  import('./features/employment/JobsScreen').then((m) => ({ default: m.JobsScreen }))
);
const HousingScreen = lazy(() =>
  import('./features/housing/HousingScreen').then((m) => ({ default: m.HousingScreen }))
);
const FinanceScreen = lazy(() =>
  import('./features/economy/FinanceScreen').then((m) => ({ default: m.FinanceScreen }))
);
const SkillsScreen = lazy(() =>
  import('./features/skills/SkillsScreen').then((m) => ({ default: m.SkillsScreen }))
);
const WealthScreen = lazy(() =>
  import('./features/wealth/WealthScreen').then((m) => ({ default: m.WealthScreen }))
);

const WEATHER_EMOJI: Record<string, string> = {
  晴天: '☀️',
  阴天: '☁️',
  暴雨: '🌧️',
  台风: '🌀',
  高温: '🌡️',
  寒潮: '❄️',
  回南天: '💧',
  梅雨: '☔',
  大雾: '🌫️',
};

export const App: React.FC = () => {
  const {
    game,
    activeScreen,
    toast,
    lastSettlementNotices,
    lastBatchSummary,
    setActiveScreen,
    setToast,
    clearSettlementNotices,
    clearBatchSummary,
    hydrateFromSave,
    resolvePendingEvent,
  } = useGameStore();
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());

  const toggleSound = () => {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) playSfx('click');
  };

  useEffect(() => {
    void hydrateFromSave();
  }, [hydrateFromSave]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast, setToast]);

  if (game.phase === 'title') return <TitleScreen />;
  if (game.phase === 'dorm_opening') return <DormOpeningScreen />;
  if (game.phase === 'packing') return <PackingScreen />;
  if (game.phase === 'city_select') return <CitySelectScreen />;

  const city = CITIES[game.cityId];
  const dateLabel = formatDateLabel(game.year, game.month, game.dayOfMonth, game.weekdayIndex);
  const unreadChats = game.chatMessages.filter((m) => m.choices && !m.resolvedChoiceId).length;

  const sideNavItems: { screen: ActiveScreen; label: string; icon: string; badge?: number }[] = [
    { screen: 'home', label: '房间首页', icon: './assets/icons/rent.png' },
    { screen: 'schedule', label: '每日日程', icon: './assets/icons/schedule.png' },
    { screen: 'jobs', label: '招聘通·求职', icon: './assets/icons/job.png' },
    { screen: 'housing', label: '安居家·看房', icon: './assets/icons/rent.png' },
    { screen: 'finance', label: '钱包·账本', icon: './assets/icons/finance.png' },
    { screen: 'wealth', label: '置业·车·理财游', icon: './assets/icons/life.png' },
    { screen: 'skills', label: '技能成长', icon: './assets/icons/skill.png' },
    { screen: 'social', label: '社交圈', icon: './assets/icons/social.png', badge: unreadChats },
    { screen: 'phone', label: '手机桌面', icon: './assets/icons/phone.png' },
    { screen: 'profile', label: '档案·存档', icon: './assets/icons/settings.png' },
  ];

  const bottomNavItems: { screen: ActiveScreen; label: string; icon: string; badge?: number }[] = [
    { screen: 'home', label: '房间', icon: './assets/icons/rent.png' },
    { screen: 'schedule', label: '日程', icon: './assets/icons/schedule.png' },
    { screen: 'phone', label: '手机', icon: './assets/icons/phone.png', badge: unreadChats },
    { screen: 'map', label: '地图', icon: './assets/icons/map.png' },
    { screen: 'profile', label: '我的', icon: './assets/icons/settings.png' },
  ];

  const renderScreen = () => {
    switch (activeScreen) {
      case 'home':
        return <HomeScreen />;
      case 'schedule':
        return <ScheduleScreen />;
      case 'phone':
        return <PhoneDesktopScreen />;
      case 'jobs':
        return <JobsScreen />;
      case 'housing':
        return <HousingScreen />;
      case 'finance':
        return <FinanceScreen />;
      case 'wealth':
        return <WealthScreen />;
      case 'skills':
        return <SkillsScreen />;
      case 'social':
        return <SocialScreen />;
      case 'shop':
        return <ShopScreen />;
      case 'secondhand':
        return <SecondhandScreen />;
      case 'sidehustle':
        return <SideHustleScreen />;
      case 'gov':
        return <GovServiceScreen />;
      case 'pet':
        return <PetScreen />;
      case 'map':
        return <CityMapScreen />;
      case 'album':
        return <AlbumScreen />;
      case 'profile':
        return <ProfileScreen />;
    }
  };

  const avgSkillLv = Math.max(
    1,
    Math.round(
      (game.skills.cooking.level +
        game.skills.career.level +
        game.skills.finance.level +
        game.skills.repair.level +
        game.skills.resilience.level) /
        5
    )
  );

  return (
    <div className="min-h-screen pb-28 lg:pb-10">
      {/* Top Status Bar matching Section 11 of UI Kit */}
      <header className="sticky top-0 z-30 bg-[#FFF8EE]/95 backdrop-blur-xs border-b-2 border-[#DFBF9F] px-3 sm:px-6 py-2.5">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <ProtagonistAvatar
              stats={game.stats}
              hasEvent={Boolean(game.pendingEvent)}
              size={44}
              className="rounded-xl"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-black text-[#5A3E2B]">《毕业之后》</span>
                <span className="px-2 py-0.5 rounded-full bg-[#94D3A2] border border-[#5A3E2B] text-[10px] font-black text-[#26412B] num-tabular">
                  Lv.{avgSkillLv} · {city.name}
                </span>
              </div>
              <div className="text-[11px] font-bold text-[#7A5943] num-tabular">
                {dateLabel} · 第 {game.day} 天
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={toggleSound}
              title={soundOn ? '关闭游戏音效' : '开启游戏音效'}
              aria-label={soundOn ? '关闭游戏音效' : '开启游戏音效'}
              className="cream-pill w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-xs bg-[#FFFDF9] hover:bg-[#FFEED8] cursor-pointer shrink-0"
            >
              {soundOn ? '🔊' : '🔇'}
            </button>

            <div className="cream-pill px-2.5 sm:px-3 py-1 text-xs font-extrabold text-[#5A3E2B] flex items-center gap-1 bg-[#FFFDF9] num-tabular whitespace-nowrap">
              <span>{WEATHER_EMOJI[game.weather] ?? '☀️'}</span>
              <span>
                {game.weather} {game.temperature}°C
              </span>
            </div>

            <button
              onClick={() => setActiveScreen('finance')}
              className="cream-pill px-2.5 sm:px-3 py-1 bg-[#FFEED8] hover:bg-[#FFE184] transition cursor-pointer flex items-center gap-1.5 text-xs font-black text-[#5A3E2B] num-tabular whitespace-nowrap shrink-0"
            >
              <span>💼</span>
              <span>¥{game.accounts.cash.toLocaleString()}</span>
              <span className="w-4 h-4 rounded-full bg-[#94D3A2] border border-[#5A3E2B] text-[#28422E] inline-flex items-center justify-center text-[11px] leading-none shrink-0">
                +
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Layout: Desktop Left Sidebar + Center Stage */}
      <div className="max-w-6xl mx-auto px-3 sm:px-6 pt-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-20 space-y-3">
          <div className="cream-card p-3 space-y-1.5">
            {sideNavItems.map((item) => {
              const active = activeScreen === item.screen;
              return (
                <button
                  key={item.screen}
                  onClick={() => setActiveScreen(item.screen)}
                  className={`w-full px-3 py-2 rounded-2xl border-2 flex items-center justify-between gap-2 text-left transition cursor-pointer ${
                    active
                      ? 'bg-[#FFE184] border-[#5A3E2B] font-black shadow-xs'
                      : 'bg-[#FFFDF9] border-transparent hover:border-[#DFBF9F] font-bold text-[#7A5943]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <img src={item.icon} alt={item.label} className="w-6 h-6 object-contain" />
                    <span className="text-xs text-[#5A3E2B]">{item.label}</span>
                  </div>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#E97272] text-white text-[10px] font-black">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="cream-card-soft p-3 text-xs text-[#7A5943] space-y-1">
            <div className="font-black text-[#5A3E2B]">🌿 生活备忘</div>
            <div>
              • 住宿：{game.ownedProperty ? `🏡 ${game.ownedProperty.title}` : game.lease ? game.lease.houseTitle : '暂住青旅'}
            </div>
            <div>
              • 工作：{game.job ? `${game.job.companyName} (¥${game.job.monthlySalary})` : '尚未入职'}
            </div>
            {game.ownedVehicle && <div>• 座驾：🚗 {game.ownedVehicle.name}</div>}
            <div>• 储蓄：¥{game.accounts.savings.toLocaleString()}</div>
            <div>• 净资产：¥{computeTotalNetWorth(game).toLocaleString()}</div>
          </div>
        </aside>

        {/* Active Page Canvas */}
        <main className="lg:col-span-9 space-y-3">
          {activeScreen !== 'home' && activeScreen !== 'phone' && (
            <div className="flex items-center justify-between lg:hidden">
              <button
                onClick={() => setActiveScreen('home')}
                className="px-3 py-1 rounded-full bg-[#FFFDF9] border border-[#C8A17E] text-xs font-extrabold text-[#5A3E2B] cursor-pointer"
              >
                ← 回房间首页
              </button>
              <button
                onClick={() => setActiveScreen('phone')}
                className="px-3 py-1 rounded-full bg-[#FFFDF9] border border-[#C8A17E] text-xs font-extrabold text-[#5A3E2B] cursor-pointer"
              >
                📱 手机桌面
              </button>
            </div>
          )}

          <Suspense
            fallback={
              <div className="cream-card p-6 text-center text-xs font-bold text-[#8A6852]">
                正在打开功能界面...
              </div>
            }
          >
            {renderScreen()}
          </Suspense>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar matching Section 11 of UI Kit */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#FFFDF9]/96 backdrop-blur-xs border-t-2 border-[#C8A17E] px-2 py-1.5">
        <div className="max-w-lg mx-auto grid grid-cols-5 gap-1">
          {bottomNavItems.map((item) => {
            const active = activeScreen === item.screen;
            return (
              <button
                key={item.screen}
                onClick={() => setActiveScreen(item.screen)}
                className={`py-1.5 rounded-2xl flex flex-col items-center justify-center relative cursor-pointer transition ${
                  active ? 'bg-[#FFEED8] border border-[#C8A17E]' : ''
                }`}
              >
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute top-0.5 right-3 px-1.5 rounded-full bg-[#E97272] text-white text-[9px] font-black">
                    {item.badge}
                  </span>
                )}
                <img src={item.icon} alt={item.label} className="w-6 h-6 object-contain" />
                <span
                  className={`text-[11px] font-extrabold mt-0.5 ${
                    active ? 'text-[#E97272]' : 'text-[#7A5943]'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Notification Pill */}
      {toast && (
        <div className="fixed top-16 sm:top-[68px] right-4 left-4 z-40 pointer-events-none flex justify-center">
          <div className="pointer-events-auto max-w-md px-4 py-2 rounded-2xl bg-[#5A3E2B] text-[#FFF8EE] border-2 border-[#FFE184] shadow-lg text-xs font-bold flex items-center gap-2 animate-pop-in">
            <span>✨</span>
            <span>{toast}</span>
          </div>
        </div>
      )}

      {/* Batch Multi-Day Summary Modal (takes precedence so player reads week/month recap first) */}
      {lastBatchSummary && (
        <BatchSummaryModal
          day={game.day}
          dateLabel={dateLabel}
          summary={lastBatchSummary}
          hasPendingEvent={Boolean(game.pendingEvent)}
          onClose={clearBatchSummary}
        />
      )}

      {/* Event Modal */}
      {!lastBatchSummary && game.pendingEvent && (
        <EventTriggerModal
          event={game.pendingEvent}
          onChoose={(c) => resolvePendingEvent(c)}
        />
      )}

      {/* Morning Settlement Modal */}
      {!lastBatchSummary && !game.pendingEvent && lastSettlementNotices.length > 0 && (
        <SettlementNoticesModal
          day={game.day}
          dateLabel={dateLabel}
          weather={game.weather}
          temperature={game.temperature}
          notices={lastSettlementNotices}
          onClose={clearSettlementNotices}
        />
      )}
    </div>
  );
};

export default App;

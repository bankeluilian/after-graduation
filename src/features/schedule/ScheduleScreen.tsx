import React, { useState } from 'react';
import { ActionId, TimeSlot } from '../../engine/types';
import { ACTION_CATALOG, canScheduleActionInSlot } from '../../engine/actions';
import { advanceCalendar, getWeeklyCityTrend, isWorkday, TIME_SLOT_META, WEEKDAY_LABELS } from '../../engine/clock';
import { useGameStore } from '../../store/gameStore';

const SLOTS: TimeSlot[] = ['morning', 'afternoon', 'evening', 'lateNight'];

export const ScheduleScreen: React.FC = () => {
  const {
    game,
    setSlotAction,
    executeSingleSlot,
    executeFullDayAndAdvance,
    copyYesterdayPlan,
    saveCurrentAsTemplate,
    applyRoutinePreset,
    toggleAutoApplyTemplate,
    advanceMultipleDays,
  } = useGameStore();
  const [pickingSlot, setPickingSlot] = useState<TimeSlot | null>('evening');
  const [filterCat, setFilterCat] = useState<string>('全部');
  const [showTemplates, setShowTemplates] = useState<boolean>(false);

  // Build 7-day strip starting from today
  const sevenDays = Array.from({ length: 7 }).map((_, i) => {
    let y = game.year;
    let m = game.month;
    let d = game.dayOfMonth;
    let w = game.weekdayIndex;
    for (let step = 0; step < i; step++) {
      const next = advanceCalendar(y, m, d, w);
      y = next.year;
      m = next.month;
      d = next.dayOfMonth;
      w = next.weekdayIndex;
    }
    return { index: i, dayOfMonth: d, weekday: WEEKDAY_LABELS[w] };
  });

  const onWorkday =
    game.job !== null && isWorkday(game.weekdayIndex, game.job.scheduleType, game.day);

  const actionList = Object.values(ACTION_CATALOG);
  const categories = ['全部', '职场', '求职', '生活', '成长', '副业', '社交'];
  const weeklyTrend = getWeeklyCityTrend(game.day);

  return (
    <div className="space-y-4 animate-pop-in">
      {/* Main Schedule Card matching mockup Screen 2 */}
      <div className="cream-card p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <img src="./assets/icons/schedule.png" alt="日程" className="w-7 h-7 object-contain" />
            <h2 className="text-xl font-black text-[#5A3E2B]">日程安排</h2>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#FFF2DF] border border-[#DFBF9F]">
            {onWorkday ? '💼 今日工作日（白天上班）' : '🌿 今日自由支配'}
          </span>
        </div>

        {/* Weekly City Trend Banner */}
        <div className="mb-3 px-3 py-2 rounded-2xl bg-[#FFF4CC] border border-[#C8A17E] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full bg-[#FFE184] border border-[#5A3E2B] text-[10px] font-black text-[#5A3E2B]">
              第{weeklyTrend.weekIndex}周 · {weeklyTrend.badge}
            </span>
            <span className="font-black text-[#5A3E2B]">{weeklyTrend.title}</span>
          </div>
          <span className="text-[11px] font-semibold text-[#7A5943]">{weeklyTrend.effectText}</span>
        </div>

        {/* 7-day date strip */}
        <div className="grid grid-cols-7 gap-1.5 mb-3 bg-[#FFF6E9] p-2 rounded-2xl border border-[#E5CCB2]">
          {sevenDays.map((day) => {
            const isToday = day.index === 0;
            return (
              <div
                key={day.index}
                className={`py-2 rounded-xl text-center border ${
                  isToday
                    ? 'bg-[#FF9494] border-[#5A3E2B] text-white shadow-xs'
                    : 'bg-[#FFFDF9] border-[#E8D2BA] text-[#5A3E2B]'
                }`}
              >
                <div className="text-[10px] font-bold opacity-85">
                  {isToday ? '今' : day.weekday}
                </div>
                <div className="text-sm font-black num-tabular">{day.dayOfMonth}</div>
              </div>
            );
          })}
        </div>

        {/* Quick Copy Yesterday + Routine Templates Toolbar */}
        <div className="mb-3.5 p-3 rounded-2xl bg-[#FFF8EE] border border-[#E5CCB2] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={copyYesterdayPlan}
                className="px-3 py-1 rounded-full bg-[#FFE184] border-2 border-[#5A3E2B] text-xs font-black text-[#5A3E2B] cursor-pointer hover:brightness-105"
              >
                📋 复制昨日安排
              </button>
              <button
                onClick={() => saveCurrentAsTemplate(onWorkday ? 'workday' : 'restday')}
                className="px-3 py-1 rounded-full bg-[#FFFDF9] border border-[#C8A17E] text-xs font-extrabold text-[#5A3E2B] cursor-pointer hover:bg-[#FFEED8]"
              >
                💾 设为{onWorkday ? '工作日' : '休息日'}模板
              </button>
              <button
                onClick={() => setShowTemplates((v) => !v)}
                className="px-2.5 py-1 rounded-full bg-[#FFFDF9] border border-[#DFBF9F] text-xs font-bold text-[#8A6852] cursor-pointer"
              >
                {showTemplates ? '收起预设 ▲' : '作息预设 ▼'}
              </button>
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5A3E2B] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={game.autoApplyTemplate}
                onChange={(e) => toggleAutoApplyTemplate(e.target.checked)}
                className="accent-[#94D3A2] w-4 h-4"
              />
              <span>跨天自动沿用模板</span>
            </label>
          </div>

          {showTemplates && (
            <div className="pt-2 border-t border-[#EAD3BA] space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'balanced' as const, label: '🌱 养生攒钱流（做饭+早睡）' },
                  { id: 'hustler' as const, label: '💼 职场冲刺流（揽活+学习）' },
                  { id: 'sidehustle' as const, label: '🎬 副业创收流（自媒体+跑腿）' },
                ].map((p) => (
                  <button
                    key={p.id}
                    onClick={() => applyRoutinePreset(p.id)}
                    className="px-2.5 py-1 rounded-full bg-[#EAF8ED] border border-[#82C692] text-[11px] font-black text-[#2F5938] cursor-pointer hover:brightness-95"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="text-[11px] text-[#7A5943] grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <div>
                  <strong>工作日模板：</strong>
                  {SLOTS.map((s) =>
                    game.workdayTemplate[s] ? ACTION_CATALOG[game.workdayTemplate[s]!].title : '空'
                  ).join(' → ')}
                </div>
                <div>
                  <strong>休息日模板：</strong>
                  {SLOTS.map((s) =>
                    game.restdayTemplate[s] ? ACTION_CATALOG[game.restdayTemplate[s]!].title : '空'
                  ).join(' → ')}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4 Time Slots */}
        <div className="space-y-2.5">
          {SLOTS.map((slot) => {
            const meta = TIME_SLOT_META[slot];
            const actionId = game.dayPlan[slot];
            const def = actionId ? ACTION_CATALOG[actionId] : null;
            const done = game.completedSlots.includes(slot);
            const isPicking = pickingSlot === slot;

            return (
              <div
                key={slot}
                className={`p-3 rounded-2xl border-2 transition ${
                  done
                    ? 'bg-[#EAF8ED] border-[#82C692]'
                    : isPicking
                    ? 'bg-[#FFF3DC] border-[#5A3E2B]'
                    : 'bg-[#FFFDF9] border-[#DFBF9F]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-xl border border-[#C8A17E] flex flex-col items-center justify-center shrink-0 ${
                        meta.isDaytime ? 'bg-[#FFF1C9]' : 'bg-[#ECE4FF]'
                      }`}
                    >
                      <span className="text-sm">{meta.isDaytime ? '☀️' : '🌙'}</span>
                      <span className="text-[10px] font-black text-[#5A3E2B]">{meta.label}</span>
                    </div>

                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#8A6852] num-tabular">
                        {meta.hours}
                      </div>
                      {def ? (
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <img src={def.icon} alt={def.title} className="w-5 h-5 object-contain" />
                          <span className="text-sm font-black text-[#5A3E2B] truncate">
                            {def.title}
                          </span>
                        </div>
                      ) : (
                        <div className="text-sm font-bold text-[#B3937A] mt-0.5">
                          未安排（点击右侧选择行动）
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {done ? (
                      <span className="px-2.5 py-1 rounded-full bg-[#94D3A2] border border-[#5A3E2B] text-xs font-black text-[#26412B]">
                        ✓ 已完成
                      </span>
                    ) : (
                      <>
                        {def && (
                          <button
                            onClick={() => executeSingleSlot(slot)}
                            className="px-2.5 py-1 rounded-full bg-[#FFE184] border-2 border-[#5A3E2B] text-xs font-extrabold cursor-pointer hover:brightness-105"
                          >
                            执行
                          </button>
                        )}
                        <button
                          onClick={() => setPickingSlot(isPicking ? null : slot)}
                          className="px-2.5 py-1 rounded-full bg-[#FFFDF9] border-2 border-[#C8A17E] text-xs font-extrabold text-[#5A3E2B] cursor-pointer"
                        >
                          {isPicking ? '收起' : def ? '更换' : '选择'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Primary 1-day CTA + Weekly / Monthly Batch Advance */}
        <div className="mt-4 space-y-2.5">
          <button
            onClick={() => executeFullDayAndAdvance()}
            className="cream-btn w-full py-3.5 bg-[#FF9494] text-[#4C241E] text-base font-black flex items-center justify-center gap-2"
          >
            <span>▶ 开始执行今日日程并进入明天 (+1天)</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => advanceMultipleDays(7)}
              className="cream-btn py-2.5 px-3 bg-[#FFE184] text-[#5A3E2B] text-xs sm:text-sm font-black flex items-center justify-center gap-1.5"
            >
              <span>⏩ 按模板连过本周 (+7天)</span>
            </button>
            <button
              onClick={() => advanceMultipleDays(30)}
              className="cream-btn py-2.5 px-3 bg-[#94D3A2] text-[#28422E] text-xs sm:text-sm font-black flex items-center justify-center gap-1.5"
            >
              <span>🗓️ 按模板快进一月 (+30天)</span>
            </button>
          </div>

          <p className="text-[11px] text-center text-[#8A6852]">
            连过周/月会按「工作日 / 休息日」模板自动推进，遇突发事件、低健康或资金告急会自动停下等待决策
          </p>
        </div>
      </div>

      {/* Action Picker Drawer */}
      {pickingSlot && !game.completedSlots.includes(pickingSlot) && (
        <div className="cream-card p-4 space-y-3 animate-pop-in">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-black text-[#5A3E2B]">
              为「{TIME_SLOT_META[pickingSlot].label}」选择安排
            </h3>
            <div className="flex flex-wrap gap-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFilterCat(cat)}
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold border cursor-pointer ${
                    filterCat === cat
                      ? 'bg-[#FF9494] text-white border-[#5A3E2B]'
                      : 'bg-[#FFF8EE] text-[#7A5943] border-[#DFBF9F]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
            {actionList
              .filter((a) => filterCat === '全部' || a.category === filterCat)
              .map((act) => {
                const check = canScheduleActionInSlot(game, pickingSlot, act.id as ActionId);
                const selected = game.dayPlan[pickingSlot] === act.id;
                return (
                  <button
                    key={act.id}
                    disabled={!check.allowed}
                    onClick={() => {
                      setSlotAction(pickingSlot, act.id);
                      setPickingSlot(null);
                    }}
                    className={`p-2.5 rounded-2xl border-2 text-left transition flex items-start gap-2.5 ${
                      selected
                        ? 'bg-[#FFE184] border-[#5A3E2B]'
                        : check.allowed
                        ? 'bg-[#FFFDF9] border-[#DFBF9F] hover:border-[#5A3E2B] cursor-pointer'
                        : 'bg-[#F5ECE2] border-[#E4D6C7] opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <img src={act.icon} alt={act.title} className="w-8 h-8 object-contain shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-black text-[#5A3E2B]">{act.title}</span>
                        <span className="text-[10px] font-bold text-[#8A6852] num-tabular">
                          {act.energyCost > 0
                            ? `⚡-${act.energyCost}`
                            : act.energyCost < 0
                            ? `⚡+${Math.abs(act.energyCost)}`
                            : ''}{' '}
                          {act.baseCashCost > 0 ? `¥-${act.baseCashCost}` : ''}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#7A5943] leading-snug mt-0.5">
                        {check.allowed ? act.description : check.reason}
                      </p>
                    </div>
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* Today's Execution Logs */}
      {game.dailyLogs.length > 0 && (
        <div className="cream-card p-4 space-y-2">
          <h3 className="text-sm font-black text-[#5A3E2B]">📝 今日已执行记录</h3>
          {game.dailyLogs.map((log, i) => (
            <div
              key={i}
              className="p-2.5 rounded-xl bg-[#FFF6E9] border border-[#E5CCB2] text-xs flex items-start justify-between gap-2"
            >
              <div>
                <span className="font-black text-[#5A3E2B]">
                  [{TIME_SLOT_META[log.slot].label}] {log.title}：
                </span>
                <span className="text-[#7A5943]">{log.summary}</span>
              </div>
              {log.cashDelta !== 0 && (
                <span
                  className={`font-black num-tabular shrink-0 ${
                    log.cashDelta > 0 ? 'text-[#4D9B5F]' : 'text-[#E97272]'
                  }`}
                >
                  {log.cashDelta > 0 ? `+¥${log.cashDelta}` : `-¥${Math.abs(log.cashDelta)}`}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

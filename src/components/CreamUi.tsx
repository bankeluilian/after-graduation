import React from 'react';
import { ActiveEventModal, GameEventChoice, PlayerStats } from '../engine/types';

export function pickProtagonistAvatar(stats: PlayerStats, hasEvent = false): string {
  if (hasEvent) return './assets/protagonist/surprised.png';
  if (stats.energy <= 28 || stats.stress >= 76) return './assets/protagonist/tired.png';
  if (stats.mood <= 34) return './assets/protagonist/sad.png';
  if (stats.mood >= 85 && stats.energy >= 65) return './assets/protagonist/excited.png';
  if (stats.mood >= 65) return './assets/protagonist/happy.png';
  return './assets/protagonist/normal.png';
}

export const ProtagonistAvatar: React.FC<{
  stats: PlayerStats;
  hasEvent?: boolean;
  size?: number;
  className?: string;
}> = ({ stats, hasEvent = false, size = 64, className = '' }) => {
  const src = pickProtagonistAvatar(stats, hasEvent);
  return (
    <div
      style={{ width: size, height: size }}
      className={`rounded-2xl bg-[#FFEED8] border-2 border-[#C8A17E] flex items-center justify-center overflow-hidden shrink-0 ${className}`}
    >
      <img src={src} alt="主角头像" className="w-full h-full object-contain p-0.5" />
    </div>
  );
};

export const StatBar: React.FC<{
  label: string;
  value: number;
  max?: number;
  color: string;
  icon?: string;
  inverseWarning?: boolean;
}> = ({ label, value, max = 100, color, icon, inverseWarning = false }) => {
  const pct = Math.max(0, Math.min(100, Math.round((value / max) * 100)));
  const isWarn = inverseWarning ? value >= 75 : value <= 28;
  return (
    <div className="flex items-center gap-2 text-xs">
      <div className="flex items-center gap-1 w-14 shrink-0 font-bold text-[#5A3E2B]">
        {icon && <span>{icon}</span>}
        <span>{label}</span>
      </div>
      <div className="relative flex-1 h-4 rounded-full bg-[#F5E6D3] border-[1.5px] border-[#8A6852] overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${pct}%`,
            backgroundColor: isWarn ? '#F06A6A' : color,
          }}
        />
        <span className="absolute inset-0 flex items-center justify-end pr-2 text-[10px] font-bold text-[#5A3E2B] num-tabular">
          {value}/{max}
        </span>
      </div>
    </div>
  );
};

export const EventTriggerModal: React.FC<{
  event: ActiveEventModal;
  onChoose: (choice: GameEventChoice) => void;
}> = ({ event, onChoose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-[#3B2618]/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md cream-card p-5 pt-7 relative animate-pop-in">
        {/* Ribbon header matching UI Kit */}
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-6 py-1.5 rounded-full bg-[#FF9494] border-2 border-[#5A3E2B] shadow-sm text-white font-bold text-sm tracking-wide whitespace-nowrap">
          ✨ {event.category}事件触发！
        </div>

        <div className="flex flex-col items-center text-center mt-2">
          <div className="w-20 h-20 rounded-2xl bg-[#FFF3E2] border-2 border-[#DFBF9F] flex items-center justify-center p-2 mb-3">
            <img src={event.icon} alt={event.title} className="w-full h-full object-contain" />
          </div>
          <h3 className="text-lg font-extrabold text-[#5A3E2B] mb-2">{event.title}</h3>
          <p className="text-sm text-[#7A5943] leading-relaxed mb-5 bg-[#FFF8EE] p-3.5 rounded-2xl border border-[#EAD3BA] w-full text-left">
            {event.description}
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          {event.choices.map((c, idx) => (
            <button
              key={c.id}
              onClick={() => onChoose(c)}
              className={`cream-btn w-full py-2.5 px-4 text-left flex items-center justify-between gap-2 text-sm ${
                idx === 0
                  ? 'bg-[#FF9E9D] text-[#4B2C1D]'
                  : 'bg-[#FFF3E0] text-[#5A3E2B]'
              }`}
            >
              <span className="font-bold">▸ {c.label}</span>
              {c.costHint && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/75 border border-[#C8A17E] shrink-0 num-tabular">
                  {c.costHint}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export const SettlementNoticesModal: React.FC<{
  day: number;
  dateLabel: string;
  weather: string;
  temperature: number;
  notices: string[];
  onClose: () => void;
}> = ({ day, dateLabel, weather, temperature, notices, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-[#3B2618]/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md cream-card p-5 relative animate-pop-in">
        <div className="flex items-center gap-3 mb-3">
          <img src="./assets/stickers/cat_peek.png" alt="小猫" className="w-12 h-10 object-contain" />
          <div>
            <div className="text-xs font-bold text-[#A57A5C]">新的一天开启啦 · 毕业后第 {day} 天</div>
            <h3 className="text-base font-extrabold text-[#5A3E2B]">
              {dateLabel} · {weather} {temperature}°C
            </h3>
          </div>
        </div>

        <div className="bg-[#FFF6E9] rounded-2xl border border-[#E5CCB2] p-3.5 space-y-2 mb-4 max-h-60 overflow-y-auto">
          {notices.length > 0 ? (
            notices.map((n, i) => (
              <div key={i} className="text-sm text-[#5A3E2B] flex items-start gap-2">
                <span className="text-[#E97272] font-bold">•</span>
                <span>{n}</span>
              </div>
            ))
          ) : (
            <div className="text-sm text-[#7A5943]">
              昨晚睡了个踏实觉，新的一天记得按时吃饭，看看手机「日程」和「消息」吧！
            </div>
          )}
        </div>

        <button
          onClick={onClose}
          className="cream-btn w-full py-2.5 bg-[#94D3A2] text-[#354E3A] text-sm font-extrabold"
        >
          伸个懒腰，开始今天！
        </button>
      </div>
    </div>
  );
};

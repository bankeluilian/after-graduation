import { CityConfig, TimeSlot, WeatherType } from './types';
import { nextInt, pickWeighted } from './rng';

export const DAYS_IN_MONTH: Record<number, number> = {
  1: 31,
  2: 28,
  3: 31,
  4: 30,
  5: 31,
  6: 30,
  7: 31,
  8: 31,
  9: 30,
  10: 31,
  11: 30,
  12: 31,
};

export const WEEKDAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'] as const;

export const TIME_SLOT_META: Record<
  TimeSlot,
  { label: string; hours: string; isDaytime: boolean }
> = {
  morning: { label: '上午', hours: '08:30 - 12:00', isDaytime: true },
  afternoon: { label: '下午', hours: '13:30 - 17:30', isDaytime: true },
  evening: { label: '晚上', hours: '18:30 - 21:30', isDaytime: false },
  lateNight: { label: '深夜', hours: '21:30 - 23:30', isDaytime: false },
};

export const MONTH_THEMES: Record<number, { title: string; summary: string }> = {
  7: { title: '毕业启程季', summary: '退宿打包、求职投递、安顿新城市' },
  8: { title: '盛夏适应期', summary: '高温防暑、试用期适应与租房磨合' },
  9: { title: '中秋团圆月', summary: '渐入秋天，中秋礼盒与社交聚会' },
  10: { title: '国庆黄金周', summary: '长假休整、短途出行或加班三倍薪' },
  11: { title: '双十一消费潮', summary: '换季添衣与理性消费考验' },
  12: { title: '年终总结月', summary: '年度绩效评定、年会与储蓄盘点' },
  1: { title: '春运筹备期', summary: '抢票回家或规划留城过年' },
  2: { title: '新春佳节', summary: '春节红包、亲友问候与新年愿景' },
  3: { title: '个税汇算·春招', summary: '个税年度汇算退补税、金三银四机遇' },
  4: { title: '春日跳槽季', summary: '职场跃迁与新机会评估' },
  5: { title: '五一微旅行', summary: '初夏出游、副业摆摊好时节' },
  6: { title: '年中618大促', summary: '毕业一周年节点与年中预算管理' },
};

export function advanceCalendar(
  year: number,
  month: number,
  dayOfMonth: number,
  weekdayIndex: number
): { year: number; month: number; dayOfMonth: number; weekdayIndex: number } {
  const maxDays = DAYS_IN_MONTH[month] ?? 30;
  let nextDay = dayOfMonth + 1;
  let nextMonth = month;
  let nextYear = year;
  if (nextDay > maxDays) {
    nextDay = 1;
    nextMonth += 1;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
  }
  const nextWeekday = (weekdayIndex + 1) % 7;
  return { year: nextYear, month: nextMonth, dayOfMonth: nextDay, weekdayIndex: nextWeekday };
}

export function isWorkday(
  weekdayIndex: number,
  scheduleType: '双休' | '大小周' | '单休',
  dayNumber: number
): boolean {
  // weekdayIndex: 0=Mon..4=Fri, 5=Sat, 6=Sun
  if (weekdayIndex <= 4) return true;
  if (weekdayIndex === 6) return false;
  // Saturday:
  if (scheduleType === '单休') return true;
  if (scheduleType === '大小周') {
    const weekNumber = Math.floor((dayNumber - 1) / 7);
    return weekNumber % 2 === 1;
  }
  return false;
}

export function rollCityWeather(
  rngState: number,
  city: CityConfig,
  month: number
): { weather: WeatherType; temperature: number; nextState: number } {
  const weights = city.climateByMonth[month] ?? { 晴天: 6, 阴天: 3, 暴雨: 1 };
  const { value: weather, nextState: s1 } = pickWeighted<WeatherType>(rngState, weights, '晴天');

  let minT = 18;
  let maxT = 26;
  if (month === 7 || month === 8) {
    minT = city.id === 'beijing' ? 25 : 27;
    maxT = city.id === 'beijing' ? 35 : 37;
  } else if (month === 12 || month === 1 || month === 2) {
    minT = city.id === 'beijing' ? -7 : city.id === 'shenzhen' ? 13 : 2;
    maxT = city.id === 'beijing' ? 4 : city.id === 'shenzhen' ? 21 : 11;
  } else if (month === 3 || month === 4 || month === 10 || month === 11) {
    minT = city.id === 'beijing' ? 9 : 14;
    maxT = city.id === 'beijing' ? 20 : 24;
  }
  if (weather === '高温') {
    minT += 4;
    maxT += 4;
  } else if (weather === '寒潮') {
    minT -= 5;
    maxT -= 5;
  }
  const { value: temperature, nextState: s2 } = nextInt(s1, minT, maxT);
  return { weather, temperature, nextState: s2 };
}

export function formatDateLabel(year: number, month: number, dayOfMonth: number, weekdayIndex: number): string {
  return `第${year}年 ${month}月${dayOfMonth}日 (周${WEEKDAY_LABELS[weekdayIndex] ?? '一'})`;
}

export type WeeklyTrendId = 'traffic' | 'discount' | 'wellness' | 'market';

export interface WeeklyCityTrend {
  id: WeeklyTrendId;
  weekIndex: number;
  title: string;
  badge: string;
  effectText: string;
}

const WEEKLY_TRENDS: Omit<WeeklyCityTrend, 'weekIndex'>[] = [
  {
    id: 'traffic',
    title: '内容创作者流量扶持周',
    badge: '🎬 副业创收 +25%',
    effectText: '本周发自媒体与自由职业外包单价提升 25%，适合下班多攒创收！',
  },
  {
    id: 'discount',
    title: '全城软装家居焕新节',
    badge: '🛋️ 家具全场 85 折',
    effectText: '本周在「安居家 · 房间装修」购置所有软装家具享 85 折特惠！',
  },
  {
    id: 'wellness',
    title: '都市健康森呼吸行动周',
    badge: '🌿 运动减压 +25%',
    effectText: '本周锻炼与静心休息额外多回心情并更快降压！',
  },
  {
    id: 'market',
    title: '数字产业与兼职旺季周',
    badge: '📈 兼职补贴 +15%',
    effectText: '本周兼职跑腿补贴提升 15%，指数基金景气度小幅看暖！',
  },
];

export function getWeeklyCityTrend(dayNumber: number): WeeklyCityTrend {
  const weekIndex = Math.max(0, Math.floor((dayNumber - 1) / 7));
  const tpl = WEEKLY_TRENDS[weekIndex % WEEKLY_TRENDS.length];
  return { ...tpl, weekIndex: weekIndex + 1 };
}

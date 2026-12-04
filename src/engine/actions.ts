import {
  ActionExecutionLog,
  ActionId,
  CityConfig,
  GameState,
  PlayerStats,
  SkillKey,
  SkillsState,
  TimeSlot,
} from './types';
import { applyTransaction, roundMoney } from './economy';
import { getWeeklyCityTrend, isWorkday } from './clock';
import { nextInt } from './rng';

export interface ActionDefinition {
  id: ActionId;
  title: string;
  category: '职场' | '求职' | '生活' | '成长' | '副业' | '社交';
  description: string;
  allowedSlots: TimeSlot[];
  energyCost: number;
  baseCashCost: number;
  requiresJob?: boolean;
  requiresPet?: boolean;
  requiresLaptop?: boolean;
  icon: string;
}

export const ACTION_CATALOG: Record<ActionId, ActionDefinition> = {
  work_focus: {
    id: 'work_focus',
    title: '专注工作',
    category: '职场',
    description: '踏实完成手头任务，稳步提升绩效与职场经验。',
    allowedSlots: ['morning', 'afternoon'],
    energyCost: 22,
    baseCashCost: 0,
    requiresJob: true,
    icon: './assets/icons/job.png',
  },
  work_proactive: {
    id: 'work_proactive',
    title: '主动揽活加班',
    category: '职场',
    description: '积极承担重点项目，领导评价提升更快，但压力和消耗较大。',
    allowedSlots: ['morning', 'afternoon'],
    energyCost: 30,
    baseCashCost: 0,
    requiresJob: true,
    icon: './assets/icons/growth.png',
  },
  work_slack: {
    id: 'work_slack',
    title: '适度摸鱼休整',
    category: '职场',
    description: '回复消息间隙喘口气、拉伸喝水，缓解高压。',
    allowedSlots: ['morning', 'afternoon'],
    energyCost: 8,
    baseCashCost: 0,
    requiresJob: true,
    icon: './assets/icons/life.png',
  },
  work_evidence: {
    id: 'work_evidence',
    title: '整理考勤与工作留痕',
    category: '职场',
    description: '在完成本职工作同时导出打卡、加班与沟通记录，保护劳动权益。',
    allowedSlots: ['morning', 'afternoon'],
    energyCost: 20,
    baseCashCost: 0,
    requiresJob: true,
    icon: './assets/icons/album.png',
  },
  apply_jobs: {
    id: 'apply_jobs',
    title: '筛选投递简历',
    category: '求职',
    description: '研究招聘JD、优化简历，提升面试邀约率与职场能力。',
    allowedSlots: ['morning', 'afternoon', 'evening'],
    energyCost: 14,
    baseCashCost: 0,
    icon: './assets/icons/job.png',
  },
  browse_houses: {
    id: 'browse_houses',
    title: '实地看房排雷',
    category: '生活',
    description: '穿梭街区实地考察房源采光、水电与隔音。',
    allowedSlots: ['morning', 'afternoon', 'evening'],
    energyCost: 16,
    baseCashCost: 6,
    icon: './assets/icons/rent.png',
  },
  cook_meal: {
    id: 'cook_meal',
    title: '自己买菜做饭',
    category: '生活',
    description: '晚间逛菜市买特价菜，做出热乎家常菜，省钱又疗愈。',
    allowedSlots: ['afternoon', 'evening'],
    energyCost: 12,
    baseCashCost: 16,
    icon: './assets/icons/life.png',
  },
  eat_takeout: {
    id: 'eat_takeout',
    title: '点外卖加餐',
    category: '生活',
    description: '省时省力补充饥饿与心情，但餐饮开支略高。',
    allowedSlots: ['morning', 'afternoon', 'evening', 'lateNight'],
    energyCost: 2,
    baseCashCost: 32,
    icon: './assets/icons/shop.png',
  },
  eat_convenience: {
    id: 'eat_convenience',
    title: '便利店/早餐摊简餐',
    category: '生活',
    description: '热包子豆浆或便利店便当，和王阿姨/便利店叔叔聊两句。',
    allowedSlots: ['morning', 'afternoon', 'evening', 'lateNight'],
    energyCost: 4,
    baseCashCost: 14,
    icon: './assets/icons/life.png',
  },
  study_career: {
    id: 'study_career',
    title: '提升职场技能',
    category: '成长',
    description: '复盘业务文档、练习沟通表达与面试技巧。',
    allowedSlots: ['morning', 'afternoon', 'evening', 'lateNight'],
    energyCost: 16,
    baseCashCost: 0,
    icon: './assets/icons/skill.png',
  },
  study_cooking: {
    id: 'study_cooking',
    title: '钻研食谱厨艺',
    category: '成长',
    description: '练习备菜火候与家常菜搭配，顺便做好明天的便当。',
    allowedSlots: ['evening', 'lateNight'],
    energyCost: 12,
    baseCashCost: 14,
    icon: './assets/icons/life.png',
  },
  study_finance: {
    id: 'study_finance',
    title: '学习理财与记账复盘',
    category: '成长',
    description: '梳理账单预算、社保公积金与税收知识。',
    allowedSlots: ['evening', 'lateNight'],
    energyCost: 12,
    baseCashCost: 0,
    icon: './assets/icons/finance.png',
  },
  study_repair: {
    id: 'study_repair',
    title: '学习家居维修技巧',
    category: '成长',
    description: '掌握更换配件、电路检查与小修小补。',
    allowedSlots: ['evening', 'lateNight'],
    energyCost: 12,
    baseCashCost: 0,
    icon: './assets/icons/skill.png',
  },
  exercise: {
    id: 'exercise',
    title: '公园慢跑运动',
    category: '生活',
    description: '出出汗释放多巴胺，稳步提升健康与睡眠质量。',
    allowedSlots: ['morning', 'afternoon', 'evening'],
    energyCost: 18,
    baseCashCost: 0,
    icon: './assets/icons/growth.png',
  },
  meditate_rest: {
    id: 'meditate_rest',
    title: '居家休息放空',
    category: '生活',
    description: '泡杯热茶听听歌，恢复精力与心理韧性。',
    allowedSlots: ['morning', 'afternoon', 'evening', 'lateNight'],
    energyCost: -14,
    baseCashCost: 0,
    icon: './assets/icons/album.png',
  },
  parttime_delivery: {
    id: 'parttime_delivery',
    title: '兼职跑腿/家教',
    category: '副业',
    description: '利用空闲时段接单补贴生活费，体力消耗较大。',
    allowedSlots: ['morning', 'afternoon', 'evening'],
    energyCost: 26,
    baseCashCost: 0,
    icon: './assets/icons/sidehustle.png',
  },
  side_content: {
    id: 'side_content',
    title: '拍摄剪辑自媒体',
    category: '副业',
    description: '记录独居日常或实用测评，积累粉丝获得长尾收益。',
    allowedSlots: ['afternoon', 'evening', 'lateNight'],
    energyCost: 18,
    baseCashCost: 0,
    icon: './assets/icons/sidehustle.png',
  },
  side_freelance: {
    id: 'side_freelance',
    title: '接取自由职业外包',
    category: '副业',
    description: '运用专业技能承接 PPT、设计、文案或代码小单。',
    allowedSlots: ['afternoon', 'evening', 'lateNight'],
    energyCost: 22,
    baseCashCost: 0,
    requiresLaptop: true,
    icon: './assets/icons/job.png',
  },
  side_stall: {
    id: 'side_stall',
    title: '夜市摆摊体验',
    category: '副业',
    description: '进货手作小物或饮品出摊，收益受天气与客流影响。',
    allowedSlots: ['evening'],
    energyCost: 22,
    baseCashCost: 35,
    icon: './assets/icons/shop.png',
  },
  social_hangout: {
    id: 'social_hangout',
    title: '约朋友/室友小聚',
    category: '社交',
    description: 'AA制吃顿热气腾腾的饭，增进人际关系并恢复心情。',
    allowedSlots: ['afternoon', 'evening'],
    energyCost: 12,
    baseCashCost: 48,
    icon: './assets/icons/social.png',
  },
  pet_care: {
    id: 'pet_care',
    title: '陪毛孩子玩耍清洁',
    category: '生活',
    description: '铲屎梳毛、互动陪玩，毛孩子开心你也超级治愈。',
    allowedSlots: ['morning', 'evening', 'lateNight'],
    energyCost: 8,
    baseCashCost: 12,
    requiresPet: true,
    icon: './assets/icons/pet.png',
  },
  clean_room: {
    id: 'clean_room',
    title: '收拾整理房间',
    category: '生活',
    description: '洗晒床单、清扫桌面，个人卫生与心情同时变好。',
    allowedSlots: ['morning', 'afternoon', 'evening'],
    energyCost: 12,
    baseCashCost: 0,
    icon: './assets/icons/rent.png',
  },
  sleep_early: {
    id: 'sleep_early',
    title: '泡脚早睡养生',
    category: '生活',
    description: '放下手机早早入睡，大幅提升次日睡眠质量与精力上限。',
    allowedSlots: ['evening', 'lateNight'],
    energyCost: -18,
    baseCashCost: 0,
    icon: './assets/icons/schedule.png',
  },
};

export function clampStat(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

export function applyStatsDelta(stats: PlayerStats, delta: Partial<PlayerStats>): PlayerStats {
  return {
    health: clampStat(stats.health + (delta.health ?? 0)),
    energy: clampStat(stats.energy + (delta.energy ?? 0)),
    mood: clampStat(stats.mood + (delta.mood ?? 0)),
    stress: clampStat(stats.stress + (delta.stress ?? 0)),
    hunger: clampStat(stats.hunger + (delta.hunger ?? 0)),
    hygiene: clampStat(stats.hygiene + (delta.hygiene ?? 0)),
    sleepQuality: clampStat(stats.sleepQuality + (delta.sleepQuality ?? 0)),
  };
}

export const SKILL_XP_THRESHOLDS: Record<number, number> = {
  1: 60,
  2: 120,
  3: 200,
  4: 300,
  5: 9999,
};

export function addSkillXp(
  skills: SkillsState,
  key: SkillKey,
  xpGain: number
): { skills: SkillsState; leveledUpTo: number | null } {
  const cur = skills[key];
  if (cur.level >= 5 || xpGain <= 0) {
    return { skills, leveledUpTo: null };
  }
  let level = cur.level;
  let xp = cur.xp + Math.round(xpGain);
  let leveledUpTo: number | null = null;
  while (level < 5) {
    const need = SKILL_XP_THRESHOLDS[level] ?? 300;
    if (xp >= need) {
      xp -= need;
      level += 1;
      leveledUpTo = level;
    } else {
      break;
    }
  }
  if (level >= 5) xp = 0;
  return {
    skills: {
      ...skills,
      [key]: { level, xp },
    },
    leveledUpTo,
  };
}

export function canScheduleActionInSlot(
  state: GameState,
  slot: TimeSlot,
  actionId: ActionId
): { allowed: boolean; reason?: string } {
  const def = ACTION_CATALOG[actionId];
  if (!def.allowedSlots.includes(slot)) {
    return { allowed: false, reason: `「${def.title}」不适合安排在当前时段` };
  }
  if (def.requiresJob && !state.job) {
    return { allowed: false, reason: '需要先入职一份工作才能执行职场行动' };
  }
  if (def.requiresPet && !state.pet.adopted) {
    return { allowed: false, reason: '还没有领养宠物哦' };
  }
  if (def.requiresLaptop && !state.packedItems.includes('laptop') && !state.inventory.some((i) => i.id === 'laptop')) {
    return { allowed: false, reason: '需要有笔记本电脑才能接取线上外包' };
  }
  // Work conflict guard: if employed on a workday, morning & afternoon belong to your job!
  const onWorkday = state.job !== null && isWorkday(state.weekdayIndex, state.job.scheduleType, state.day);
  if (onWorkday && (slot === 'morning' || slot === 'afternoon') && !def.requiresJob) {
    return { allowed: false, reason: '今天是工作日，上午与下午需要正常上班' };
  }
  if (!onWorkday && def.requiresJob) {
    return { allowed: false, reason: '非工作日无需打卡上班' };
  }
  return { allowed: true };
}

export function executeSlotAction(
  state: GameState,
  slot: TimeSlot,
  actionId: ActionId,
  city: CityConfig
): { state: GameState; log: ActionExecutionLog } {
  const check = canScheduleActionInSlot(state, slot, actionId);
  if (!check.allowed) {
    return {
      state,
      log: {
        slot,
        actionId,
        title: ACTION_CATALOG[actionId].title,
        summary: check.reason ?? '当前无法执行此行动',
        cashDelta: 0,
      },
    };
  }

  let next = { ...state };
  const def = ACTION_CATALOG[actionId];
  let cashDelta = 0;
  let summary = '';
  const ctx = { day: next.day, year: next.year, month: next.month, dayOfMonth: next.dayOfMonth };
  const resilienceFactor = Math.max(0.55, 1 - (next.skills.resilience.level - 1) * 0.1);
  const hasBooks = next.packedItems.includes('books');
  const studyBoost = hasBooks ? 1.25 : 1;

  const chargeExpense = (amount: number, category: 'food' | 'commute' | 'social' | 'pet' | 'other', title: string) => {
    if (amount <= 0) return;
    const res = applyTransaction(next.accounts, next.ledger, ctx, {
      account: 'cash',
      type: 'expense',
      category,
      amount,
      title,
    });
    next.accounts = res.accounts;
    next.ledger = res.ledger;
    cashDelta -= amount;
  };

  const addIncome = (amount: number, category: 'part_time' | 'side_hustle', title: string) => {
    if (amount <= 0) return;
    const res = applyTransaction(next.accounts, next.ledger, ctx, {
      account: 'cash',
      type: 'income',
      category,
      amount,
      title,
    });
    next.accounts = res.accounts;
    next.ledger = res.ledger;
    cashDelta += amount;
  };

  switch (actionId) {
    case 'work_focus': {
      next.stats = applyStatsDelta(next.stats, {
        energy: -20,
        stress: Math.round(9 * resilienceFactor),
        hunger: -14,
      });
      const sk = addSkillXp(next.skills, 'career', 14);
      next.skills = sk.skills;
      if (next.job) {
        next.job = {
          ...next.job,
          performance: Math.min(100, next.job.performance + 2),
          workDaysTotal: next.job.workDaysTotal + 0.5,
        };
      }
      summary = '专注推进业务需求，绩效稳步上升，职场经验 +14。';
      break;
    }
    case 'work_proactive': {
      next.stats = applyStatsDelta(next.stats, {
        energy: -28,
        stress: Math.round(15 * resilienceFactor),
        hunger: -18,
      });
      const sk = addSkillXp(next.skills, 'career', 22);
      next.skills = sk.skills;
      if (next.job) {
        next.job = {
          ...next.job,
          performance: Math.min(100, next.job.performance + 4),
          workDaysTotal: next.job.workDaysTotal + 0.5,
          overtimeCount: next.job.overtimeCount + 1,
        };
      }
      summary = '主动顶上急单并顺利交付，绩效 +4，职场经验 +22。';
      break;
    }
    case 'work_slack': {
      next.stats = applyStatsDelta(next.stats, {
        energy: -6,
        stress: -8,
        mood: +6,
        hunger: -10,
      });
      if (next.job) {
        next.job = {
          ...next.job,
          performance: Math.max(40, next.job.performance - 1),
          workDaysTotal: next.job.workDaysTotal + 0.5,
        };
      }
      summary = '茶水间泡杯乌龙茶摸了会儿鱼，压力 -8、心情 +6。';
      break;
    }
    case 'work_evidence': {
      next.stats = applyStatsDelta(next.stats, {
        energy: -18,
        stress: Math.round(6 * resilienceFactor),
        hunger: -12,
      });
      const sk = addSkillXp(next.skills, 'career', 10);
      next.skills = sk.skills;
      if (next.job) {
        const pool = ['考勤打卡截图', '加班审批记录', '工作沟通聊天记录', '月度工资流水'];
        const missing = pool.find((e) => !next.job!.evidenceCollected.includes(e));
        const nextEv = missing
          ? [...next.job.evidenceCollected, missing]
          : next.job.evidenceCollected;
        next.job = {
          ...next.job,
          workDaysTotal: next.job.workDaysTotal + 0.5,
          evidenceCollected: nextEv,
        };
        summary = missing
          ? `稳妥完成工作并归档了「${missing}」，劳动权益更有保障。`
          : '完成日常工作并核对了本月考勤与薪酬记录。';
      }
      break;
    }
    case 'apply_jobs': {
      next.stats = applyStatsDelta(next.stats, { energy: -14, stress: 4 });
      const sk = addSkillXp(next.skills, 'career', 12 * studyBoost);
      next.skills = sk.skills;
      summary = '在「招聘通」精细筛岗并打磨简历，职场经验上升。';
      break;
    }
    case 'browse_houses': {
      const discount = next.ownedVehicle?.commuteDiscount ?? 0;
      const commuteFee = Math.round(city.commuteTicketBase * (1 - discount));
      chargeExpense(commuteFee, 'commute', '看房交通费');
      next.stats = applyStatsDelta(next.stats, { energy: -16, hunger: -10 });
      summary = `实地奔波看了几处街区房源（${commuteFee === 0 ? '自驾省下交通费' : `交通费 ¥${commuteFee}`}），可在「安居家」App 查看并砍价签约。`;
      break;
    }
    case 'cook_meal': {
      const cookingLv = next.skills.cooking.level;
      const hasRiceCooker = next.packedItems.includes('rice_cooker');
      const discount = slot === 'evening' ? 0.72 : 1; // Evening supermarket discount!
      let mealCost = Math.round(city.mealCostBase * 0.65 * discount);
      if (cookingLv >= 2) mealCost = Math.round(mealCost * 0.75);
      if (next.preservedMeatMealsLeft > 0) {
        mealCost = Math.max(4, mealCost - 10);
        next.preservedMeatMealsLeft -= 1;
      }
      chargeExpense(mealCost, 'food', slot === 'evening' ? '晚市打折买菜做饭' : '买菜下厨');
      const sk = addSkillXp(next.skills, 'cooking', hasRiceCooker ? 22 : 16);
      next.skills = sk.skills;
      next.stats = applyStatsDelta(next.stats, {
        energy: -10,
        hunger: +42,
        mood: +(6 + cookingLv * 2),
        health: +2,
      });
      summary = `${slot === 'evening' ? '赶上超市晚间七折买菜，' : ''}做了热腾腾的自制料理（花费 ¥${mealCost}），饥饿大满足！`;
      break;
    }
    case 'eat_takeout': {
      const cost = Math.round(city.mealCostBase * 1.45);
      chargeExpense(cost, 'food', '外卖正餐');
      next.stats = applyStatsDelta(next.stats, { energy: -2, hunger: +38, mood: +4, health: -1 });
      summary = `点了一份香喷喷的外卖（¥${cost}），迅速补充能量。`;
      break;
    }
    case 'eat_convenience': {
      const cost = Math.round(city.mealCostBase * 0.7);
      chargeExpense(cost, 'food', '便利店/王阿姨早餐铺');
      next.stats = applyStatsDelta(next.stats, { energy: -4, hunger: +28, mood: +3 });
      summary = `在街口买了热乎简餐（¥${cost}），老板还多送了一句关心。`;
      break;
    }
    case 'study_career': {
      const gain = Math.round(24 * studyBoost);
      const sk = addSkillXp(next.skills, 'career', gain);
      next.skills = sk.skills;
      next.stats = applyStatsDelta(next.stats, { energy: -16, stress: 5 });
      summary = `系统学习专业与职场沟通课程，职场经验 +${gain}${sk.leveledUpTo ? `（升至 Lv.${sk.leveledUpTo}！）` : ''}。`;
      break;
    }
    case 'study_cooking': {
      const cost = 14;
      chargeExpense(cost, 'food', '试菜练习食材');
      const sk = addSkillXp(next.skills, 'cooking', 24);
      next.skills = sk.skills;
      next.stats = applyStatsDelta(next.stats, { energy: -12, hunger: +24, mood: +6 });
      summary = `跟着视频琢磨出新菜式（食材 ¥${cost}），厨艺经验 +24${sk.leveledUpTo ? `（升至 Lv.${sk.leveledUpTo}！）` : ''}。`;
      break;
    }
    case 'study_finance': {
      const gain = Math.round(24 * studyBoost);
      const sk = addSkillXp(next.skills, 'finance', gain);
      next.skills = sk.skills;
      next.stats = applyStatsDelta(next.stats, { energy: -12, stress: -2 });
      summary = `盘点了记账明细与五险一金政策，理财经验 +${gain}${sk.leveledUpTo ? `（升至 Lv.${sk.leveledUpTo}！）` : ''}。`;
      break;
    }
    case 'study_repair': {
      const gain = Math.round(24 * studyBoost);
      const sk = addSkillXp(next.skills, 'repair', gain);
      next.skills = sk.skills;
      next.stats = applyStatsDelta(next.stats, { energy: -12, mood: +2 });
      summary = `研究居家水电与工具箱用法，维修经验 +${gain}${sk.leveledUpTo ? `（升至 Lv.${sk.leveledUpTo}！）` : ''}。`;
      break;
    }
    case 'exercise': {
      const trendBonus = getWeeklyCityTrend(next.day).id === 'wellness' ? 4 : 0;
      const spaBoost = next.purchasedLifestyleIds.includes('life_spa_card') ? 5 : 0;
      const sk = addSkillXp(next.skills, 'resilience', 20 + trendBonus * 2);
      next.skills = sk.skills;
      next.stats = applyStatsDelta(next.stats, {
        energy: -16 + spaBoost,
        health: 6 + spaBoost + Math.round(trendBonus / 2),
        mood: 10 + spaBoost + trendBonus,
        stress: -12 - spaBoost - trendBonus,
        hygiene: -10,
        sleepQuality: +8,
      });
      summary = `去${spaBoost > 0 ? '会籍恒温健身SPA馆' : '附近公园'}锻炼放松${trendBonus > 0 ? '（健康周加成）' : ''}，身心舒畅，压力 -${12 + spaBoost + trendBonus}、心情 +${10 + spaBoost + trendBonus}。`;
      break;
    }
    case 'meditate_rest': {
      const trendBonus = getWeeklyCityTrend(next.day).id === 'wellness' ? 4 : 0;
      const spaBoost = next.purchasedLifestyleIds.includes('life_spa_card') ? 6 : 0;
      const sk = addSkillXp(next.skills, 'resilience', 14 + trendBonus * 2);
      next.skills = sk.skills;
      next.stats = applyStatsDelta(next.stats, {
        energy: 16 + spaBoost,
        mood: 8 + Math.round(spaBoost / 2) + trendBonus,
        stress: -14 - spaBoost - trendBonus,
      });
      summary = `窝在房间${spaBoost > 0 ? '享受SPA香氛护理与' : ''}静心听歌喝茶${trendBonus > 0 ? '（健康周加成）' : ''}，精力 +${16 + spaBoost}、压力 -${14 + spaBoost + trendBonus}。`;
      break;
    }
    case 'parttime_delivery': {
      const badWeather = next.weather === '暴雨' || next.weather === '台风' || next.weather === '寒潮';
      const trendMul = getWeeklyCityTrend(next.day).id === 'market' ? 1.15 : 1;
      const { value: bonus, nextState: s1 } = nextInt(next.rngState, 0, 35);
      next.rngState = s1;
      const pay = Math.round(((badWeather ? 115 : 85) + bonus) * trendMul);
      addIncome(pay, 'part_time', '兼职跑腿/小时工收入');
      next.stats = applyStatsDelta(next.stats, {
        energy: -26,
        hunger: -18,
        stress: badWeather ? +10 : +5,
        hygiene: -12,
      });
      summary = `${badWeather ? '顶着恶劣天气跑单补贴更高，' : ''}兼职顺利完成入账 ¥${pay}${trendMul > 1 ? '（旺季周+15%）' : ''}！`;
      break;
    }
    case 'side_content': {
      const hasLaptop = next.packedItems.includes('laptop');
      const rigMul = next.purchasedLifestyleIds.includes('life_creator_rig') ? 1.3 : 1;
      const trafficMul = getWeeklyCityTrend(next.day).id === 'traffic' ? 1.25 : 1;
      const { value: reach, nextState: s1 } = nextInt(next.rngState, 12, 48);
      next.rngState = s1;
      const gainedFans = Math.round((reach + Math.round(next.sideHustle.followers * 0.04)) * trafficMul);
      const nextFollowers = next.sideHustle.followers + gainedFans;
      const baseAdRev = nextFollowers >= 300 ? Math.round(45 + nextFollowers * 0.08) : 18;
      const adRev = Math.round(baseAdRev * rigMul * trafficMul);
      addIncome(adRev, 'side_hustle', '内容创作激励/商单收益');
      next.sideHustle = {
        ...next.sideHustle,
        followers: nextFollowers,
        postsPublished: next.sideHustle.postsPublished + 1,
        totalIncome: roundMoney(next.sideHustle.totalIncome + adRev),
      };
      next.stats = applyStatsDelta(next.stats, {
        energy: hasLaptop ? -15 : -22,
        mood: +6,
      });
      summary = `发布了新图文/视频！涨粉 ${gainedFans}（总粉丝 ${nextFollowers}），入账激励 ¥${adRev}${rigMul > 1 || trafficMul > 1 ? '（流量/设备加成）' : ''}。`;
      break;
    }
    case 'side_freelance': {
      const finLv = next.skills.finance.level;
      const carLv = next.skills.career.level;
      const rigMul = next.purchasedLifestyleIds.includes('life_creator_rig') ? 1.3 : 1;
      const trafficMul = getWeeklyCityTrend(next.day).id === 'traffic' ? 1.25 : 1;
      const { value: randPay, nextState: s1 } = nextInt(next.rngState, 120, 220);
      next.rngState = s1;
      const income = Math.round(randPay * (1 + (carLv - 1) * 0.12 + (finLv - 1) * 0.08) * rigMul * trafficMul);
      addIncome(income, 'side_hustle', '自由职业外包接单');
      next.sideHustle = {
        ...next.sideHustle,
        freelanceDone: next.sideHustle.freelanceDone + 1,
        totalIncome: roundMoney(next.sideHustle.totalIncome + income),
      };
      const sk = addSkillXp(next.skills, 'career', 14);
      next.skills = sk.skills;
      next.stats = applyStatsDelta(next.stats, { energy: -22, stress: +8 });
      summary = `高质交付一份自由职业委托单，净赚 ¥${income}${rigMul > 1 || trafficMul > 1 ? '（流量/设备加成）' : ''}！`;
      break;
    }
    case 'side_stall': {
      const materialCost = 35;
      chargeExpense(materialCost, 'other', '夜市摆摊进货成本');
      const badWeather = next.weather === '暴雨' || next.weather === '台风';
      const { value: gross, nextState: s1 } = nextInt(
        next.rngState,
        badWeather ? 20 : 85,
        badWeather ? 55 : 195
      );
      next.rngState = s1;
      const adjustedGross = Math.round(gross * (1 + (next.skills.finance.level - 1) * 0.1));
      addIncome(adjustedGross, 'side_hustle', '夜市摆摊营业额');
      next.sideHustle = {
        ...next.sideHustle,
        stallRuns: next.sideHustle.stallRuns + 1,
        totalIncome: roundMoney(next.sideHustle.totalIncome + Math.max(0, adjustedGross - materialCost)),
      };
      next.stats = applyStatsDelta(next.stats, { energy: -22, mood: badWeather ? -6 : +8 });
      summary = `${badWeather ? '遇上坏天气客流偏少，' : '烟火气满满地收摊啦！'}营业额 ¥${adjustedGross}（净利 ¥${adjustedGross - materialCost}）。`;
      break;
    }
    case 'social_hangout': {
      const cost = Math.round(city.mealCostBase * 2.2);
      chargeExpense(cost, 'social', '朋友聚餐/社交活动');
      next.stats = applyStatsDelta(next.stats, {
        energy: -10,
        hunger: +35,
        mood: +16,
        stress: -14,
      });
      // Boost met NPCs slightly
      const updatedNpcs = { ...next.npcs };
      for (const k of Object.keys(updatedNpcs)) {
        if (updatedNpcs[k].met) {
          updatedNpcs[k] = {
            ...updatedNpcs[k],
            affinity: Math.min(100, updatedNpcs[k].affinity + 5),
          };
        }
      }
      next.npcs = updatedNpcs;
      summary = `约上好友一起吃顿好的聊聊天（花费 ¥${cost}），心情大好、压力大幅缓解！`;
      break;
    }
    case 'pet_care': {
      const cost = 12;
      chargeExpense(cost, 'pet', '猫砂/宠物零食照护');
      next.pet = {
        ...next.pet,
        hunger: Math.min(100, next.pet.hunger + 35),
        hygiene: Math.min(100, next.pet.hygiene + 30),
        mood: Math.min(100, next.pet.mood + 28),
        intimacy: Math.min(100, next.pet.intimacy + 8),
      };
      next.stats = applyStatsDelta(next.stats, { energy: -8, mood: +14, stress: -12 });
      summary = `陪「${next.pet.name}」玩逗猫棒并清理了小窝（¥${cost}），亲密度提升至 ${next.pet.intimacy}！`;
      break;
    }
    case 'clean_room': {
      next.stats = applyStatsDelta(next.stats, {
        energy: -12,
        hygiene: +28,
        mood: +8,
        sleepQuality: +6,
      });
      summary = '把桌面物品归位并拖了地板，房间香香整整，卫生 +28！';
      break;
    }
    case 'sleep_early': {
      next.stats = applyStatsDelta(next.stats, {
        energy: +18,
        health: +4,
        stress: -10,
        sleepQuality: +18,
      });
      summary = '洗完热水澡泡脚早睡，今晚睡眠质量大幅提升！';
      break;
    }
  }

  const log: ActionExecutionLog = {
    slot,
    actionId,
    title: def.title,
    summary,
    cashDelta: roundMoney(cashDelta),
  };

  return {
    state: {
      ...next,
      completedSlots: next.completedSlots.includes(slot)
        ? next.completedSlots
        : [...next.completedSlots, slot],
      dailyLogs: [...next.dailyLogs, log],
    },
    log,
  };
}

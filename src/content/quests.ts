import { computePortfolioValue } from '../engine/economy';
import { GameState } from '../engine/types';

export interface LifeQuestDef {
  id: string;
  title: string;
  description: string;
  rewardCash: number;
  rewardMood: number;
  rewardText: string;
  isCompleted: (s: GameState) => boolean;
}

export const LIFE_QUESTS: LifeQuestDef[] = [
  {
    id: 'q_first_lease',
    title: '安顿第一个小窝',
    description: '签约租下第一间房或购置房产，结束住青旅漂泊',
    rewardCash: 300,
    rewardMood: 8,
    rewardText: '+¥300 安家补贴 · 心情+8',
    isCompleted: (s) => s.lease !== null || s.ownedProperty !== null,
  },
  {
    id: 'q_first_job',
    title: '拿下毕业第一份 Offer',
    description: '在「招聘通」投递并完成面试正式入职',
    rewardCash: 260,
    rewardMood: 8,
    rewardText: '+¥260 入职庆贺金 · 心情+8',
    isCompleted: (s) => s.job !== null,
  },
  {
    id: 'q_cozy_room',
    title: '打造 8+ 舒适度暖居',
    description: '通过看房挑好房、DIY改造隐患或添置家具提升小窝舒适度至 8',
    rewardCash: 320,
    rewardMood: 12,
    rewardText: '+¥320 软装鼓励金 · 心情+12',
    isCompleted: (s) => (s.ownedProperty?.comfortBonus ?? s.lease?.comfortBonus ?? 0) >= 8,
  },
  {
    id: 'q_first_invest',
    title: '解锁睡后理财收益',
    description: '前往「置业·理财」申购任意一款货币基金或指数产品',
    rewardCash: 220,
    rewardMood: 6,
    rewardText: '+¥220 理财启动金 · 心情+6',
    isCompleted: (s) =>
      Object.keys(s.investments).length > 0 || s.achievements.includes('理财起步'),
  },
  {
    id: 'q_career_step',
    title: '升职加薪或副业破千',
    description: '在职成功申请一次加薪晋升、副业累计创收 ¥800 或成立一人工作室',
    rewardCash: 520,
    rewardMood: 12,
    rewardText: '+¥520 实力认证奖 · 心情+12',
    isCompleted: (s) =>
      (s.job?.promotionLevel ?? 0) >= 1 ||
      s.sideHustle.totalIncome >= 800 ||
      s.soloStudioActive,
  },
  {
    id: 'q_warm_bond',
    title: '城市里有人与毛孩相伴',
    description: '与任一角色关系达到挚友（好感≥60）、同居或领养一只宠物',
    rewardCash: 360,
    rewardMood: 15,
    rewardText: '+¥360 暖心津贴 · 心情+15',
    isCompleted: (s) =>
      s.pet.adopted ||
      s.partnerNpcId !== null ||
      Object.values(s.npcs).some((r) => r.affinity >= 60),
  },
  {
    id: 'q_wealth_tier',
    title: '提车或开启治愈远行',
    description: '购入第一台代步车/电摩、完成 1 次旅游打卡或投资市值达 ¥20,000',
    rewardCash: 600,
    rewardMood: 16,
    rewardText: '+¥600 享乐返现 · 心情+16',
    isCompleted: (s) =>
      s.ownedVehicle !== null ||
      s.travelCount >= 1 ||
      computePortfolioValue(s) >= 20000,
  },
  {
    id: 'q_home_owner',
    title: '拥有城市里的自己一套房',
    description: '用积蓄与公积金购置人生第一套自有产权房产',
    rewardCash: 2000,
    rewardMood: 25,
    rewardText: '+¥2,000 乔迁大吉贺礼 · 心情+25',
    isCompleted: (s) => s.ownedProperty !== null,
  },
];

export interface CapsulePrizeDef {
  id: string;
  name: string;
  emoji: string;
  rarity: '日常' | '惊喜' | '隐藏款';
  cashReward: number;
  assetsDelta: number;
  moodDelta: number;
  stressDelta: number;
  hungerDelta: number;
  energyDelta: number;
  description: string;
}

export const CAPSULE_PRIZES: CapsulePrizeDef[] = [
  {
    id: 'cap_lucky_cat',
    name: '限定招财橘猫手办',
    emoji: '🐱',
    rarity: '惊喜',
    cashReward: 0,
    assetsDelta: 120,
    moodDelta: 12,
    stressDelta: -8,
    hungerDelta: 0,
    energyDelta: 0,
    description: '摆在电脑旁边，感觉投简历和买基金都更顺了（净资产 +¥120）！',
  },
  {
    id: 'cap_meal_voucher',
    name: '早餐铺霸王餐金券',
    emoji: '🥟',
    rarity: '惊喜',
    cashReward: 88,
    assetsDelta: 0,
    moodDelta: 10,
    stressDelta: -4,
    hungerDelta: 18,
    energyDelta: 0,
    description: '当场兑现霸王餐福利，返现 ¥88 现金还塞了一口热包子！',
  },
  {
    id: 'cap_osmanthus_cake',
    name: '周叔私房桂花米糕',
    emoji: '🧁',
    rarity: '日常',
    cashReward: 0,
    assetsDelta: 0,
    moodDelta: 14,
    stressDelta: -10,
    hungerDelta: 30,
    energyDelta: 8,
    description: '甜而不腻的热乎手作点心，打工疲惫瞬间被治愈。',
  },
  {
    id: 'cap_city_badge',
    name: '城市霓虹手绘金属徽章',
    emoji: '🏙️',
    rarity: '日常',
    cashReward: 18,
    assetsDelta: 48,
    moodDelta: 10,
    stressDelta: -6,
    hungerDelta: 0,
    energyDelta: 0,
    description: '工位工牌挂上立刻变成最靓的仔（资产 +¥48、返现 ¥18）。',
  },
  {
    id: 'cap_coffee_card',
    name: '冰美式续命月卡体验券',
    emoji: '☕',
    rarity: '日常',
    cashReward: 25,
    assetsDelta: 0,
    moodDelta: 8,
    stressDelta: -5,
    hungerDelta: 0,
    energyDelta: 24,
    description: '喝完立刻回满精力 +24！还能直接抵扣 ¥25 餐费。',
  },
  {
    id: 'cap_alpaca',
    name: '软乎乎羊驼治愈抱枕',
    emoji: '🦙',
    rarity: '日常',
    cashReward: 0,
    assetsDelta: 75,
    moodDelta: 14,
    stressDelta: -12,
    hungerDelta: 0,
    energyDelta: 6,
    description: '抱着追剧压力减半（净资产 +¥75）。',
  },
  {
    id: 'cap_koi_jackpot',
    name: '超级锦鲤隐藏金福袋',
    emoji: '🎏',
    rarity: '隐藏款',
    cashReward: 388,
    assetsDelta: 188,
    moodDelta: 26,
    stressDelta: -20,
    hungerDelta: 0,
    energyDelta: 10,
    description: '街头围观群众都惊呆了！居然抽中 3% 概率超级隐藏锦鲤福袋，直得 ¥388！',
  },
  {
    id: 'cap_candy',
    name: '周叔的手写鼓励糖罐',
    emoji: '🍬',
    rarity: '日常',
    cashReward: 12,
    assetsDelta: 0,
    moodDelta: 8,
    stressDelta: -8,
    hungerDelta: 8,
    energyDelta: 0,
    description: '纸条写着「慢慢来也来得及」，返现零花 ¥12。',
  },
];

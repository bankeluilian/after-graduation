import { CityId } from '../engine/types';

export interface PropertyDef {
  id: string;
  title: string;
  tierName: string;
  area: number;
  basePrice: number;
  comfortBonus: number;
  monthlyPropertyFee: number;
  sceneImage: string;
  tags: string[];
  description: string;
}

export const CITY_PROPERTY_MULTIPLIERS: Record<CityId, number> = {
  chengdu: 0.85,
  hangzhou: 1.0,
  shenzhen: 1.28,
  shanghai: 1.35,
  beijing: 1.4,
};

export const PROPERTY_CATALOG: PropertyDef[] = [
  {
    id: 'prop_loft_apt',
    title: '晨光精装小户型 LOFT',
    tierName: '人生第一套房',
    area: 42,
    basePrice: 168000,
    comfortBonus: 11,
    monthlyPropertyFee: 120,
    sceneImage: './assets/scenes/house_youth_apt.png',
    tags: ['42㎡', '通透落地窗', '民水民电', '拎包安家'],
    description: '不用再看房东脸色、不怕随时涨租或搬家的第一套真正属于自己的城市落脚地。',
  },
  {
    id: 'prop_two_bed',
    title: '梧桐花园暖阳两居室',
    tierName: '品质改善住宅',
    area: 78,
    basePrice: 420000,
    comfortBonus: 15,
    monthlyPropertyFee: 220,
    sceneImage: './assets/scenes/house_river_loft.png',
    tags: ['78㎡', '南北通透', '独立书房', '大阳台'],
    description: '宽敞双卧加阳光阳台，既能招待来探望的父母，也能给毛孩子留出奔跑空间。',
  },
  {
    id: 'prop_river_manor',
    title: '江畔云境全景大宅',
    tierName: '梦想安居终极版',
    area: 118,
    basePrice: 780000,
    comfortBonus: 22,
    monthlyPropertyFee: 380,
    sceneImage: './assets/scenes/scene_house_luxury.png',
    tags: ['118㎡', '270°江景落地窗', '私密梯控', '梦中情房'],
    description: '挑高奶油系大客厅直面城市落日江景，回到家这一刻，曾经所有辛苦打拼都值得。',
  },
];

export interface VehicleDef {
  id: string;
  name: string;
  tierName: string;
  price: number;
  monthlyUpkeep: number;
  commuteDiscount: number;
  moodBonus: number;
  sceneImage: string;
  description: string;
  perkSummary: string;
}

export const VEHICLE_CATALOG: VehicleDef[] = [
  {
    id: 'veh_ebike',
    name: '奶油复古智能电动轻摩',
    tierName: '灵活代步',
    price: 4800,
    monthlyUpkeep: 25,
    commuteDiscount: 0.7,
    moodBonus: 2,
    sceneImage: './assets/scenes/street_thumb.png',
    description: '续航90km、小巧穿行不堵车，下班顺路去夜市或早点铺超级方便。',
    perkSummary: '工作日通勤费立减 70%，每日心情 +2',
  },
  {
    id: 'veh_mini_ev',
    name: '薄荷海盐纯电代步小车',
    tierName: '新手首台车',
    price: 56000,
    monthlyUpkeep: 180,
    commuteDiscount: 1,
    moodBonus: 4,
    sceneImage: './assets/scenes/scene_car_garage.png',
    description: '萌系双门纯电城市精灵，好停好开，刮风下雨再也不用挤早高峰地铁。',
    perkSummary: '日常通勤费全免，每日心情 +4、夜间更安稳',
  },
  {
    id: 'veh_suv',
    name: '城市远行纯电家用 SUV',
    tierName: '品质出行',
    price: 148000,
    monthlyUpkeep: 360,
    commuteDiscount: 1,
    moodBonus: 6,
    sceneImage: './assets/scenes/scene_car_garage.png',
    description: '超长续航与大后备箱空间，带上帐篷和毛孩子就能随时开启周末跨省自驾游。',
    perkSummary: '通勤全免 + 国内自驾旅行享 85 折 + 每日心情 +6',
  },
  {
    id: 'veh_coupe',
    name: '星耀全景豪华轿跑',
    tierName: '圆梦座驾',
    price: 288000,
    monthlyUpkeep: 650,
    commuteDiscount: 1,
    moodBonus: 9,
    sceneImage: './assets/scenes/scene_car_garage.png',
    description: '无框车门与静谧座舱质感拉满，夜幕降临驶过滨江大道是最亮眼的风景。',
    perkSummary: '通勤全免 + 自驾 85 折 + 社交约会更有格调 + 心情 +9',
  },
];

export interface InvestmentProductDef {
  id: string;
  name: string;
  categoryLabel: string;
  risk: 'low' | 'medium' | 'high';
  expectedAnnualPct: string;
  minAmount: number;
  dailyBaseRate: number;
  dailyVolatility: number;
  description: string;
}

export const INVESTMENT_PRODUCTS: InvestmentProductDef[] = [
  {
    id: 'fin_money_fund',
    name: '奶油零钱宝（货币基金）',
    categoryLabel: '极低风险 · 随用随取',
    risk: 'low',
    expectedAnnualPct: '年化约 2.9%',
    minAmount: 100,
    dailyBaseRate: 0.00008,
    dailyVolatility: 0.00003,
    description: '比普通活期高不少，几乎不会回撤，适合存放应急安全垫与短期房租预备金。',
  },
  {
    id: 'fin_bond_fund',
    name: '安心稳健纯债优选',
    categoryLabel: '低波动 · 跑赢通胀',
    risk: 'low',
    expectedAnnualPct: '年化约 4.8%',
    minAmount: 500,
    dailyBaseRate: 0.00014,
    dailyVolatility: 0.00028,
    description: '重点配置国债与高等级利率债，整体平稳爬坡，适合拿半年以上闲钱。',
  },
  {
    id: 'fin_index_etf',
    name: '沪深核心宽基指数 ETF',
    categoryLabel: '中风险 · 跟随大盘',
    risk: 'medium',
    expectedAnnualPct: '年化约 9%–12%',
    minAmount: 1000,
    dailyBaseRate: 0.0003,
    dailyVolatility: 0.0095,
    description: '紧跟市场大盘指数波动，短期受宏观情绪起落，长期分享城市与产业增长红利。',
  },
  {
    id: 'fin_tech_stock',
    name: 'AI 与数字科创先锋基金',
    categoryLabel: '高弹性 · 高收益高波动',
    risk: 'high',
    expectedAnnualPct: '弹性 ±25% 轮动',
    minAmount: 2000,
    dailyBaseRate: 0.00045,
    dailyVolatility: 0.022,
    description: '重仓前沿科技与硬核制造龙头，大涨时日进斗金，回调时也极其考验心态韧性。',
  },
];

export interface TravelPackageDef {
  id: string;
  title: string;
  destination: string;
  daysLabel: string;
  price: number;
  selfDriveDiscountable?: boolean;
  sceneImage: string;
  description: string;
  statsBoost: {
    mood: number;
    stress: number;
    energy: number;
    health: number;
    hygiene?: number;
    sleepQuality?: number;
  };
  resilienceXp: number;
  unlocksWorldAchievement?: boolean;
}

export const TRAVEL_PACKAGES: TravelPackageDef[] = [
  {
    id: 'trip_hotspring',
    title: '山谷竹林私汤温泉 2日微度假',
    destination: '近郊莫干山/从化',
    daysLabel: '周末说走就走',
    price: 1280,
    selfDriveDiscountable: true,
    sceneImage: './assets/scenes/scene_travel_trip.png',
    description: '远离工位消息红点，泡着热腾腾的私汤看竹海晨雾，睡到自然醒。',
    statsBoost: { mood: 26, stress: -28, energy: 24, health: 10, sleepQuality: 12 },
    resilienceXp: 18,
  },
  {
    id: 'trip_yunnan',
    title: '苍山洱海风花雪月慢生活之旅',
    destination: '云南大理 · 丽江',
    daysLabel: '5天深度放松',
    price: 4600,
    selfDriveDiscountable: true,
    sceneImage: './assets/scenes/scene_travel_trip.png',
    description: '环洱海骑行吹风、古城小馆喝手冲咖啡，把所有加班疲惫都融进云彩里。',
    statsBoost: { mood: 42, stress: -45, energy: 35, health: 16, sleepQuality: 16 },
    resilienceXp: 36,
  },
  {
    id: 'trip_island',
    title: '热带珊瑚海湾帆船潜水度假',
    destination: '南海阳光岛屿',
    daysLabel: '7天奢享假期',
    price: 9800,
    sceneImage: './assets/scenes/scene_travel_trip.png',
    description: '私人露台早餐搭配透明果冻海与日落帆船，重塑对理想生活的想象。',
    statsBoost: { mood: 58, stress: -60, energy: 50, health: 22, hygiene: 18, sleepQuality: 20 },
    resilienceXp: 55,
  },
  {
    id: 'trip_world',
    title: '梦幻欧亚海岸线环球环游',
    destination: '跨洲浪漫航线',
    daysLabel: '终极环球旅拍',
    price: 26800,
    sceneImage: './assets/scenes/scene_travel_trip.png',
    description: '打卡雪山列车、圣托里尼落日与巴黎咖啡馆，世界真的就在自己脚下展开。',
    statsBoost: { mood: 80, stress: -90, energy: 75, health: 35, hygiene: 30, sleepQuality: 30 },
    resilienceXp: 90,
    unlocksWorldAchievement: true,
  },
];

export interface LifestyleUpgradeDef {
  id: string;
  title: string;
  price: number;
  icon: string;
  badge: string;
  description: string;
  perkSummary: string;
}

export const LIFESTYLE_UPGRADES: LifestyleUpgradeDef[] = [
  {
    id: 'life_spa_card',
    title: '黑金恒温泳池与 SPA 年度会籍',
    price: 2980,
    icon: './assets/icons/life.png',
    badge: '养生会籍',
    description: '随时去高端SPA馆肩颈理疗、游泳桑拿，把打工磨损的健康一点点养回来。',
    perkSummary: '立刻健康 +20 / 压力 -25；日常运动与休息恢复明显加强',
  },
  {
    id: 'life_filial_gift',
    title: '给父母的全面体检套餐 + 孝心大红包',
    price: 5000,
    icon: './assets/icons/album.png',
    badge: '温暖家庭',
    description: '不用再只靠电话报喜不报忧了，用自己挣来的底气让家里人也能享享福。',
    perkSummary: '解锁成就「反哺之家」+ 相册珍藏 · 心情 +32 · 韧性经验 +45',
  },
  {
    id: 'life_smart_home',
    title: '全屋旗舰智能洗烘与空气净化套装',
    price: 6800,
    icon: './assets/icons/rent.png',
    badge: '居家黑科技',
    description: '洗烘一体、恒湿香氛与语音灯光，一进门就是理想生活的松弛质感。',
    perkSummary: '当前居所（买房或租房）舒适度永久 +6，净资产 +¥4,500',
  },
  {
    id: 'life_creator_rig',
    title: '旗舰 4K 双屏剪辑与数字工作站',
    price: 12800,
    icon: './assets/items/laptop.png',
    badge: '生产力飞跃',
    description: '顶配工作站直接拉满接单和视频剪辑生产力，花钱就是为了赚回更多钱！',
    perkSummary: '自媒体/自由职业外包收益永久 +30%，净资产 +¥8,500',
  },
];

import { PackingItemDef, SkillKey } from '../engine/types';

export const PACKING_ITEMS: PackingItemDef[] = [
  {
    id: 'laptop',
    name: '笔记本电脑',
    icon: './assets/items/laptop.png',
    width: 3,
    height: 2,
    weight: 1.8,
    utilityValue: 98,
    sentimentalValue: 40,
    resaleValue: 1800,
    shippingCost: 35,
    description: '陪你写完毕业论文的老伙计，投简历、接外包、剪视频全靠它。',
    perkSummary: '解锁线上外包接单，自媒体与求职效率大幅提升',
  },
  {
    id: 'thick_quilt',
    name: '妈妈缝的厚被子',
    icon: './assets/items/clothes.png',
    width: 4,
    height: 3,
    weight: 3.5,
    utilityValue: 75,
    sentimentalValue: 85,
    resaleValue: 40,
    shippingCost: 48,
    description: '晒过太阳蓬松软和的大棉被，占地方但冬天超级保暖。',
    perkSummary: '寒潮天气保护夜间睡眠质量，防止着凉',
  },
  {
    id: 'books',
    name: '专业核心书籍',
    icon: './assets/items/books.png',
    width: 2,
    height: 2,
    weight: 2.8,
    utilityValue: 72,
    sentimentalValue: 45,
    resaleValue: 90,
    shippingCost: 28,
    description: '划满荧光笔笔记的专业书，面试前翻一翻底气更足。',
    perkSummary: '学习与备考类行动经验值 +25%',
  },
  {
    id: 'preserved_meat',
    name: '家乡腊肉酱菜罐',
    icon: './assets/items/preserved_meat.png',
    width: 2,
    height: 1,
    weight: 1.2,
    utilityValue: 68,
    sentimentalValue: 90,
    resaleValue: 50,
    shippingCost: 18,
    description: '临走前家里硬塞进来的腊味罐头，下饭一绝。',
    perkSummary: '前 6 次自己做饭每次节省 ¥10 买菜钱',
  },
  {
    id: 'rice_cooker',
    name: '迷你电饭煲',
    icon: './assets/items/rice_cooker.png',
    width: 2,
    height: 2,
    weight: 2.1,
    utilityValue: 84,
    sentimentalValue: 35,
    resaleValue: 110,
    shippingCost: 25,
    description: '宿舍偷偷煮过泡面和焖饭的万能小锅，带走就能自己开火！',
    perkSummary: '哪怕租住无厨房单间也能煮饭，厨艺练习经验加速',
  },
  {
    id: 'fan',
    name: 'USB桌面小风扇',
    icon: './assets/items/fan.png',
    width: 2,
    height: 1,
    weight: 0.5,
    utilityValue: 55,
    sentimentalValue: 20,
    resaleValue: 30,
    shippingCost: 12,
    description: '七八月盛夏找房奔波回来，全靠它吹走燥热。',
    perkSummary: '炎热天气休息精力恢复更稳',
  },
  {
    id: 'toolbox',
    name: '家用小工具箱',
    icon: './assets/items/toolbox.png',
    width: 2,
    height: 2,
    weight: 2.4,
    utilityValue: 64,
    sentimentalValue: 25,
    resaleValue: 75,
    shippingCost: 26,
    description: '螺丝刀、卷尺、电笔一应俱全，看房排雷和组装家具好帮手。',
    perkSummary: '初始维修经验 +30，日常维修花销更省',
  },
  {
    id: 'album',
    name: '家庭成长相册',
    icon: './assets/items/books.png',
    width: 1,
    height: 1,
    weight: 0.4,
    utilityValue: 45,
    sentimentalValue: 100,
    resaleValue: 0,
    shippingCost: 10,
    description: '小小一本，装着从小到大的合影与车票。',
    perkSummary: '心情低落时触发温馨治愈事件，大幅缓解压力',
  },
  {
    id: 'clothes_daily',
    name: '面试与换季衣物',
    icon: './assets/items/backpack.png',
    width: 3,
    height: 2,
    weight: 2.2,
    utilityValue: 90,
    sentimentalValue: 30,
    resaleValue: 120,
    shippingCost: 24,
    description: '一套体面衬衫西裤和日常舒服的卫衣，刚入职不愁穿搭。',
    perkSummary: '省下初期置装费，保持良好仪容印象',
  },
  {
    id: 'toiletries',
    name: '洗漱与常备药包',
    icon: './assets/items/firstaid.png',
    width: 1,
    height: 2,
    weight: 0.8,
    utilityValue: 80,
    sentimentalValue: 20,
    resaleValue: 25,
    shippingCost: 12,
    description: '吹风机、毛巾与常备创可贴退烧药，落地第一晚就能安心睡。',
    perkSummary: '初始卫生 +10，减少落地急买日用品的开支',
  },
];

export const PACKING_CATALOG: Record<string, PackingItemDef> = Object.fromEntries(
  PACKING_ITEMS.map((item) => [item.id, item])
);

export interface FurnitureDef {
  id: string;
  name: string;
  price: number;
  comfortBonus: number;
  icon: string;
  description: string;
}

export const FURNITURE_CATALOG: FurnitureDef[] = [
  {
    id: 'lamp',
    name: '奶油蘑菇护眼台灯',
    price: 89,
    comfortBonus: 2,
    icon: './assets/items/kettle.png',
    description: '暖黄光晕洒满书桌，深夜学习/写简历也不刺眼。',
  },
  {
    id: 'desk_chair',
    name: '人体工学电脑椅',
    price: 360,
    comfortBonus: 4,
    icon: './assets/items/box.png',
    description: '久坐剪视频、加班再也不用靠硬板凳硬扛腰疼啦。',
  },
  {
    id: 'plant',
    name: '龟背竹绿植盆栽',
    price: 68,
    comfortBonus: 2,
    icon: './assets/items/plant.png',
    description: '给单调出租屋添一抹生气，每天看一眼心情变好。',
  },
  {
    id: 'rug',
    name: '软乎乎羔羊绒地毯',
    price: 145,
    comfortBonus: 3,
    icon: './assets/items/clothes.png',
    description: '下班赤脚踩上去瞬间治愈！瞬间有「家」的松弛感。',
  },
  {
    id: 'fridge',
    name: '迷你复古小冰箱',
    price: 580,
    comfortBonus: 4,
    icon: './assets/items/rice_cooker.png',
    description: '囤晚市打折鲜蔬、备菜带饭、夏天冰饮料的快乐源泉。',
  },
  {
    id: 'ac',
    name: '变频冷暖空调伴侣',
    price: 780,
    comfortBonus: 6,
    icon: './assets/items/fan.png',
    description: '冬暖夏凉不再硬抗高温和寒潮，睡眠质量拉满！',
  },
  {
    id: 'cat_tree',
    name: '剑麻双层猫爬架',
    price: 210,
    comfortBonus: 3,
    icon: './assets/items/catfood.png',
    description: '养猫家庭必备！猫主子有专属领地，再也不挠沙发啦。',
  },
];

export interface MallItemDef {
  id: string;
  name: string;
  price: number;
  eveningDiscount?: boolean;
  icon: string;
  effectText: string;
  applyEffect: {
    hunger?: number;
    mood?: number;
    health?: number;
    energy?: number;
    hygiene?: number;
    stress?: number;
    petFood?: boolean;
  };
}

export const MALL_ITEMS: MallItemDef[] = [
  {
    id: 'fresh_veggies',
    name: '生鲜时蔬鸡蛋组合',
    price: 28,
    eveningDiscount: true,
    icon: './assets/items/pot.png',
    effectText: '饱腹 +35 · 健康 +3（晚间7折特惠）',
    applyEffect: { hunger: 35, health: 3, mood: 4 },
  },
  {
    id: 'bakery_milk',
    name: '鲜牛奶全麦吐司',
    price: 19,
    eveningDiscount: true,
    icon: './assets/items/preserved_meat.png',
    effectText: '饱腹 +24 · 精力 +6（晚间7折特惠）',
    applyEffect: { hunger: 24, energy: 6 },
  },
  {
    id: 'med_pack',
    name: '居家急救感冒药箱',
    price: 52,
    icon: './assets/items/firstaid.png',
    effectText: '健康 +18 · 压力 -5',
    applyEffect: { health: 18, stress: -5 },
  },
  {
    id: 'hair_dryer_care',
    name: '香氛洗护与柔顺护理',
    price: 66,
    icon: './assets/items/hairdryer.png',
    effectText: '卫生 +26 · 心情 +10',
    applyEffect: { hygiene: 26, mood: 10 },
  },
  {
    id: 'kettle_tea',
    name: '花果热茶养生壶套装',
    price: 88,
    icon: './assets/items/kettle.png',
    effectText: '精力 +15 · 压力 -14 · 心情 +8',
    applyEffect: { energy: 15, stress: -14, mood: 8 },
  },
  {
    id: 'pet_snack_pack',
    name: '进口冻干猫粮罐头',
    price: 45,
    icon: './assets/items/catfood.png',
    effectText: '给宠物加餐饱腹与亲密度 +15',
    applyEffect: { mood: 8, petFood: true },
  },
];

export interface SkillTreeMeta {
  key: SkillKey;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  nodes: { level: number; name: string; effect: string }[];
}

export const SKILL_TREES: SkillTreeMeta[] = [
  {
    key: 'cooking',
    title: '中华小当家（厨艺）',
    subtitle: '从泡面到家乡菜，掌控自己的胃！',
    icon: './assets/icons/life.png',
    color: '#FF9494',
    nodes: [
      { level: 1, name: '泡面加蛋', effect: '基础热食自给，省去跑腿运费' },
      { level: 2, name: '电饭煲快手菜', effect: '做饭节省 25% 餐饮支出，做饭心情 +8' },
      { level: 3, name: '家常小炒达人', effect: '每餐恢复更多健康与饱腹感' },
      { level: 4, name: '备菜带饭大师', effect: '工作日自备便当大幅降低午饭开销' },
      { level: 5, name: '私房家宴主厨', effect: '朋友聚会可在家招待，心情与好感双丰收' },
    ],
  },
  {
    key: 'career',
    title: '职场进阶力',
    subtitle: '从应届新人到游刃有余的职场骨干',
    icon: './assets/icons/job.png',
    color: '#FFE184',
    nodes: [
      { level: 1, name: '简历初探', effect: '熟悉基本求职投递流程' },
      { level: 2, name: '面试破冰', effect: '面试评分 +5，谈薪空间扩大' },
      { level: 3, name: '高效协同', effect: '看房砍价力增强，外包收入 +12%' },
      { level: 4, name: '谈判与权益', effect: '涨薪几率更高，擅长识别合同陷阱' },
      { level: 5, name: '独当一面', effect: '解锁高阶高薪岗位及顶级外包报酬' },
    ],
  },
  {
    key: 'finance',
    title: '精明理财规划',
    subtitle: '搞懂每一分钱流向，守住安全垫',
    icon: './assets/icons/finance.png',
    color: '#94D3A2',
    nodes: [
      { level: 1, name: '账本入门', effect: '准确记录每笔收入与支出' },
      { level: 2, name: '晚市淘货', effect: '识别消费陷阱，副业净利 +10%' },
      { level: 3, name: '预算管家', effect: '减少不必要损耗，统筹五险一金收益' },
      { level: 4, name: '财税明白人', effect: '副业与摆摊收益 +25%' },
      { level: 5, name: '自由配置大师', effect: '财务抗风险能力极强，稳步积攒资产' },
    ],
  },
  {
    key: 'repair',
    title: '生活动手与维修',
    subtitle: '小修小补自己搞定，绝不当冤大头',
    icon: './assets/icons/skill.png',
    color: '#C8E7FF',
    nodes: [
      { level: 1, name: '说明书拆装', effect: '能组装基础快递家具' },
      { level: 2, name: '换灯换阀', effect: '维修类突发支出减少 15%' },
      { level: 3, name: '排雷高手', effect: '看房快速辨识墙面渗水与电路隐患' },
      { level: 4, name: '翻新巧匠', effect: '可低成本自行修缮出租屋小毛病' },
      { level: 5, name: '旧房爆改家', effect: '维修账单省近半，居住舒适度额外加成' },
    ],
  },
  {
    key: 'resilience',
    title: '情绪与心理韧性',
    subtitle: '把日子过稳，照顾好自己的情绪能量',
    icon: './assets/icons/growth.png',
    color: '#D5C7FF',
    nodes: [
      { level: 1, name: '情绪觉察', effect: '学会在忙碌中留出个人独处时段' },
      { level: 2, name: '压力缓冲', effect: '工作与通勤压力增长降低 10%' },
      { level: 3, name: '松弛有度', effect: '休息与运动恢复效率明显提高' },
      { level: 4, name: '内核稳定', effect: '遭遇职场摩擦或意外事件不易崩溃' },
      { level: 5, name: '自洽生活家', effect: '压力抗性高达 40%，真正掌握生活节奏' },
    ],
  },
];

import { ChatMessage, NpcProfile, NpcRelation } from '../engine/types';

export const NPC_PROFILES: Record<string, NpcProfile> = {
  landlady: {
    id: 'landlady',
    name: '陈阿姨（房东 & 邻里）',
    role: '热心房东 / 早餐情报站',
    avatar: './assets/npcs/landlady.png',
    personality: '嘴硬心软、精明但不黑心、喜欢爱干净有礼貌的年轻人',
    bio: '在老城区管着几套出租屋，同时熟悉街坊邻里和菜市场行市。',
    greetings: [
      '小同学，刚毕业一个人住要注意水电安全呀！',
      '楼下王阿姨的包子摊早上六点半就开张了，别老饿着肚子上班。',
      '屋里有灯泡坏了或者门锁涩了跟我说，别自己硬撬。',
    ],
  },
  hr: {
    id: 'hr',
    name: '林夏（HR小姐姐）',
    role: '企业招聘负责人',
    avatar: './assets/npcs/hr.png',
    personality: '专业温和、逻辑清晰、看重真诚度与履历潜力',
    bio: '经手上千份应届生简历，愿意帮踏实的应届生争取合规薪资。',
    canDate: true,
    greetings: [
      '简历里把具体做过的小项目量化出来，通过率会高很多哦。',
      '签劳动合同前记得核对社保基数、试用期比例和发薪日！',
      '最近有空吗？公司楼下新开了家手冲咖啡，聊两句职场规划？',
    ],
  },
  colleague: {
    id: 'colleague',
    name: '陈宇（资深同事前辈）',
    role: '项目组骨干前辈',
    avatar: './assets/npcs/colleague.png',
    personality: '靠谱低调、护短、周末喜欢去公园拍照',
    bio: '比你早毕业三年，经历过租房踩坑和加班焦虑，非常愿意提点新人。',
    canDate: true,
    greetings: [
      '刚入职别慌，遇到看不懂的历史文档随时发我，我带你过一遍。',
      '记住啦，所有口头改需求都要在工作群里文字同步留痕，这叫保护自己！',
      '周末别老宅着刷手机，要不要一起去江边走走散散心？',
    ],
  },
  roommate_quiet: {
    id: 'roommate_quiet',
    name: '苏小言（宅系室友）',
    role: '设计师 / 大学邻铺老友',
    avatar: './assets/npcs/roommate_quiet.png',
    personality: '安静细腻、爱猫、厨艺不错但有点社恐',
    bio: '和你同一届毕业留在同一座城市，深夜总能互相分享一锅热汤。',
    canDate: true,
    greetings: [
      '今晚买菜打折我多炖了一锅番茄牛腩，你回来热一下就能吃～',
      '刚刚路过花坛看到一只小橘猫，一直蹭我裤脚，超治愈的。',
      '今天在公司累坏了吧？我留了一半西瓜在冰箱最上层。',
    ],
  },
  roommate_sunny: {
    id: 'roommate_sunny',
    name: '阿阳（阳光同窗）',
    role: '自媒体创作者 / 户外运动搭子',
    avatar: './assets/npcs/roommate_sunny.png',
    personality: '行动力超强、爱搞副业、乐观不怕试错',
    bio: '毕业后一边上班一边做自媒体接商单，永远有新鲜点子和正能量。',
    canDate: true,
    greetings: [
      '走走走！晚上七点去夜市摆摊或者公园跑五公里，别闷在屋里内耗！',
      '刚剪完一条《租房避坑实录》，流量居然爆了！你要不要也试试拍日常？',
      '记住咱们的信条：工资只是底薪，生活热情才是本金！',
    ],
  },
  uncle_store: {
    id: 'uncle_store',
    name: '周叔（便利店/夜市店主）',
    role: '24小时社区灯塔',
    avatar: './assets/npcs/uncle_store.png',
    personality: '慈祥健谈、深夜加班人的老朋友',
    bio: '守着街角的便利店，看过无数年轻人从青涩毕业生慢慢站稳脚跟。',
    greetings: [
      '这么晚才忙完啊？关东煮还热着，给你多盛两勺汤暖暖胃。',
      '鲜奶和面包晚上八点半以后贴七折标签，记得来挑，能省不少呢。',
      '看你这个月气色比刚来时精神多了，稳稳当当就好！',
    ],
  },
};

export function createInitialNpcRelations(): Record<string, NpcRelation> {
  return {
    landlady: {
      npcId: 'landlady',
      affinity: 20,
      met: true,
      stage: '初识',
      lastChatDay: 1,
      notes: ['初到城市遇到的热心房东阿姨'],
    },
    hr: {
      npcId: 'hr',
      affinity: 15,
      met: false,
      stage: '初识',
      lastChatDay: 0,
      notes: [],
    },
    colleague: {
      npcId: 'colleague',
      affinity: 15,
      met: false,
      stage: '初识',
      lastChatDay: 0,
      notes: [],
    },
    roommate_quiet: {
      npcId: 'roommate_quiet',
      affinity: 38,
      met: true,
      stage: '熟络',
      lastChatDay: 1,
      notes: ['同城打拼的老朋友'],
    },
    roommate_sunny: {
      npcId: 'roommate_sunny',
      affinity: 35,
      met: true,
      stage: '熟络',
      lastChatDay: 1,
      notes: ['元气满满的同窗伙伴'],
    },
    uncle_store: {
      npcId: 'uncle_store',
      affinity: 22,
      met: true,
      stage: '初识',
      lastChatDay: 1,
      notes: ['巷口便利店的周叔'],
    },
  };
}

export function createInitialChatMessages(cityName: string): ChatMessage[] {
  return [
    {
      id: 'chat_init_sunny',
      npcId: 'roommate_sunny',
      sender: 'npc',
      day: 1,
      text: `哈喽！听说你拖着行李箱到${cityName}啦？这几天最先搞定两件事：落脚租房和投简历！晚上超市生鲜打七折，别点太贵的外卖哦～`,
      choices: [
        {
          id: 'c1',
          label: '收到！正准备去「招聘通」和「安居家」逛逛',
          affinityDelta: 6,
          moodDelta: 5,
          replyText: '冲冲冲！有看房踩雷的地方随时群里问我，咱一起避坑！',
        },
        {
          id: 'c2',
          label: '有点紧张，不知道第一份工作能不能顺利拿到',
          affinityDelta: 5,
          stressDelta: -6,
          replyText: '刚毕业大家都一样慌～先投十份保底再挑心仪的，我请客喝奶茶给你打气！',
        },
      ],
    },
    {
      id: 'chat_init_quiet',
      npcId: 'roommate_quiet',
      sender: 'npc',
      day: 1,
      text: `行李安顿好了吗？初到一个城市别太赶，记得按时吃饭，看房注意看电表是不是商用电价哦。`,
      choices: [
        {
          id: 'c1',
          label: '谢谢提醒！我会仔细查水电表的',
          affinityDelta: 6,
          moodDelta: 4,
          replyText: '嗯嗯，有空周末一起逛菜市场做饭呀～',
        },
      ],
    },
  ];
}

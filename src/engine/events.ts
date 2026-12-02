import { ActiveEventModal, GameEventChoice, GameState } from './types';
import { applyTransaction, roundMoney } from './economy';
import { addSkillXp, applyStatsDelta } from './actions';
import { nextRandom } from './rng';
import { formatDateLabel } from './clock';

export function rollDailyEvent(state: GameState): {
  event: ActiveEventModal | null;
  nextRngState: number;
} {
  // Don't trigger an overlapping event if one is active
  if (state.pendingEvent) {
    return { event: state.pendingEvent, nextRngState: state.rngState };
  }

  let rng = state.rngState;
  const recent = (id: string, cooldownDays: number) =>
    state.lastEventDay[id] !== undefined && state.day - state.lastEventDay[id] < cooldownDays;

  // 1. Seasonal festival triggers (priority)
  if (state.month === 11 && state.dayOfMonth === 11 && !recent('double11', 300)) {
    return {
      nextRngState: rng,
      event: {
        id: 'double11',
        title: '双十一购物狂欢夜',
        category: '季节',
        icon: './assets/icons/shop.png',
        description:
          '手机弹窗和购物车都在提醒你「满300减50」倒计时！房间里好像确实缺几件东西，但也得盯紧本月结余。',
        choices: [
          {
            id: 'rational',
            label: '只买刚需日用品（理性凑单）',
            costHint: '-¥168 · 理财+20',
            cashDelta: -168,
            statsDelta: { mood: +6, hygiene: +8 },
            skillXp: { finance: 20 },
            outcomeText: '按清单克制下单了洗衣液和换季毛巾，省下大笔冤枉钱，理财认知提升！',
          },
          {
            id: 'binge',
            label: '趁打折犒劳自己清空购物车',
            costHint: '-¥680 · 心情+20',
            cashDelta: -680,
            statsDelta: { mood: +20, stress: -12 },
            outcomeText: '拆快递的快乐谁懂啊！虽然钱包瘪了一块，但快乐值拉满了。',
          },
          {
            id: 'skip',
            label: '卸载比价软件，一分不花',
            costHint: '¥0 · 韧性+15',
            statsDelta: { stress: -4 },
            skillXp: { resilience: 15, finance: 10 },
            outcomeText: '成功抵御消费主义诱惑，银行卡余额稳如泰山。',
          },
        ],
      },
    };
  }

  if (state.month === 2 && state.dayOfMonth === 1 && !recent('spring_festival', 300)) {
    return {
      nextRngState: rng,
      event: {
        id: 'spring_festival',
        title: '春节选择：抢票回家还是留城过年？',
        category: '季节',
        icon: './assets/icons/album.png',
        description: '除夕将至，街道挂起了红灯笼。抢票回老家团聚，还是留在城市感受安静的新年？',
        choices: [
          {
            id: 'go_home',
            label: '买高铁票回家过年，带点年货',
            costHint: '-¥520 · 心情+25 · 健康+8',
            cashDelta: -520,
            statsDelta: { mood: +25, stress: -22, health: +8 },
            outcomeText: '推开家门闻到熟悉的饭菜香，爸妈嘴上唠叨却把最好的菜夹进你碗里，长辈还塞了压岁红包！',
            albumTitle: '第一年春节回家团圆',
            albumCaption: '奔波千里回到熟悉的家，所有的疲惫都在热气腾腾的年夜饭里融化。',
          },
          {
            id: 'stay_city',
            label: '就地过年，和留守朋友拼一桌火锅',
            costHint: '-¥140 · 心情+15',
            cashDelta: -140,
            statsDelta: { mood: +15, stress: -10 },
            outcomeText: '空旷的街头有另一种温柔，和同城留下的伙伴热热闹闹跨了年，还和家人视频拜了年。',
            albumTitle: '异乡的第一顿年夜饭',
            albumCaption: '虽然没有回老家，但在出租屋里煮起了小火锅，烟火气一点没少。',
          },
        ],
      },
    };
  }

  // 2. Classic unexpected laptop repair event from UI Kit!
  const { value: roll1, nextState: s1 } = nextRandom(rng);
  rng = s1;
  if (
    state.day >= 5 &&
    state.packedItems.includes('laptop') &&
    !recent('broken_laptop', 45) &&
    roll1 < 0.11
  ) {
    const repairDiscount = Math.max(0.55, 1 - (state.skills.repair.level - 1) * 0.12);
    const repairCost = Math.round(480 * repairDiscount);
    return {
      nextRngState: rng,
      event: {
        id: 'broken_laptop',
        title: '意外支出：电脑突然黑屏！',
        category: '突发',
        icon: './assets/stickers/broken_laptop.png',
        description: `糟糕！笔记本电脑突然无法开机了，里面还有简历和工作资料。街口维修店预计需要 ¥${repairCost}（已折算维修技能优惠）。`,
        choices: [
          {
            id: 'repair_now',
            label: `立即去维修（-¥${repairCost}）`,
            costHint: `花费 ¥${repairCost}`,
            cashDelta: -repairCost,
            statsDelta: { stress: +6, mood: -4 },
            skillXp: { repair: 10 },
            outcomeText: `修好了主板供电，资料全都保住了！破财消灾。`,
          },
          {
            id: 'endure',
            label: '暂时忍忍，先用手机顶一阵',
            costHint: '省钱但焦虑+14',
            statsDelta: { stress: +14, mood: -10 },
            outcomeText: '只能先凑合用手机处理文档，心里总悬着一件事。',
          },
        ],
      },
    };
  }

  // 3. Breakfast Auntie Wang warm tip or free snack
  const { value: roll2, nextState: s2 } = nextRandom(rng);
  rng = s2;
  if (state.day >= 3 && !recent('auntie_wang', 12) && roll2 < 0.16) {
    return {
      nextRngState: rng,
      event: {
        id: 'auntie_wang',
        title: '早餐铺王阿姨的关照',
        category: '情感',
        icon: './assets/npcs/landlady.png',
        description:
          '早上路过巷口早餐摊，王阿姨认出你是刚毕业来打拼的年轻人，热情地多往你袋子里塞了个茶叶蛋和热豆浆。',
        choices: [
          {
            id: 'chat_auntie',
            label: '道谢并聊聊最近找工作/租房的近况',
            statsDelta: { hunger: +18, mood: +12, stress: -8 },
            outcomeText: '王阿姨一边擦桌子一边叮嘱：「别老吃冷外卖，看房记得盯电表！」心里暖洋洋的。',
          },
          {
            id: 'pay_back',
            label: '坚持扫码付了6元，顺便买根油条',
            cashDelta: -6,
            statsDelta: { hunger: +24, mood: +10 },
            outcomeText: '热乎乎的豆浆油条下肚，新的一天充满干劲！',
          },
        ],
      },
    };
  }

  // 4. Roommate friction event when renting a shared room
  const { value: roll3, nextState: s3 } = nextRandom(rng);
  rng = s3;
  if (
    state.lease &&
    (state.lease.houseType === '普通合租' || state.lease.houseType === '城中村单间') &&
    !recent('roommate_friction', 18) &&
    roll3 < 0.14
  ) {
    return {
      nextRngState: rng,
      event: {
        id: 'roommate_friction',
        title: '合租公区的小插曲',
        category: '租房',
        icon: './assets/npcs/roommate_quiet.png',
        description: '昨晚合租室友朋友来借住聊到很晚，客厅厨房堆了几个没洗的外卖盒，电费账单也比上月多了一截。',
        choices: [
          {
            id: 'communicate',
            label: '在合租群里温和沟通公区卫生与作息边界',
            skillXp: { career: 10, resilience: 10 },
            statsDelta: { stress: -6, mood: +4 },
            outcomeText: '室友挺不好意思地道了歉，主动把厨房收拾干净并平摊了水电。',
          },
          {
            id: 'silent_clean',
            label: '自己默默收拾一下，免得伤和气',
            statsDelta: { energy: -8, stress: +8, hygiene: +10 },
            outcomeText: '客厅是干净了，但心里稍微有点委屈。',
          },
        ],
      },
    };
  }

  // 5. Family album nostalgia boost (if packed!)
  const { value: roll4, nextState: s4 } = nextRandom(rng);
  rng = s4;
  if (
    state.packedItems.includes('album') &&
    state.stats.mood <= 55 &&
    !recent('family_album', 20) &&
    roll4 < 0.25
  ) {
    return {
      nextRngState: rng,
      event: {
        id: 'family_album',
        title: '翻开带出来的家庭相册',
        category: '情感',
        icon: './assets/icons/album.png',
        description: '心情有些低落时，你在书桌角落摸到了毕业时硬塞进行李箱的旧相册。',
        choices: [
          {
            id: 'call_parents',
            label: '给家里打一通十几分钟的语音电话',
            statsDelta: { mood: +18, stress: -15 },
            skillXp: { resilience: 12 },
            outcomeText: '听着电话那头琐碎的日常嘱咐，突然觉得再难的日子也能扛过去。',
          },
        ],
      },
    };
  }

  // 6. Health warning if stress/health poor
  const { value: roll5, nextState: s5 } = nextRandom(rng);
  rng = s5;
  if ((state.stats.health < 45 || state.stats.stress > 80) && !recent('minor_cold', 14) && roll5 < 0.35) {
    return {
      nextRngState: rng,
      event: {
        id: 'minor_cold',
        title: '身体发出了疲惫信号',
        category: '生活',
        icon: './assets/items/firstaid.png',
        description: '连续熬夜与高压让你有点喉咙痛和低烧，是去药店买盒感冒药还是去医院挂个号？',
        choices: [
          {
            id: 'pharmacy',
            label: '去街角药店配点常备药多喝热水',
            costHint: '-¥45 · 健康+14',
            cashDelta: -45,
            statsDelta: { health: +14, energy: +8, stress: -6 },
            outcomeText: '按时吃药早早躺平，第二天醒来好受多了。',
          },
          {
            id: 'hospital',
            label: '去医院稳妥看诊（含医保统筹折算）',
            costHint: '-¥128 · 健康+28',
            cashDelta: -128,
            statsDelta: { health: +28, stress: -10 },
            outcomeText: '医生仔细开了处方并叮嘱注意作息，身体很快恢复。',
          },
        ],
      },
    };
  }

  // 7. Year-end company bonus in late December!
  if (
    state.month === 12 &&
    state.dayOfMonth >= 25 &&
    state.job !== null &&
    !recent('year_end_bonus', 300)
  ) {
    const mult = 0.55 + state.job.performance / 130;
    const bonusAmt = Math.round((state.job.monthlySalary * mult) / 100) * 100;
    return {
      nextRngState: rng,
      event: {
        id: 'year_end_bonus',
        title: `年终捷报：${state.job.companyName} 年终奖发放通知！`,
        category: '职场',
        icon: './assets/icons/job.png',
        description: `岁末年终，HR在企业微信发来好消息：根据你全年（绩效 ${state.job.performance}）的踏实表现，公司核发年终激励金 ¥${bonusAmt.toLocaleString()}！`,
        choices: [
          {
            id: 'claim_bonus',
            label: `开心收下 ¥${bonusAmt.toLocaleString()} 年终奖！`,
            costHint: `+¥${bonusAmt.toLocaleString()} · 心情+25`,
            cashDelta: bonusAmt,
            statsDelta: { mood: +25, stress: -18 },
            outcomeText: `银行卡短信响起那一刻，一年来的早起通勤都有了沉甸甸的回响！`,
            albumTitle: '人生第一笔年终奖',
            albumCaption: `收到 ${state.job.companyName} 的 ¥${bonusAmt.toLocaleString()} 年终奖金，举杯敬更勇敢的自己！`,
          },
        ],
      },
    };
  }

  // 8. Anti-scam intuition test (reward finance skill!)
  const { value: roll6, nextState: s6 } = nextRandom(rng);
  rng = s6;
  if (state.day >= 8 && !recent('scam_defense', 35) && roll6 < 0.09) {
    const finLv = state.skills.finance.level;
    return {
      nextRngState: rng,
      event: {
        id: 'scam_defense',
        title: '突发来电：自称「公积金/快递客服理赔」？',
        category: '生活',
        icon: './assets/icons/finance.png',
        description: '手机响起陌生虚拟号来电，对方精准报出你的名字，说你有一笔 ¥600 补贴误扣，需要点开短信链接输入验证码「配合退款」。',
        choices: [
          ...(finLv >= 2
            ? [
                {
                  id: 'report_scam',
                  label: '【理财直觉】果断挂断并在反诈中心App举报！',
                  costHint: '+¥180 反诈表彰奖励 · 理财+15',
                  cashDelta: 180,
                  statsDelta: { mood: +10, stress: -5 },
                  skillXp: { finance: 15, resilience: 10 },
                  outcomeText: '社区正好在开展反诈科普，你的精准举报获得了反诈小礼金与点赞！',
                },
              ]
            : []),
          {
            id: 'verify_official',
            label: '挂断电话，打开官方政务平台或找周叔核实',
            costHint: '安全过关 · 理财+18',
            skillXp: { finance: 18 },
            statsDelta: { mood: +6 },
            outcomeText: '官方压根没有所谓退费链接，好险守住了自己的小金库！',
          },
          {
            id: 'click_link',
            label: '半信半疑，点进去看看怎么回事…',
            costHint: '风险警告（可能亏损）',
            cashDelta: -280,
            statsDelta: { mood: -18, stress: +18 },
            skillXp: { finance: 12 },
            outcomeText: '刚授权小额免密就被划走 ¥280！立刻冻结银行卡及时止损，以后千万长个心眼！',
          },
        ],
      },
    };
  }

  // 9. Stray rainy-night kitten (can adopt right here if having a pet-ready home!)
  const { value: roll7, nextState: s7 } = nextRandom(rng);
  rng = s7;
  const canHomePet = Boolean(state.ownedProperty || state.lease?.petsAllowed);
  if (!state.pet.adopted && state.day >= 6 && !recent('stray_kitten', 28) && roll7 < 0.1) {
    return {
      nextRngState: rng,
      event: {
        id: 'stray_kitten',
        title: '巷口雨棚下的小奶橘',
        category: '生活',
        icon: './assets/stickers/cat_peek.png',
        description: '回家路上听见花坛传来细弱的喵喵声，一只干净娇小的流浪小橘猫蹭着你的裤脚直打呼噜。',
        choices: [
          ...(canHomePet
            ? [
                {
                  id: 'adopt_now',
                  label: '把它抱回家洗个温水澡正式领养！',
                  costHint: '-¥120 疫苗驱虫 · 解锁宠物陪伴',
                  cashDelta: -120,
                  statsDelta: { mood: +24, stress: -18 },
                  outcomeText: '给它取名「小橘」，擦干吹暖后的小家伙蜷在被窝旁呼噜睡着了，你在这个城市多了一个家人！',
                },
              ]
            : []),
          {
            id: 'feed_snack',
            label: '去便利店买根火腿肠和温水喂饱它',
            costHint: '-¥16 · 心情+12',
            cashDelta: -16,
            statsDelta: { mood: +12, stress: -8 },
            outcomeText: '小家伙吃得吧唧吧唧响，蹭完你的掌心钻进暖和的树洞睡了。',
          },
        ],
      },
    };
  }

  // 10. Landlord / neighbor auntie sharing ribs OR wrong mystery parcel
  const { value: roll8, nextState: s8 } = nextRandom(rng);
  rng = s8;
  if (state.day >= 4 && !recent('neighbor_ribs', 22) && roll8 < 0.12) {
    return {
      nextRngState: rng,
      event: {
        id: 'neighbor_ribs',
        title: '陈阿姨敲门端来一碗热汤排骨',
        category: '情感',
        icon: './assets/npcs/landlady.png',
        description: '刚加完班回来，热心的房东陈阿姨笑眯眯端着瓷碗敲门：「今天炖了一锅玉米排骨汤，多出来了给你们年轻人补补身子！」',
        choices: [
          {
            id: 'accept_soup',
            label: '笑着收下道谢，明天顺路带点水果回礼',
            statsDelta: { hunger: +28, health: +6, mood: +15, stress: -10 },
            outcomeText: '一大碗飘着甜玉米香的排骨下肚，漂泊在外的孤独感瞬间被消融了一大半。',
          },
          {
            id: 'share_fruit',
            label: '正好买了晚市水果，切一盘和阿姨聊会天',
            costHint: '-¥22 · 好感/心情飙升',
            cashDelta: -22,
            statsDelta: { hunger: +26, mood: +18, stress: -12 },
            outcomeText: '阿姨直夸你懂事暖心，以后水电租房有什么事准第一个帮你照应！',
          },
        ],
      },
    };
  }

  // 11. Work late group-chat @everyone or weekend livehouse ticket
  const { value: roll9, nextState: s9 } = nextRandom(rng);
  rng = s9;
  if (state.job && !recent('boss_night_msg', 24) && roll9 < 0.1) {
    return {
      nextRngState: rng,
      event: {
        id: 'boss_night_msg',
        title: '晚上十点半工作群突然响了：老板发来一段语音',
        category: '职场',
        icon: './assets/npcs/colleague.png',
        description: '工作群弹出老板消息：「@小夏 明天早会的PPT能再美化三页吗？辛苦哈，公司不会亏待能干的年轻人。」',
        choices: [
          {
            id: 'polish_overnight',
            label: '连夜赶改一小时提交，顺便截图留存加班记录',
            costHint: '体力-14 · 职场+18 · 留存加班证据',
            statsDelta: { energy: -14, stress: +10 },
            skillXp: { career: 18 },
            outcomeText: '老板回复「非常靠谱」，你还机智地顺手把深夜沟通记录归档进了证据夹。',
          },
          {
            id: 'reply_tomorrow',
            label: '礼貌回复：收到！明天一早八点半提前到工位改完给您',
            costHint: '睡眠不受影响 · 韧性+14',
            statsDelta: { mood: +6, stress: -4 },
            skillXp: { resilience: 14 },
            outcomeText: '既展现了负责态度，又稳稳守住了自己的夜间休息时间！',
          },
        ],
      },
    };
  }

  // 12. Weekend standup comedy / music festival invitation!
  const { value: roll10, nextState: s10 } = nextRandom(rng);
  rng = s10;
  if (state.day >= 7 && !recent('livehouse_ticket', 26) && roll10 < 0.11) {
    return {
      nextRngState: rng,
      event: {
        id: 'livehouse_ticket',
        title: '阿阳甩来一张周末脱口秀/Livehouse 前排门票',
        category: '生活',
        icon: './assets/npcs/roommate_sunny.png',
        description: '「别老对着电脑攒钱不花啦！今晚江边有宝藏喜剧专场，还剩一张学生早鸟票 ¥98，来不来彻底大笑一场？」',
        choices: [
          {
            id: 'go_show',
            label: '冲！花 ¥98 买门票，今晚做一回快乐观众',
            costHint: '-¥98 · 心情+24 · 压力-22',
            cashDelta: -98,
            statsDelta: { mood: +24, stress: -22, energy: -6 },
            skillXp: { resilience: 16 },
            outcomeText: '全程笑得前仰后合，台上段子说中打工人心声，散场吹着晚风感觉重获新生！',
            albumTitle: '周末Livehouse大笑之夜',
            albumCaption: '暂别工位焦虑，在热烈欢呼和吉他声里认真热爱当下！',
          },
          {
            id: 'save_for_later',
            label: '谢谢好意，今天想窝在家里喝热茶追剧省钱',
            statsDelta: { energy: +10, mood: +6 },
            outcomeText: '舒舒服服泡杯热茶早点躺平，钱包又稳稳守住了 ¥98。',
          },
        ],
      },
    };
  }

  return { event: null, nextRngState: rng };
}

export function resolveEventChoice(
  state: GameState,
  choice: GameEventChoice
): { state: GameState; message: string } {
  let next = { ...state };
  const eventId = next.pendingEvent?.id ?? 'unknown';
  const ctx = { day: next.day, year: next.year, month: next.month, dayOfMonth: next.dayOfMonth };

  if (choice.cashDelta && choice.cashDelta < 0) {
    const res = applyTransaction(next.accounts, next.ledger, ctx, {
      account: 'cash',
      type: 'expense',
      category: eventId === 'broken_laptop' ? 'repair' : eventId === 'minor_cold' ? 'medical' : 'shopping',
      amount: Math.abs(choice.cashDelta),
      title: next.pendingEvent?.title ?? '事件支出',
    });
    next.accounts = res.accounts;
    next.ledger = res.ledger;
  } else if (choice.cashDelta && choice.cashDelta > 0) {
    const res = applyTransaction(next.accounts, next.ledger, ctx, {
      account: 'cash',
      type: 'income',
      category: 'bonus',
      amount: choice.cashDelta,
      title: next.pendingEvent?.title ?? '事件收益',
    });
    next.accounts = res.accounts;
    next.ledger = res.ledger;
  }

  if (choice.statsDelta) {
    next.stats = applyStatsDelta(next.stats, choice.statsDelta);
  }

  if (choice.skillXp) {
    for (const [k, xp] of Object.entries(choice.skillXp)) {
      if (xp) {
        const res = addSkillXp(next.skills, k as keyof typeof next.skills, xp);
        next.skills = res.skills;
      }
    }
  }

  // Special spring festival gift money if went home!
  if (eventId === 'spring_festival' && choice.id === 'go_home') {
    const res = applyTransaction(next.accounts, next.ledger, ctx, {
      account: 'cash',
      type: 'income',
      category: 'allowance',
      amount: roundMoney(1200),
      title: '春节长辈压岁红包',
    });
    next.accounts = res.accounts;
    next.ledger = res.ledger;
  }

  // Stray kitten instant adoption
  if (eventId === 'stray_kitten' && choice.id === 'adopt_now' && !next.pet.adopted) {
    next.pet = {
      adopted: true,
      name: '小橘',
      species: 'cat',
      hunger: 92,
      hygiene: 95,
      health: 96,
      mood: 96,
      intimacy: 45,
      daysOwned: 1,
    };
    if (!next.achievements.includes('有猫有狗人生赢家')) {
      next.achievements = [...next.achievements, '有猫有狗人生赢家'];
    }
    next.album = [
      {
        id: `photo_stray_${next.day}`,
        day: next.day,
        dateLabel: formatDateLabel(next.year, next.month, next.dayOfMonth, next.weekdayIndex),
        title: '雨夜抱回来的「小橘」',
        caption: '缘分就是下班路上的那声呼噜，洗香香吹干后从此一起在城市长大。',
        category: '宠物',
        image: './assets/stickers/cat_peek.png',
      },
      ...next.album,
    ];
  }

  // Boss midnight voice overtime evidence archiving
  if (eventId === 'boss_night_msg' && choice.id === 'polish_overnight' && next.job) {
    const ev = next.job.evidenceCollected.includes('深夜加班沟通截图')
      ? next.job.evidenceCollected
      : [...next.job.evidenceCollected, '深夜加班沟通截图'];
    next.job = {
      ...next.job,
      overtimeCount: next.job.overtimeCount + 1,
      performance: Math.min(100, next.job.performance + 3),
      evidenceCollected: ev,
    };
  }

  if (choice.albumTitle) {
    next.album = [
      {
        id: `photo_${next.day}_${eventId}`,
        day: next.day,
        dateLabel: formatDateLabel(next.year, next.month, next.dayOfMonth, next.weekdayIndex),
        title: choice.albumTitle,
        caption: choice.albumCaption ?? choice.outcomeText,
        category: '生活',
        image: './assets/scenes/room_thumb.png',
      },
      ...next.album,
    ];
  }

  next.lastEventDay = {
    ...next.lastEventDay,
    [eventId]: next.day,
  };
  next.pendingEvent = null;

  return { state: next, message: choice.outcomeText };
}

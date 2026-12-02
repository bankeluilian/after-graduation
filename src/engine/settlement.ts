import { ActionId, BatchAdvanceSummary, CityConfig, DayPlan, GameState, TimeSlot } from './types';
import { advanceCalendar, formatDateLabel, isWorkday, rollCityWeather } from './clock';
import { applyTransaction, calculateMonthlyPayroll, computeTotalNetWorth, roundMoney, settleAnnualTax } from './economy';
import { applyStatsDelta, canScheduleActionInSlot, executeSlotAction } from './actions';
import { rollDailyEvent } from './events';
import { tickDailyInvestments } from './wealth';

export interface DaySettlementSummary {
  state: GameState;
  notices: string[];
}

const ALL_SLOTS: TimeSlot[] = ['morning', 'afternoon', 'evening', 'lateNight'];

export function resolvePlanForDay(state: GameState, template: DayPlan): DayPlan {
  const onWorkday = state.job !== null && isWorkday(state.weekdayIndex, state.job.scheduleType, state.day);
  const resolved: DayPlan = {
    morning: null,
    afternoon: null,
    evening: null,
    lateNight: null,
  };

  for (const slot of ALL_SLOTS) {
    const candidate = template[slot];
    if (onWorkday && (slot === 'morning' || slot === 'afternoon')) {
      if (candidate && canScheduleActionInSlot(state, slot, candidate).allowed) {
        resolved[slot] = candidate;
      } else {
        resolved[slot] = 'work_focus';
      }
      continue;
    }
    if (candidate && canScheduleActionInSlot(state, slot, candidate).allowed) {
      resolved[slot] = candidate;
    }
  }
  return resolved;
}

export function settleEndOfDay(state: GameState, city: CityConfig): DaySettlementSummary {
  let next: GameState = { ...state };
  const notices: string[] = [];

  // Advance calendar
  const nextCal = advanceCalendar(next.year, next.month, next.dayOfMonth, next.weekdayIndex);
  const nextDay = next.day + 1;

  // Roll tomorrow's weather
  const rolledWeather = rollCityWeather(next.rngState, city, nextCal.month);
  next.rngState = rolledWeather.nextState;

  const ctx = {
    day: nextDay,
    year: nextCal.year,
    month: nextCal.month,
    dayOfMonth: nextCal.dayOfMonth,
  };

  // 1. Sleep quality & overnight physical recovery
  let sleepDelta = 0;
  const didLateNightWork =
    next.dayPlan.lateNight !== null &&
    next.dayPlan.lateNight !== 'sleep_early' &&
    next.dayPlan.lateNight !== 'meditate_rest';
  if (didLateNightWork) sleepDelta -= 10;
  const livingInOwnedHome = next.ownedProperty !== null && next.ownedProperty.cityId === next.cityId;
  if (livingInOwnedHome && next.ownedProperty) {
    sleepDelta += next.ownedProperty.comfortBonus;
  } else if (!next.lease) {
    sleepDelta -= 6; // youth hostel/temporary stay is noisier
  } else {
    sleepDelta += next.lease.comfortBonus;
    const hasNoiseDefect =
      next.lease.discoveredDefectIds.some((id) => id.includes('noise')) &&
      !next.lease.repairedDefectIds.some((id) => id.includes('noise'));
    if (hasNoiseDefect) sleepDelta -= 8;
  }

  // Winter cold protection check (owned home has central/floor heating comfort)
  const isCold = rolledWeather.temperature <= 6;
  const hasQuilt =
    livingInOwnedHome ||
    next.packedItems.includes('thick_quilt') ||
    next.lease?.furnitureIds.includes('ac');
  if (isCold && !hasQuilt) {
    sleepDelta -= 10;
    notices.push('气温骤降，没有厚被子或空调，夜里睡得有点冷。');
  }

  const sleepQuality = Math.max(25, Math.min(100, next.stats.sleepQuality + sleepDelta));
  const energyRecovery = Math.round(45 + sleepQuality * 0.42);
  const spaDailyHealth = next.purchasedLifestyleIds.includes('life_spa_card') ? 2 : 0;
  const healthDrift =
    (next.stats.hunger < 25 ? -5 : next.stats.hunger > 60 ? +2 : 0) +
    (sleepQuality < 45 ? -4 : +2) +
    spaDailyHealth;
  const dailyMoodBonus =
    (next.ownedVehicle ? Math.min(5, Math.ceil(next.ownedVehicle.moodBonus / 2)) : 0) +
    (livingInOwnedHome ? 2 : 0) +
    (next.partnerNpcId ? 3 : 0);

  next.stats = applyStatsDelta(next.stats, {
    sleepQuality: sleepQuality - next.stats.sleepQuality,
    energy: energyRecovery,
    health: healthDrift,
    mood: dailyMoodBonus,
    hunger: -22,
    hygiene: -12,
    stress: (livingInOwnedHome ? -6 : next.lease ? -4 : +2) - (next.partnerNpcId ? 2 : 0),
  });

  // 2. Daily commute expense ONLY on workdays when employed (discounted or waived by own vehicle)
  if (next.job && isWorkday(state.weekdayIndex, next.job.scheduleType, state.day)) {
    const baseCommute = next.lease
      ? Math.max(4, Math.round(next.lease.commuteMinutes / 7))
      : city.commuteTicketBase;
    const discount = next.ownedVehicle?.commuteDiscount ?? 0;
    const commuteDaily = Math.round(baseCommute * (1 - discount));
    if (commuteDaily > 0) {
      const tx = applyTransaction(next.accounts, next.ledger, ctx, {
        account: 'cash',
        type: 'expense',
        category: 'commute',
        amount: commuteDaily,
        title: discount > 0 ? '电摩日常通勤补能费' : '每日通勤交通费',
      });
      next.accounts = tx.accounts;
      next.ledger = tx.ledger;
    }
  }

  // Temporary youth hostel / daily inn fee only when neither renting nor living in own home
  if (!next.lease && !livingInOwnedHome) {
    const hostelCost = Math.round(city.rentRange[0] / 25);
    const tx = applyTransaction(next.accounts, next.ledger, ctx, {
      account: 'cash',
      type: 'expense',
      category: 'rent',
      amount: hostelCost,
      title: '青旅/短租日结房费',
      note: '早日租房或置业安家会更划算哦',
    });
    next.accounts = tx.accounts;
    next.ledger = tx.ledger;
    notices.push(`暂住青旅日结房费 -¥${hostelCost}。`);
  }

  // 3. Pet daily decay
  if (next.pet.adopted) {
    const nextPet = {
      ...next.pet,
      hunger: Math.max(0, next.pet.hunger - 22),
      hygiene: Math.max(0, next.pet.hygiene - 15),
      mood: Math.max(0, next.pet.mood - 14),
      daysOwned: next.pet.daysOwned + 1,
    };
    if (nextPet.hunger < 20 || nextPet.hygiene < 20) {
      nextPet.health = Math.max(10, nextPet.health - 6);
      notices.push(`「${nextPet.name}」有点饿或者猫砂盆该清理啦，记得在日常日程照顾它！`);
    } else {
      nextPet.health = Math.min(100, nextPet.health + 2);
    }
    next.pet = nextPet;
  }

  // 4. Rent countdown & renewal every 30 days
  if (next.lease) {
    const nextDue = next.lease.daysUntilDue - 1;
    if (nextDue <= 0) {
      // Utility bill + monthly rent (partner shares 35% of rent if living together!)
      const elecUsage = 95 + (rolledWeather.temperature >= 30 || rolledWeather.temperature <= 5 ? 60 : 0);
      const utilCost = Math.round(elecUsage * next.lease.elecRate + 6 * next.lease.waterRate + 60);
      const effectiveRent = next.partnerNpcId
        ? Math.round(next.lease.monthlyRent * 0.65)
        : next.lease.monthlyRent;
      const totalDue = roundMoney(effectiveRent + utilCost);
      const rentTx = applyTransaction(next.accounts, next.ledger, ctx, {
        account: 'cash',
        type: 'expense',
        category: 'rent',
        amount: effectiveRent,
        title: `续交月租（${next.lease.houseTitle}）`,
        note: next.partnerNpcId ? '伴侣分担35%房租' : undefined,
      });
      next.accounts = rentTx.accounts;
      next.ledger = rentTx.ledger;

      const utilTx = applyTransaction(next.accounts, next.ledger, ctx, {
        account: 'cash',
        type: 'expense',
        category: 'utilities',
        amount: utilCost,
        title: '月度水电网费结算',
        note: `电价 ¥${next.lease.elecRate}/度`,
      });
      next.accounts = utilTx.accounts;
      next.ledger = utilTx.ledger;

      next.lease = { ...next.lease, daysUntilDue: 30 };
      notices.push(`已自动缴纳本月房租 ¥${effectiveRent} 及水电网 ¥${utilCost}（共 ¥${totalDue}）。`);
    } else {
      next.lease = { ...next.lease, daysUntilDue: nextDue };
      if (nextDue === 3) {
        notices.push(`提醒：距离下一次交房租还有 3 天（¥${next.lease.monthlyRent}）。`);
      }
    }
  }

  // 5. Payday salary settlement
  if (next.job && nextCal.dayOfMonth === next.job.paydayOfMonth && nextDay - next.job.hiredDay >= 5) {
    const monthsWorkedInCalYear =
      nextCal.year === 1 ? Math.max(1, nextCal.month - 6) : Math.max(1, nextCal.month);
    const { breakdown, nextTaxRecord } = calculateMonthlyPayroll({
      baseSalary: next.job.monthlySalary,
      mealSubsidy: next.job.mealSubsidyMonthly,
      performance: next.job.performance,
      hasSocialInsurance: next.job.hasSocialInsurance,
      housingFundRate: next.job.housingFundRate,
      city,
      hasActiveLease: next.lease !== null,
      taxRecord: next.tax,
      monthsWorkedThisYear: monthsWorkedInCalYear,
    });
    next.tax = nextTaxRecord;

    const perfBonusAmt = roundMoney(breakdown.grossSalary - next.job.monthlySalary);
    const perfNote = perfBonusAmt > 0 ? `（含绩效优秀奖金¥${perfBonusAmt}）` : '';

    const salTx = applyTransaction(next.accounts, next.ledger, ctx, {
      account: 'cash',
      type: 'income',
      category: 'salary',
      amount: breakdown.netCashPay,
      title: `工资到账（${next.job.companyName}）`,
      note: `应发¥${breakdown.grossSalary}${perfNote}+餐补¥${breakdown.mealSubsidy}，扣社保¥${breakdown.personalSocial}、公积金¥${breakdown.personalHousingFund}、个税¥${breakdown.incomeTaxWithheld}`,
    });
    next.accounts = salTx.accounts;
    next.ledger = salTx.ledger;

    if (breakdown.totalHousingFundAdded > 0) {
      const hfTx = applyTransaction(next.accounts, next.ledger, ctx, {
        account: 'housingFund',
        type: 'income',
        category: 'salary',
        amount: breakdown.totalHousingFundAdded,
        title: '月度公积金双边缴存',
        note: `个人¥${breakdown.personalHousingFund} + 单位¥${breakdown.employerHousingFund}`,
      });
      next.accounts = hfTx.accounts;
      next.ledger = hfTx.ledger;
    }

    notices.push(
      `发薪啦！实发工资 ¥${breakdown.netCashPay}${perfNote} 已转入现金账户，公积金入账 ¥${breakdown.totalHousingFundAdded}。`
    );

    // First paycheck milestone photo!
    if (!next.album.some((a) => a.id === 'milestone_first_salary')) {
      next.album = [
        {
          id: 'milestone_first_salary',
          day: nextDay,
          dateLabel: formatDateLabel(nextCal.year, nextCal.month, nextCal.dayOfMonth, nextCal.weekdayIndex),
          title: '人生第一笔正职工资',
          caption: `银行卡到账 ¥${breakdown.netCashPay} 的那一刻，所有的早起通勤和加班都变得具体而踏实。`,
          category: '职场',
          image: './assets/scenes/city_thumb.png',
        },
        ...next.album,
      ];
    }
  }

  // 6. Monthly 1st day settlements: allowance, savings interest, credit card interest, March tax settlement
  if (nextCal.dayOfMonth === 1) {
    if (next.character.monthlyAllowance > 0) {
      const alTx = applyTransaction(next.accounts, next.ledger, ctx, {
        account: 'cash',
        type: 'income',
        category: 'allowance',
        amount: next.character.monthlyAllowance,
        title: '家庭月度生活支持',
      });
      next.accounts = alTx.accounts;
      next.ledger = alTx.ledger;
      notices.push(`收到家里转来的月度补贴 ¥${next.character.monthlyAllowance}。`);
    }

    if (next.accounts.savings >= 100) {
      const interest = roundMoney(next.accounts.savings * 0.0022);
      const intTx = applyTransaction(next.accounts, next.ledger, ctx, {
        account: 'savings',
        type: 'income',
        category: 'interest',
        amount: interest,
        title: '储蓄账户月度利息',
      });
      next.accounts = intTx.accounts;
      next.ledger = intTx.ledger;
    }

    if (next.accounts.creditDebt > 0) {
      const fee = roundMoney(next.accounts.creditDebt * 0.015);
      const feeTx = applyTransaction(next.accounts, next.ledger, ctx, {
        account: 'credit',
        type: 'expense',
        category: 'interest',
        amount: fee,
        title: '信用账户未还分期/利息',
      });
      next.accounts = feeTx.accounts;
      next.ledger = feeTx.ledger;
      notices.push(`信用账户产生月度利息 ¥${fee}，记得尽早还款减轻负担。`);
    }

    // Monthly mortgage, property management fee & modest appreciation for owned property
    if (next.ownedProperty) {
      const prop = next.ownedProperty;
      const propFeeTx = applyTransaction(next.accounts, next.ledger, ctx, {
        account: 'cash',
        type: 'expense',
        category: 'utilities',
        amount: prop.monthlyPropertyFee,
        title: `小区月度物业费（${prop.title}）`,
      });
      next.accounts = propFeeTx.accounts;
      next.ledger = propFeeTx.ledger;

      let nextRemaining = prop.loanRemaining;
      let nextMonthlyMortgage = prop.monthlyMortgage;
      if (prop.loanRemaining > 0 && prop.monthlyMortgage > 0) {
        const payAmt = Math.min(prop.monthlyMortgage, prop.loanRemaining);
        const mortTx = applyTransaction(next.accounts, next.ledger, ctx, {
          account: 'cash',
          type: 'expense',
          category: 'loan',
          amount: payAmt,
          title: `住房按揭月供（${prop.title}）`,
          note: `余贷 ¥${Math.max(0, roundMoney(prop.loanRemaining - payAmt)).toLocaleString()}`,
        });
        next.accounts = mortTx.accounts;
        next.ledger = mortTx.ledger;
        nextRemaining = Math.max(0, roundMoney(prop.loanRemaining - payAmt));
        if (nextRemaining <= 0) nextMonthlyMortgage = 0;
      }

      const appreciation = Math.round(prop.marketValue * 0.003);
      next.accounts.assetsValue = roundMoney(next.accounts.assetsValue + appreciation);
      next.ownedProperty = {
        ...prop,
        loanRemaining: nextRemaining,
        monthlyMortgage: nextMonthlyMortgage,
        marketValue: roundMoney(prop.marketValue + appreciation),
      };
      notices.push(
        `月度房产结算：物业费 ¥${prop.monthlyPropertyFee}${prop.loanRemaining > 0 ? ` · 月供 ¥${Math.min(prop.monthlyMortgage, prop.loanRemaining)}` : ''} · 房产估值 +¥${appreciation}。`
      );
    }

    // Monthly vehicle upkeep & charging/parking
    if (next.ownedVehicle) {
      const vehTx = applyTransaction(next.accounts, next.ledger, ctx, {
        account: 'cash',
        type: 'expense',
        category: 'commute',
        amount: next.ownedVehicle.monthlyUpkeep,
        title: `座驾充电/保养停车费（${next.ownedVehicle.name}）`,
      });
      next.accounts = vehTx.accounts;
      next.ledger = vehTx.ledger;
    }

    // Monthly passive rent yield if owning property in a different city!
    if (next.ownedProperty && next.ownedProperty.cityId !== next.cityId) {
      const rentYield = Math.round(next.ownedProperty.totalPrice * 0.0045);
      const yieldTx = applyTransaction(next.accounts, next.ledger, ctx, {
        account: 'cash',
        type: 'income',
        category: 'property_income',
        amount: rentYield,
        title: `异地房产出租月租金（${next.ownedProperty.title}）`,
      });
      next.accounts = yieldTx.accounts;
      next.ledger = yieldTx.ledger;
      notices.push(`名下异地房产按月收租 +¥${rentYield.toLocaleString()}！`);
    }

    // Monthly solo studio creative dividend
    if (next.soloStudioActive) {
      const divAmt = Math.round(
        1200 + next.sideHustle.followers * 0.65 + (next.skills.career.level - 1) * 280
      );
      const divTx = applyTransaction(next.accounts, next.ledger, ctx, {
        account: 'cash',
        type: 'income',
        category: 'side_hustle',
        amount: divAmt,
        title: '个人创意工作室月度项目分红',
      });
      next.accounts = divTx.accounts;
      next.ledger = divTx.ledger;
      notices.push(`个人工作室本月接单分红到账 +¥${divAmt.toLocaleString()}！`);
    }

    // Archive previous calendar year's cumulative tax records on Jan 1 before accumulating new year
    if (nextCal.month === 1 && next.tax.year < nextCal.year) {
      const archivedYear = next.tax.year;
      next.tax = {
        ...next.tax,
        year: nextCal.year,
        previousYearArchive:
          next.tax.cumulativeGross > 0
            ? {
                year: archivedYear,
                monthsWorked: archivedYear === 1 ? 6 : 12,
                cumulativeGross: next.tax.cumulativeGross,
                cumulativeSocial: next.tax.cumulativeSocial,
                cumulativeSpecialDeduction: next.tax.cumulativeSpecialDeduction,
                cumulativeTaxPaid: next.tax.cumulativeTaxPaid,
              }
            : null,
        cumulativeGross: 0,
        cumulativeSocial: 0,
        cumulativeSpecialDeduction: 0,
        cumulativeTaxPaid: 0,
      };
    }

    // March Individual Income Tax Annual Settlement (个税年度汇算) on archived prior year
    if (
      nextCal.month === 3 &&
      next.tax.previousYearArchive &&
      !next.tax.settledYears.includes(next.tax.previousYearArchive.year)
    ) {
      const arch = next.tax.previousYearArchive;
      const settled = settleAnnualTax(
        {
          year: arch.year,
          cumulativeGross: arch.cumulativeGross,
          cumulativeSocial: arch.cumulativeSocial,
          cumulativeSpecialDeduction: arch.cumulativeSpecialDeduction,
          cumulativeTaxPaid: arch.cumulativeTaxPaid,
          settledYears: next.tax.settledYears,
        },
        arch.monthsWorked
      );
      next.tax = {
        ...next.tax,
        settledYears: [...next.tax.settledYears, arch.year],
        previousYearArchive: null,
      };
      if (settled.refundOrOwe > 1) {
        const refTx = applyTransaction(next.accounts, next.ledger, ctx, {
          account: 'cash',
          type: 'income',
          category: 'tax_refund',
          amount: settled.refundOrOwe,
          title: '个税年度汇算退税到账',
          note: `已扣个税¥${settled.taxPaid}，应纳税¥${settled.taxShould}`,
        });
        next.accounts = refTx.accounts;
        next.ledger = refTx.ledger;
        notices.push(`3月个税年度汇算成功退税 ¥${settled.refundOrOwe}！`);
      } else if (settled.refundOrOwe < -1) {
        const owe = Math.abs(settled.refundOrOwe);
        const oweTx = applyTransaction(next.accounts, next.ledger, ctx, {
          account: 'cash',
          type: 'expense',
          category: 'tax_insurance',
          amount: owe,
          title: '个税年度汇算补税',
        });
        next.accounts = oweTx.accounts;
        next.ledger = oweTx.ledger;
        notices.push(`3月个税年度汇算补缴税款 ¥${owe}。`);
      }
    }
  }

  // Remember yesterday's plan before rotating to tomorrow
  next.lastDayPlan = { ...state.dayPlan };

  // Update date fields & reset daily schedule slots
  next.day = nextDay;
  next.year = nextCal.year;
  next.month = nextCal.month;
  next.dayOfMonth = nextCal.dayOfMonth;
  next.weekdayIndex = nextCal.weekdayIndex;
  next.weather = rolledWeather.weather;
  next.temperature = rolledWeather.temperature;
  next.completedSlots = [];
  next.dailyLogs = [];

  // Default or auto-apply template for tomorrow
  const tomorrowWorkday =
    next.job !== null && isWorkday(next.weekdayIndex, next.job.scheduleType, next.day);
  if (next.autoApplyTemplate) {
    const tpl = tomorrowWorkday ? next.workdayTemplate : next.restdayTemplate;
    next.dayPlan = resolvePlanForDay(next, tpl);
  } else {
    next.dayPlan = {
      morning: tomorrowWorkday ? 'work_focus' : null,
      afternoon: tomorrowWorkday ? 'work_focus' : null,
      evening: null,
      lateNight: null,
    };
  }

  // Tick financial investments & check Millionaire Net Worth achievement
  const marketTick = tickDailyInvestments(next);
  next.rngState = marketTick.rngState;
  next.marketIndex = marketTick.marketIndex;
  next.investments = marketTick.investments;

  if (!next.achievements.includes('百万身家') && computeTotalNetWorth(next) >= 1_000_000) {
    next.achievements = [...next.achievements, '百万身家'];
    notices.push('🎉 里程碑解锁「百万身家」！你的总净资产已突破 ¥1,000,000！');
  }

  // Roll conditional daily event
  const rolledEvt = rollDailyEvent(next);
  next.pendingEvent = rolledEvt.event;
  next.rngState = rolledEvt.nextRngState;

  return { state: next, notices };
}

export function runBatchDays(
  initialState: GameState,
  city: CityConfig,
  daysCount: number
): { state: GameState; summary: BatchAdvanceSummary } {
  let cur = { ...initialState };
  const startLedgerLen = cur.ledger.length;
  const startSkills = {
    cooking: cur.skills.cooking.level,
    repair: cur.skills.repair.level,
    resilience: cur.skills.resilience.level,
    career: cur.skills.career.level,
    finance: cur.skills.finance.level,
  };
  const allNotices: string[] = [];
  let daysSimulated = 0;
  let stoppedReason: BatchAdvanceSummary['stoppedReason'] = 'completed';

  const MEAL_ACTIONS: ActionId[] = ['cook_meal', 'eat_convenience', 'eat_takeout'];

  for (let i = 0; i < daysCount; i++) {
    // If an event is already open, stop immediately
    if (cur.pendingEvent) {
      stoppedReason = 'event';
      break;
    }

    const onWorkday = cur.job !== null && isWorkday(cur.weekdayIndex, cur.job.scheduleType, cur.day);
    // For Day 1 of batch, honor existing user evening/lateNight selections if set, else apply template
    const hasPersonalChoices = cur.dayPlan.evening !== null || cur.dayPlan.lateNight !== null;
    const baseTpl = onWorkday ? cur.workdayTemplate : cur.restdayTemplate;
    const planToday: DayPlan =
      i === 0 && hasPersonalChoices ? { ...cur.dayPlan } : resolvePlanForDay(cur, baseTpl);

    // Safety guard: ensure player gets food if hungry and forgot to include a meal in template
    if (cur.stats.hunger < 48) {
      const hasMeal = ALL_SLOTS.some((s) => planToday[s] && MEAL_ACTIONS.includes(planToday[s]!));
      if (!hasMeal) {
        if (!planToday.evening) {
          planToday.evening = cur.lease?.canCook || cur.packedItems.includes('rice_cooker') ? 'cook_meal' : 'eat_convenience';
        } else if (!planToday.lateNight) {
          planToday.lateNight = 'eat_convenience';
        }
      }
    }

    // Execute remaining uncompleted slots for today
    for (const slot of ALL_SLOTS) {
      if (cur.completedSlots.includes(slot)) continue;
      const act = planToday[slot];
      if (!act) continue;
      // Fatigue guard on rest days: avoid heavy draining actions if energy critically low
      if (cur.stats.energy < 22 && (act === 'parttime_delivery' || act === 'exercise' || act === 'side_freelance')) {
        const restRes = executeSlotAction(cur, slot, 'meditate_rest', city);
        cur = restRes.state;
      } else {
        const res = executeSlotAction(cur, slot, act, city);
        cur = res.state;
      }
    }

    const settled = settleEndOfDay(cur, city);
    cur = settled.state;
    daysSimulated += 1;

    for (const n of settled.notices) {
      allNotices.push(`第${cur.day - 1}天：${n}`);
    }

    if (cur.pendingEvent) {
      stoppedReason = 'event';
      break;
    }
    if (cur.stats.health < 30) {
      stoppedReason = 'low_health';
      allNotices.push(`健康值降至 ${cur.stats.health}，已自动暂停快进，请先休息或看病！`);
      break;
    }
    if (cur.accounts.cash + cur.accounts.savings < 0) {
      stoppedReason = 'low_funds';
      allNotices.push('现金与储蓄告急，已自动暂停快进，请调整消费或做兼职周转！');
      break;
    }
  }

  // Summarize ledger delta across the simulated days
  const newEntriesCount = cur.ledger.length - startLedgerLen;
  const newEntries = newEntriesCount > 0 ? cur.ledger.slice(0, newEntriesCount) : [];
  let incomeTotal = 0;
  let expenseTotal = 0;
  for (const e of newEntries) {
    if (e.type === 'income' && e.account !== 'housingFund') incomeTotal += e.amount;
    if (e.type === 'expense') expenseTotal += e.amount;
  }

  const SKILL_NAMES: Record<keyof typeof startSkills, string> = {
    cooking: '厨艺',
    repair: '维修',
    resilience: '情绪韧性',
    career: '职场能力',
    finance: '理财规划',
  };
  const skillUps: string[] = [];
  for (const k of Object.keys(startSkills) as (keyof typeof startSkills)[]) {
    if (cur.skills[k].level > startSkills[k]) {
      skillUps.push(`${SKILL_NAMES[k]} Lv.${startSkills[k]} → Lv.${cur.skills[k].level}`);
    }
  }

  return {
    state: cur,
    summary: {
      daysSimulated,
      requestedDays: daysCount,
      stoppedReason,
      incomeTotal: roundMoney(incomeTotal),
      expenseTotal: roundMoney(expenseTotal),
      skillUps,
      notices: allNotices.slice(-12),
    },
  };
}

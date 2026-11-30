import { CityConfig, GameState } from './types';
import { advanceCalendar, formatDateLabel, isWorkday, rollCityWeather } from './clock';
import { applyTransaction, calculateMonthlyPayroll, roundMoney, settleAnnualTax } from './economy';
import { applyStatsDelta } from './actions';
import { rollDailyEvent } from './events';

export interface DaySettlementSummary {
  state: GameState;
  notices: string[];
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
  if (!next.lease) {
    sleepDelta -= 6; // youth hostel/temporary stay is noisier
  } else {
    sleepDelta += next.lease.comfortBonus;
    const hasNoiseDefect =
      next.lease.discoveredDefectIds.some((id) => id.includes('noise')) &&
      !next.lease.repairedDefectIds.some((id) => id.includes('noise'));
    if (hasNoiseDefect) sleepDelta -= 8;
  }

  // Winter cold protection check
  const isCold = rolledWeather.temperature <= 6;
  const hasQuilt = next.packedItems.includes('thick_quilt') || next.lease?.furnitureIds.includes('ac');
  if (isCold && !hasQuilt) {
    sleepDelta -= 10;
    notices.push('气温骤降，没有厚被子或空调，夜里睡得有点冷。');
  }

  const sleepQuality = Math.max(25, Math.min(100, next.stats.sleepQuality + sleepDelta));
  const energyRecovery = Math.round(45 + sleepQuality * 0.42);
  const healthDrift =
    (next.stats.hunger < 25 ? -5 : next.stats.hunger > 60 ? +2 : 0) +
    (sleepQuality < 45 ? -4 : +2);

  next.stats = applyStatsDelta(next.stats, {
    sleepQuality: sleepQuality - next.stats.sleepQuality,
    energy: energyRecovery,
    health: healthDrift,
    hunger: -22,
    hygiene: -12,
    stress: next.lease ? -4 : +2,
  });

  // 2. Daily commute expense ONLY on workdays when employed
  if (next.job && isWorkday(state.weekdayIndex, next.job.scheduleType, state.day)) {
    const commuteDaily = next.lease
      ? Math.max(4, Math.round(next.lease.commuteMinutes / 7))
      : city.commuteTicketBase;
    const tx = applyTransaction(next.accounts, next.ledger, ctx, {
      account: 'cash',
      type: 'expense',
      category: 'commute',
      amount: commuteDaily,
      title: '每日通勤交通费',
    });
    next.accounts = tx.accounts;
    next.ledger = tx.ledger;
  }

  // Temporary youth hostel / daily inn fee when no lease is signed
  if (!next.lease) {
    const hostelCost = Math.round(city.rentRange[0] / 25);
    const tx = applyTransaction(next.accounts, next.ledger, ctx, {
      account: 'cash',
      type: 'expense',
      category: 'rent',
      amount: hostelCost,
      title: '青旅/短租日结房费',
      note: '早日租到稳定房子会更划算哦',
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
      // Utility bill + monthly rent
      const elecUsage = 95 + (rolledWeather.temperature >= 30 || rolledWeather.temperature <= 5 ? 60 : 0);
      const utilCost = Math.round(elecUsage * next.lease.elecRate + 6 * next.lease.waterRate + 60);
      const totalDue = roundMoney(next.lease.monthlyRent + utilCost);
      const rentTx = applyTransaction(next.accounts, next.ledger, ctx, {
        account: 'cash',
        type: 'expense',
        category: 'rent',
        amount: next.lease.monthlyRent,
        title: `续交月租（${next.lease.houseTitle}）`,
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
      notices.push(`已自动缴纳本月房租 ¥${next.lease.monthlyRent} 及水电网 ¥${utilCost}（共 ¥${totalDue}）。`);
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

  // Default next day's daytime slots if employed on a workday
  const tomorrowWorkday =
    next.job !== null && isWorkday(next.weekdayIndex, next.job.scheduleType, next.day);
  next.dayPlan = {
    morning: tomorrowWorkday ? 'work_focus' : null,
    afternoon: tomorrowWorkday ? 'work_focus' : null,
    evening: null,
    lateNight: null,
  };

  // Roll conditional daily event
  const rolledEvt = rollDailyEvent(next);
  next.pendingEvent = rolledEvt.event;
  next.rngState = rolledEvt.nextRngState;

  return { state: next, notices };
}

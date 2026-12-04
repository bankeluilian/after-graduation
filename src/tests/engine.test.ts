import { describe, expect, it } from 'vitest';
import { CITIES } from '../content/cities';
import { HOUSE_LISTINGS } from '../content/houses';
import { JOB_LISTINGS } from '../content/jobs';
import { PACKING_CATALOG, PACKING_ITEMS } from '../content/items';
import { createInitialGameState } from '../store/gameStore';
import {
  applyTransaction,
  calculateMonthlyPayroll,
  computeTotalNetWorth,
  repayCreditCard,
  settleAnnualTax,
  summarizeMonthLedger,
} from '../engine/economy';
import {
  LIFESTYLE_UPGRADES,
  PROPERTY_CATALOG,
  TRAVEL_PACKAGES,
  VEHICLE_CATALOG,
} from '../content/wealth';
import {
  bookTravelPackage,
  buyInvestment,
  buyLifestyleUpgrade,
  getCityPropertyQuote,
  prepayMortgage,
  purchaseProperty,
  purchaseVehicle,
  redeemInvestment,
} from '../engine/wealth';
import {
  autoPackRemaining,
  calculatePackingSummary,
  canPlaceItem,
  placeOrMoveItem,
  SUITCASE_COLS,
  SUITCASE_ROWS,
} from '../engine/packing';
import {
  getDefectRepairQuote,
  getRoomComfortTier,
  inspectHouseSpot,
  MAX_INSPECTION_PROBES,
  negotiateLeaseOffer,
  repairLeasedDefect,
  signLeaseContract,
} from '../engine/housing';
import {
  createActiveJob,
  evaluateInterviewPerformance,
  evaluatePromotionRequest,
  evaluateResumeMatch,
  negotiateJobOffer,
  resolveLaborDispute,
} from '../engine/employment';
import { rollDailyEvent } from '../engine/events';
import { LIFE_QUESTS } from '../content/quests';
import { useGameStore } from '../store/gameStore';
import { canScheduleActionInSlot, executeSlotAction } from '../engine/actions';
import { resolvePlanForDay, runBatchDays, settleEndOfDay } from '../engine/settlement';
import { advanceCalendar, getWeeklyCityTrend, rollCityWeather } from '../engine/clock';

describe('After Graduation Deterministic Simulation Engine', () => {
  it('enforces exact accounting identity: closing = opening + income - expense', () => {
    const state = createInitialGameState(12345);
    const opening = state.accounts.cash;
    const ctx = { day: 1, year: 1, month: 7, dayOfMonth: 1 };

    const t1 = applyTransaction(state.accounts, state.ledger, ctx, {
      type: 'income',
      category: 'part_time',
      amount: 320.5,
      title: '家教兼职',
    });
    const t2 = applyTransaction(t1.accounts, t1.ledger, ctx, {
      type: 'expense',
      category: 'food',
      amount: 45.25,
      title: '晚餐买菜',
    });

    expect(t2.accounts.cash).toBe(opening + 320.5 - 45.25);
    expect(t2.ledger[0].balanceAfter).toBe(t2.accounts.cash);

    const summary = summarizeMonthLedger(t2.ledger, 1, 7);
    expect(summary.totalExpense).toBe(45.25);
  });

  it('computes payroll, social insurance, housing fund, and March annual tax settlement accurately', () => {
    const city = CITIES.hangzhou;
    let tax = {
      year: 1,
      cumulativeGross: 0,
      cumulativeSocial: 0,
      cumulativeSpecialDeduction: 0,
      cumulativeTaxPaid: 0,
      settledYears: [] as number[],
    };

    const res = calculateMonthlyPayroll({
      baseSalary: 10000,
      mealSubsidy: 500,
      performance: 90,
      hasSocialInsurance: true,
      housingFundRate: 0.12,
      city,
      hasActiveLease: true,
      taxRecord: tax,
      monthsWorkedThisYear: 1,
    });

    expect(res.breakdown.grossSalary).toBe(10800);
    expect(res.breakdown.personalSocial).toBeCloseTo(1134, 2);
    expect(res.breakdown.personalHousingFund).toBeCloseTo(1296, 2);
    expect(res.breakdown.employerHousingFund).toBeCloseTo(1296, 2);
    expect(res.breakdown.totalHousingFundAdded).toBeCloseTo(2592, 2);
    expect(res.breakdown.netCashPay).toBeCloseTo(
      10800 + 500 - 1134 - 1296 - res.breakdown.incomeTaxWithheld,
      2
    );

    const settlement = settleAnnualTax(res.nextTaxRecord, 1);
    expect(settlement.taxPaid).toBe(res.breakdown.incomeTaxWithheld);
    expect(settlement.refundOrOwe).toBe(0);
  });

  it('handles credit repayment accurately without negative debt', () => {
    const state = createInitialGameState(99);
    const ctx = { day: 2, year: 1, month: 7, dayOfMonth: 2 };
    const debtTx = applyTransaction(state.accounts, state.ledger, ctx, {
      account: 'credit',
      type: 'expense',
      category: 'shopping',
      amount: 500,
      title: '分期购置桌椅',
    });
    expect(debtTx.accounts.creditDebt).toBe(500);

    const repay = repayCreditCard(debtTx.accounts, debtTx.ledger, ctx, 650);
    expect(repay.paid).toBe(500);
    expect(repay.accounts.creditDebt).toBe(0);
    expect(repay.accounts.cash).toBe(state.accounts.cash - 500);
  });

  it('validates 6x8 packing grid boundaries, collisions, rotations, and leftover checkout', () => {
    expect(SUITCASE_COLS).toBe(8);
    expect(SUITCASE_ROWS).toBe(6);

    const p1 = placeOrMoveItem([], PACKING_CATALOG, 'laptop', 0, 0, false);
    expect(p1.placed).toBe(true);

    // Overlapping placement fails
    const overlap = placeOrMoveItem(p1.placements, PACKING_CATALOG, 'books', 1, 1, false);
    expect(overlap.placed).toBe(false);

    // Out-of-bounds fails
    expect(canPlaceItem(p1.placements, PACKING_CATALOG, 'thick_quilt', 6, 4, false)).toBe(false);

    // Auto-pack fills greedily without overlaps
    const auto = autoPackRemaining(p1.placements, PACKING_ITEMS, PACKING_CATALOG);
    expect(auto.length).toBeGreaterThanOrEqual(5);

    const summary = calculatePackingSummary(
      auto,
      { thick_quilt: 'ship', fan: 'sell' },
      PACKING_ITEMS,
      PACKING_CATALOG
    );
    expect(summary.cellsUsed).toBeLessThanOrEqual(48);
  });

  it('limits house viewing probes to 5 and applies defect-backed rent negotiation & separate deposit', () => {
    const house = HOUSE_LISTINGS.find((h) => h.id === 'hz_yunqi_studio')!;
    let probed: ('墙壁' | '窗户' | '水龙头' | '电表' | '家具' | '厨房' | '卫生间' | '门锁' | '网络信号' | '楼道')[] = [];
    const discoveredIds: string[] = [];

    for (const spot of ['墙壁', '电表', '窗户', '厨房', '卫生间', '门锁'] as const) {
      const res = inspectHouseSpot(house, spot, probed);
      probed = res.probedSpots;
      res.newlyDiscovered.forEach((d) => discoveredIds.push(d.id));
    }

    expect(probed.length).toBe(MAX_INSPECTION_PROBES);
    expect(discoveredIds).toContain('hz1_seepage');
    expect(discoveredIds).toContain('hz1_elec');

    const neg = negotiateLeaseOffer({
      house,
      selectedDefectIds: discoveredIds,
      demandRepair: false,
      careerSkillLevel: 2,
      landlordAffinity: 20,
    });
    expect(neg.accepted).toBe(true);
    expect(neg.finalRent).toBeLessThan(house.baseRent);
    expect(neg.finalRent).toBeGreaterThanOrEqual(house.landlordMinRent);

    const state = createInitialGameState(42);
    const signed = signLeaseContract({
      house,
      agreedRent: neg.finalRent,
      discoveredDefectIds: discoveredIds,
      repairedDefectIds: [],
      accounts: state.accounts,
      ledger: state.ledger,
      ctx: { day: 1, year: 1, month: 7, dayOfMonth: 1 },
      existingLease: null,
    });
    expect(signed.ok).toBe(true);
    expect(signed.accounts.housingDeposit).toBe(neg.finalRent * house.depositMonths);
    expect(signed.accounts.cash).toBe(state.accounts.cash - neg.finalRent * (house.depositMonths + 1));
  });

  it('evaluates resume, HR interview cards, salary negotiation, and labor arbitration with evidence', () => {
    const state = createInitialGameState(7);
    const job = JOB_LISTINGS.find((j) => j.id === 'hz_game_designer')!;
    const resume = evaluateResumeMatch(job, state.character, state.skills);
    expect(resume.passedScreening).toBe(true);

    const answers: Record<string, string> = {};
    for (const q of job.interviewQuestions) {
      answers[q.id] = q.options[0].id;
    }
    const interview = evaluateInterviewPerformance({
      job,
      selectedOptionIds: answers,
      resumeScore: resume.matchScore,
      skills: state.skills,
    });
    expect(interview.passed).toBe(true);
    expect(interview.offeredSalary).toBeGreaterThanOrEqual(job.salaryRange[0]);

    const neg = negotiateJobOffer({
      offeredSalary: interview.offeredSalary,
      maxNegotiableSalary: interview.maxNegotiableSalary,
      requestedSalary: interview.maxNegotiableSalary,
    });
    expect(neg.accepted).toBe(true);

    const activeJob = createActiveJob(job, neg.finalSalary, 1);
    activeJob.overtimeCount = 6;
    activeJob.evidenceCollected = ['电子劳动合同', '考勤打卡截图', '加班审批记录'];
    const arb = resolveLaborDispute(activeJob, '仲裁');
    expect(arb.success).toBe(true);
    expect(arb.compensation).toBeGreaterThan(0);
  });

  it('blocks daytime non-work actions on workdays and settles days reproducibly', () => {
    const s1 = createInitialGameState(2026);
    const s2 = createInitialGameState(2026);
    const job = JOB_LISTINGS[0];
    s1.job = createActiveJob(job, 9000, 1);
    s2.job = createActiveJob(job, 9000, 1);

    // Day 1 is Monday (weekdayIndex = 0) -> browse_houses blocked during morning
    const chk = canScheduleActionInSlot(s1, 'morning', 'browse_houses');
    expect(chk.allowed).toBe(false);

    // Work in morning & evening cook
    const stepA = executeSlotAction(s1, 'morning', 'work_focus', CITIES.hangzhou);
    const stepB = executeSlotAction(stepA.state, 'evening', 'cook_meal', CITIES.hangzhou);
    const settled1 = settleEndOfDay(stepB.state, CITIES.hangzhou);

    const stepA2 = executeSlotAction(s2, 'morning', 'work_focus', CITIES.hangzhou);
    const stepB2 = executeSlotAction(stepA2.state, 'evening', 'cook_meal', CITIES.hangzhou);
    const settled2 = settleEndOfDay(stepB2.state, CITIES.hangzhou);

    expect(settled1.state.day).toBe(2);
    expect(settled1.state.weather).toBe(settled2.state.weather);
    expect(settled1.state.accounts.cash).toBe(settled2.state.accounts.cash);

    const w1 = rollCityWeather(999, CITIES.shenzhen, 8);
    const w2 = rollCityWeather(999, CITIES.shenzhen, 8);
    expect(w1).toEqual(w2);

    const nextCal = advanceCalendar(1, 12, 31, 6);
    expect(nextCal).toEqual({ year: 2, month: 1, dayOfMonth: 1, weekdayIndex: 0 });
  });

  it('does not charge commute fee on weekend rest days and logs savings auto-transfer cleanly', () => {
    const state = createInitialGameState(777);
    const job = JOB_LISTINGS.find((j) => j.scheduleType === '双休')!;
    state.job = createActiveJob(job, 10000, 1);
    // Put Saturday (weekdayIndex = 5)
    state.weekdayIndex = 5;
    state.day = 6;
    state.dayOfMonth = 6;
    state.accounts.cash = 100;
    state.accounts.savings = 500;

    // Test savings fallback transfer ledger entry
    const spend = applyTransaction(state.accounts, state.ledger, { day: 6, year: 1, month: 7, dayOfMonth: 6 }, {
      account: 'cash',
      type: 'expense',
      category: 'shopping',
      amount: 250,
      title: '购买家具',
    });
    expect(spend.accounts.cash).toBe(0);
    expect(spend.accounts.savings).toBe(350);
    expect(spend.ledger[1].title).toBe('储蓄自动划转补足现金');
    expect(spend.ledger[1].amount).toBe(150);

    // Test weekend commute exemption
    state.accounts.cash = 5000;
    state.lease = {
      houseId: 'hz_yunqi_studio',
      houseTitle: '测试房',
      houseType: '整租一居',
      district: '云栖路',
      monthlyRent: 2000,
      depositPaid: 2000,
      elecRate: 1.5,
      waterRate: 5,
      commuteMinutes: 28,
      petsAllowed: true,
      canCook: true,
      startDay: 1,
      daysUntilDue: 25,
      discoveredDefectIds: [],
      repairedDefectIds: [],
      landlordId: 'landlady',
      comfortBonus: 3,
      furnitureIds: [],
    };
    const satSettled = settleEndOfDay(state, CITIES.hangzhou);
    expect(satSettled.state.ledger.some((e) => e.title === '每日通勤交通费')).toBe(false);
  });

  it('archives calendar year tax on Jan 1 and settles previous year cleanly on March 1 across 280-day sim', () => {
    let cur = createInitialGameState(555);
    const job = JOB_LISTINGS[0];
    cur.job = createActiveJob(job, 12000, 1);
    cur.accounts.cash = 20000;
    cur.lease = {
      houseId: 'hz_yunqi_studio',
      houseTitle: '测试房',
      houseType: '整租一居',
      district: '云栖路',
      monthlyRent: 2000,
      depositPaid: 2000,
      elecRate: 0.6,
      waterRate: 4,
      commuteMinutes: 20,
      petsAllowed: true,
      canCook: true,
      startDay: 1,
      daysUntilDue: 30,
      discoveredDefectIds: [],
      repairedDefectIds: [],
      landlordId: 'landlady',
      comfortBonus: 3,
      furnitureIds: [],
    };

    let sawJanArchive = false;
    let sawMarchSettled = false;
    for (let i = 0; i < 260; i++) {
      cur.pendingEvent = null;
      const settled = settleEndOfDay(cur, CITIES.hangzhou);
      cur = settled.state;
      if (cur.month === 1 && cur.dayOfMonth === 1 && cur.tax.previousYearArchive) {
        sawJanArchive = true;
      }
      if (cur.month === 3 && cur.tax.settledYears.includes(1)) {
        sawMarchSettled = true;
      }
    }

    expect(cur.year).toBe(2);
    expect(sawJanArchive).toBe(true);
    expect(sawMarchSettled).toBe(true);
    expect(Number.isFinite(cur.accounts.cash)).toBe(true);
  });

  it('copies yesterday plan, auto-applies routine templates, and runs 7-day/30-day batch fast-forward safely', () => {
    const state = createInitialGameState(8888);
    state.job = createActiveJob(JOB_LISTINGS[0], 10000, 1);
    state.accounts.cash = 8000;
    state.lease = {
      houseId: 'hz_yunqi_studio',
      houseTitle: '测试房',
      houseType: '整租一居',
      district: '云栖路',
      monthlyRent: 2000,
      depositPaid: 2000,
      elecRate: 0.6,
      waterRate: 4,
      commuteMinutes: 20,
      petsAllowed: true,
      canCook: true,
      startDay: 1,
      daysUntilDue: 30,
      discoveredDefectIds: [],
      repairedDefectIds: [],
      landlordId: 'landlady',
      comfortBonus: 3,
      furnitureIds: [],
    };
    state.dayPlan = {
      morning: 'work_focus',
      afternoon: 'work_focus',
      evening: 'cook_meal',
      lateNight: 'sleep_early',
    };

    // Settling 1 day records lastDayPlan and auto-fills tomorrow from template
    const day2 = settleEndOfDay(state, CITIES.hangzhou);
    expect(day2.state.lastDayPlan).toEqual(state.dayPlan);
    expect(day2.state.dayPlan.evening).toBe('cook_meal');
    expect(day2.state.dayPlan.lateNight).toBe('sleep_early');

    // Resolving a rest-day template on a workday safeguards daytime slots to work_focus
    const safeWorkPlan = resolvePlanForDay(day2.state, state.restdayTemplate);
    expect(safeWorkPlan.morning).toBe('work_focus');
    expect(safeWorkPlan.afternoon).toBe('work_focus');

    // Batch run 7 days (may stop early if random event triggers, or complete all 7 days)
    const batch7 = runBatchDays(day2.state, CITIES.hangzhou, 7);
    expect(batch7.summary.daysSimulated).toBeGreaterThanOrEqual(1);
    expect(batch7.summary.daysSimulated).toBeLessThanOrEqual(7);
    expect(batch7.summary.expenseTotal).toBeGreaterThan(0);
    if (batch7.summary.stoppedReason === 'event') {
      expect(batch7.state.pendingEvent).not.toBeNull();
    } else {
      expect(batch7.summary.daysSimulated).toBe(7);
    }
  });

  it('uses distinct relative room scenes across listings and supports DIY defect repairs with skill discount', () => {
    const scenes = new Set(HOUSE_LISTINGS.map((h) => h.sceneImage));
    expect(scenes.has('./assets/scenes/house_village_room.png')).toBe(true);
    expect(scenes.has('./assets/scenes/house_shared_room.png')).toBe(true);
    expect(scenes.has('./assets/scenes/house_youth_apt.png')).toBe(true);
    expect(scenes.has('./assets/scenes/house_old_lane.png')).toBe(true);
    expect(scenes.has('./assets/scenes/house_river_loft.png')).toBe(true);
    for (const h of HOUSE_LISTINGS) {
      expect(h.sceneImage.startsWith('./assets/scenes/')).toBe(true);
    }

    const house = HOUSE_LISTINGS.find((h) => h.id === 'hz_yunqi_studio')!;
    const state = createInitialGameState(2027);
    const signed = signLeaseContract({
      house,
      agreedRent: 2000,
      discoveredDefectIds: [],
      repairedDefectIds: [],
      accounts: state.accounts,
      ledger: state.ledger,
      ctx: { day: 1, year: 1, month: 7, dayOfMonth: 1 },
      existingLease: null,
    });
    expect(signed.ok).toBe(true);

    const elecDefect = house.defects.find((d) => d.spot === '电表')!;
    const windowDefect = house.defects.find((d) => d.spot === '窗户')!;
    expect(getDefectRepairQuote(elecDefect, 3).repairable).toBe(false);

    const quoteLv1 = getDefectRepairQuote(windowDefect, 1);
    const quoteLv2 = getDefectRepairQuote(windowDefect, 2);
    expect(quoteLv2.diyDiscounted).toBe(true);
    expect(quoteLv2.cost).toBeLessThan(quoteLv1.cost);

    const repaired = repairLeasedDefect({
      lease: signed.lease!,
      defect: windowDefect,
      repairSkillLevel: 2,
      accounts: signed.accounts,
      ledger: signed.ledger,
      ctx: { day: 2, year: 1, month: 7, dayOfMonth: 2 },
    });
    expect(repaired.ok).toBe(true);
    expect(repaired.lease.repairedDefectIds).toContain(windowDefect.id);
    expect(repaired.lease.comfortBonus).toBe(signed.lease!.comfortBonus + quoteLv2.comfortGain);
    expect(repaired.accounts.cash).toBe(signed.accounts.cash - quoteLv2.cost);

    const dup = repairLeasedDefect({
      lease: repaired.lease,
      defect: windowDefect,
      repairSkillLevel: 2,
      accounts: repaired.accounts,
      ledger: repaired.ledger,
      ctx: { day: 2, year: 1, month: 7, dayOfMonth: 2 },
    });
    expect(dup.ok).toBe(false);

    expect(getRoomComfortTier(4).label).toBe('简陋落脚');
    expect(getRoomComfortTier(16).label).toBe('梦中情房');
  });

  it('supports buying property with housing fund offset, vehicle upgrade, investments, travel, and lifestyle treats with balanced net worth', () => {
    let s = createInitialGameState(9001);
    s.accounts.cash = 120000;
    s.accounts.housingFund = 15000;

    // Start with a leased apartment & deposit
    const house = HOUSE_LISTINGS.find((h) => h.id === 'hz_yunqi_studio')!;
    const leased = signLeaseContract({
      house,
      agreedRent: 2000,
      discoveredDefectIds: [],
      repairedDefectIds: [],
      accounts: s.accounts,
      ledger: s.ledger,
      ctx: { day: 1, year: 1, month: 7, dayOfMonth: 1 },
      existingLease: null,
    });
    expect(leased.ok).toBe(true);
    s = { ...s, accounts: leased.accounts, ledger: leased.ledger, lease: leased.lease };

    // 1. Buy apartment with 20% down payment + housing fund offset
    const propDef = PROPERTY_CATALOG[0];
    const quote = getCityPropertyQuote(propDef, 'hangzhou', s.accounts.housingFund, 'mortgage');
    expect(quote.housingFundUsed).toBe(15000);
    const nwBeforeBuy = computeTotalNetWorth(s);

    const boughtProp = purchaseProperty({ state: s, def: propDef, mode: 'mortgage' });
    expect(boughtProp.ok).toBe(true);
    s = boughtProp.state;
    expect(s.lease).toBeNull();
    expect(s.ownedProperty?.loanRemaining).toBe(quote.loanTotal);
    expect(s.accounts.housingDeposit).toBe(0);
    expect(s.achievements).toContain('有房一族');
    expect(computeTotalNetWorth(s)).toBe(nwBeforeBuy);

    // Prepay part of mortgage cleanly
    const prepay = prepayMortgage(s, 10000);
    expect(prepay.ok).toBe(true);
    s = prepay.state;
    expect(s.ownedProperty?.loanRemaining).toBe(quote.loanTotal - 10000);
    expect(computeTotalNetWorth(s)).toBe(nwBeforeBuy);

    // 2. Buy scooter; verify SUV fails when cash is short, then succeeds with sufficient savings
    const scooterRes = purchaseVehicle(s, VEHICLE_CATALOG[0]);
    expect(scooterRes.ok).toBe(true);
    s = scooterRes.state;
    expect(purchaseVehicle(s, VEHICLE_CATALOG[2]).ok).toBe(false);
    s.accounts.savings = 160000;
    const suvRes = purchaseVehicle(s, VEHICLE_CATALOG[2]);
    expect(suvRes.ok).toBe(true);
    s = suvRes.state;
    expect(s.ownedVehicle?.id).toBe('veh_suv');
    expect(s.achievements).toContain('有车一族');

    // Homeowner with SUV incurs neither hostel fee nor workday commute fee
    s.job = createActiveJob(JOB_LISTINGS[0], 12000, 1);
    const settled1 = settleEndOfDay(s, CITIES.hangzhou);
    expect(settled1.state.ledger.some((e) => e.title.includes('青旅/短租'))).toBe(false);
    expect(settled1.state.ledger.some((e) => e.title === '每日通勤交通费')).toBe(false);
    s = settled1.state;

    // 3. Invest in ETF + Money fund, tick a day, and redeem
    const inv1 = buyInvestment(s, 'fin_money_fund', 10000);
    expect(inv1.ok).toBe(true);
    s = inv1.state;
    const inv2 = buyInvestment(s, 'fin_index_etf', 10000);
    expect(inv2.ok).toBe(true);
    s = inv2.state;
    const settledMarket = settleEndOfDay(s, CITIES.hangzhou);
    s = settledMarket.state;
    expect(s.investments['fin_money_fund'].currentValue).toBeGreaterThanOrEqual(10000);
    const cashBeforeRedeem = s.accounts.cash;
    const redeemed = redeemInvestment(s, 'fin_money_fund', 1);
    expect(redeemed.ok).toBe(true);
    s = redeemed.state;
    expect(s.investments['fin_money_fund']).toBeUndefined();
    expect(s.accounts.cash).toBeGreaterThan(cashBeforeRedeem);

    // 4. Book self-drive discounted travel + lifestyle filial gift
    const cashBeforeTrip = s.accounts.cash;
    const trip = TRAVEL_PACKAGES[0];
    const booked = bookTravelPackage(s, trip);
    expect(booked.ok).toBe(true);
    s = booked.state;
    expect(s.travelCount).toBe(1);
    expect(s.accounts.cash).toBe(cashBeforeTrip - Math.round(trip.price * 0.85));
    expect(s.album.some((a) => a.category === '旅行')).toBe(true);

    const filial = LIFESTYLE_UPGRADES.find((l) => l.id === 'life_filial_gift')!;
    const upgraded = buyLifestyleUpgrade(s, filial);
    expect(upgraded.ok).toBe(true);
    expect(upgraded.state.achievements).toContain('反哺之家');
  });

  it('supports career promotions, life quests, partner rent-splitting, lucky capsules, year-end bonus, and city relocation', () => {
    // 1. Career promotion check & approval
    const baseJob = createActiveJob(JOB_LISTINGS[0], 10000, 1);
    expect(evaluatePromotionRequest(baseJob, 1, 5).approved).toBe(false); // too soon
    const perfJob = { ...baseJob, performance: 86 };
    const promo = evaluatePromotionRequest(perfJob, 2, 16);
    expect(promo.approved).toBe(true);
    expect(promo.nextJob.monthlySalary).toBeGreaterThan(10000);
    expect(promo.nextJob.title).toContain('资深·');

    // 2. Year-end bonus triggers in late December
    const decState = createInitialGameState(1225);
    decState.month = 12;
    decState.dayOfMonth = 26;
    decState.job = promo.nextJob;
    const yrEnd = rollDailyEvent(decState);
    expect(yrEnd.event?.id).toBe('year_end_bonus');

    // 3. Partner cohabitation 35% monthly rent split + daily capsule limit + city relocation
    const store = useGameStore.getState();
    store.startNewGame();
    const house = HOUSE_LISTINGS.find((h) => h.id === 'hz_yunqi_studio')!;
    useGameStore.setState((prev) => ({
      game: {
        ...prev.game,
        phase: 'playing',
        accounts: { ...prev.game.accounts, cash: 25000 },
        npcs: {
          ...prev.game.npcs,
          roommate_sunny: { ...prev.game.npcs.roommate_sunny, affinity: 80, met: true, stage: '恋人' },
        },
      },
    }));

    expect(useGameStore.getState().signLease(house, 2000, [], []).ok).toBe(true);
    const questFirst = LIFE_QUESTS.find((q) => q.id === 'q_first_lease')!;
    expect(questFirst.isCompleted(useGameStore.getState().game)).toBe(true);
    const qClaim = useGameStore.getState().claimLifeQuest('q_first_lease');
    expect(qClaim.ok).toBe(true);
    expect(useGameStore.getState().claimLifeQuest('q_first_lease').ok).toBe(false);

    expect(useGameStore.getState().invitePartnerCoLive('roommate_sunny').ok).toBe(true);
    // Simulate rent due day with partner cohabitation -> pays 65% of ¥2000 = ¥1300
    let rentState = { ...useGameStore.getState().game };
    rentState.lease = { ...rentState.lease!, daysUntilDue: 1 };
    const settledRent = settleEndOfDay(rentState, CITIES.hangzhou);
    const rentEntry = settledRent.state.ledger.find((e) => e.category === 'rent');
    expect(rentEntry?.amount).toBe(1300);

    // 3 capsules allowed per day, 4th blocked
    for (let i = 0; i < 3; i++) {
      expect(useGameStore.getState().playCapsuleMachine().ok).toBe(true);
    }
    expect(useGameStore.getState().playCapsuleMachine().ok).toBe(false);

    // Relocate to Shanghai: clears Hangzhou lease, refunds deposit cleanly
    const reloc = useGameStore.getState().relocateToCity('shanghai');
    expect(reloc.ok).toBe(true);
    expect(useGameStore.getState().game.cityId).toBe('shanghai');
    expect(useGameStore.getState().game.lease).toBeNull();
    expect(useGameStore.getState().game.accounts.housingDeposit).toBe(0);
  });

  it('cycles weekly city trends, runs pet care & talent contest, and restores JSON saves cleanly', async () => {
    expect(getWeeklyCityTrend(1).id).toBe('traffic');
    expect(getWeeklyCityTrend(8).id).toBe('discount');
    expect(getWeeklyCityTrend(15).id).toBe('wellness');
    expect(getWeeklyCityTrend(22).id).toBe('market');

    const store = useGameStore.getState();
    store.startNewGame();
    const house = HOUSE_LISTINGS.find((h) => h.id === 'hz_yunqi_studio')!;
    useGameStore.setState((prev) => ({
      game: {
        ...prev.game,
        phase: 'playing',
        day: 8, // discount week -> furniture 15% off!
        accounts: { ...prev.game.accounts, cash: 10000 },
      },
    }));
    expect(useGameStore.getState().signLease(house, 2000, [], []).ok).toBe(true);

    // Furniture purchase during discount week pays 85% of ¥89 = ¥76
    const cashBeforeFurn = useGameStore.getState().game.accounts.cash;
    expect(useGameStore.getState().buyFurniture('lamp').ok).toBe(true);
    expect(useGameStore.getState().game.accounts.cash).toBe(cashBeforeFurn - Math.round(89 * 0.85));

    // Adopt pet, feed/bath care, and enter daily talent contest once per day
    expect(useGameStore.getState().adoptPet('cat', '汤圆').ok).toBe(true);
    expect(useGameStore.getState().carePet('feed').ok).toBe(true);
    expect(useGameStore.getState().carePet('bath').ok).toBe(true);
    const cashBeforeContest = useGameStore.getState().game.accounts.cash;
    expect(useGameStore.getState().enterPetContest().ok).toBe(true);
    expect(useGameStore.getState().game.accounts.cash).toBeGreaterThan(cashBeforeContest);
    expect(useGameStore.getState().enterPetContest().ok).toBe(false);

    // JSON save import validation & migration restore
    expect((await useGameStore.getState().importSaveState('not json')).ok).toBe(false);
    const snapshot = JSON.stringify(useGameStore.getState().game);
    useGameStore.getState().startNewGame();
    const restored = await useGameStore.getState().importSaveState(snapshot);
    expect(restored.ok).toBe(true);
    expect(useGameStore.getState().game.pet.name).toBe('汤圆');
    expect(useGameStore.getState().game.phase).toBe('playing');
  });
});

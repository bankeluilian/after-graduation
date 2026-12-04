import {
  CITY_PROPERTY_MULTIPLIERS,
  INVESTMENT_PRODUCTS,
  LifestyleUpgradeDef,
  PropertyDef,
  TravelPackageDef,
  VehicleDef,
} from '../content/wealth';
import { applyTransaction, LedgerContext, roundMoney } from './economy';
import { nextInt } from './rng';
import {
  AccountsState,
  ActiveLease,
  AlbumPhoto,
  CityId,
  GameState,
  InvestmentHolding,
  LedgerEntry,
  OwnedVehicle,
  PropertyOwnership,
} from './types';
import { addSkillXp, applyStatsDelta } from './actions';
import { formatDateLabel, getWeeklyCityTrend } from './clock';

export interface PropertyQuote {
  totalPrice: number;
  downPaymentTarget: number;
  housingFundUsed: number;
  cashNeeded: number;
  loanTotal: number;
  monthlyMortgage: number;
}

export function getCityPropertyQuote(
  def: PropertyDef,
  cityId: CityId,
  housingFundBalance: number,
  mode: 'mortgage' | 'full'
): PropertyQuote {
  const mult = CITY_PROPERTY_MULTIPLIERS[cityId] ?? 1;
  const totalPrice = Math.round((def.basePrice * mult) / 100) * 100;
  const downPaymentTarget = mode === 'full' ? totalPrice : Math.round(totalPrice * 0.2);
  const housingFundUsed = roundMoney(Math.min(Math.max(0, housingFundBalance), downPaymentTarget));
  const cashNeeded = roundMoney(Math.max(0, downPaymentTarget - housingFundUsed));
  const loanTotal = mode === 'full' ? 0 : roundMoney(Math.max(0, totalPrice - downPaymentTarget));
  const monthlyMortgage = loanTotal > 0 ? Math.max(300, Math.round(loanTotal * 0.0058)) : 0;

  return {
    totalPrice,
    downPaymentTarget,
    housingFundUsed,
    cashNeeded,
    loanTotal,
    monthlyMortgage,
  };
}

export function purchaseProperty(params: {
  state: GameState;
  def: PropertyDef;
  mode: 'mortgage' | 'full';
}): { ok: boolean; reason?: string; state: GameState; message?: string } {
  const { state, def, mode } = params;
  if (state.ownedProperty?.id === def.id) {
    return { ok: false, reason: `你已经入主「${def.title}」，可以看看更宽敞的改善房型～`, state };
  }

  const quote = getCityPropertyQuote(def, state.cityId, state.accounts.housingFund, mode);
  const ctx: LedgerContext = {
    day: state.day,
    year: state.year,
    month: state.month,
    dayOfMonth: state.dayOfMonth,
  };

  // If upgrading from a smaller owned property, realize net sale proceeds first
  let workingAcc: AccountsState = { ...state.accounts };
  let workingLedger: LedgerEntry[] = [...state.ledger];
  const carriedFurniture: string[] = [
    ...(state.lease?.furnitureIds ?? []),
    ...(state.ownedProperty?.furnitureIds ?? []),
  ];

  if (state.ownedProperty) {
    const oldProp = state.ownedProperty;
    const netSaleProceeds = roundMoney(Math.max(0, oldProp.marketValue - oldProp.loanRemaining));
    workingAcc.assetsValue = Math.max(0, roundMoney(workingAcc.assetsValue - oldProp.marketValue));
    if (netSaleProceeds > 0) {
      const saleTx = applyTransaction(workingAcc, workingLedger, ctx, {
        account: 'cash',
        type: 'income',
        category: 'property_income',
        amount: netSaleProceeds,
        title: `置换出售旧居（${oldProp.title}）`,
        note: oldProp.loanRemaining > 0 ? `已结清余贷 ¥${oldProp.loanRemaining}` : '全款产权变现',
      });
      workingAcc = saleTx.accounts;
      workingLedger = saleTx.ledger;
    }
  }

  // If moving out from a rental lease, refund old deposit cleanly
  if (state.lease && state.lease.depositPaid > 0) {
    const refund = state.lease.depositPaid;
    workingAcc.housingDeposit = Math.max(0, roundMoney(workingAcc.housingDeposit - refund));
    const refundTx = applyTransaction(workingAcc, workingLedger, ctx, {
      account: 'cash',
      type: 'income',
      category: 'deposit_refund',
      amount: refund,
      title: `退租退还押金（${state.lease.houseTitle}）`,
      note: '乔迁新居！退回原出租屋押金',
    });
    workingAcc = refundTx.accounts;
    workingLedger = refundTx.ledger;
  }

  // Re-evaluate housing fund offset using original housingFund (unchanged above)
  const liquidity = roundMoney(workingAcc.cash + workingAcc.savings);
  if (liquidity < quote.cashNeeded) {
    return {
      ok: false,
      reason: `资金不足：扣除公积金 ¥${quote.housingFundUsed.toLocaleString()} 后仍需现金/储蓄 ¥${quote.cashNeeded.toLocaleString()}（当前可用 ¥${liquidity.toLocaleString()}）。`,
      state,
    };
  }

  if (quote.housingFundUsed > 0) {
    workingAcc.housingFund = roundMoney(workingAcc.housingFund - quote.housingFundUsed);
    const hfEntry: LedgerEntry = {
      id: `tx_${ctx.day}_${workingLedger.length + 1}_hfdown`,
      day: ctx.day,
      year: ctx.year,
      month: ctx.month,
      dayOfMonth: ctx.dayOfMonth,
      account: 'housingFund',
      type: 'expense',
      category: 'asset_purchase',
      amount: quote.housingFundUsed,
      balanceAfter: workingAcc.housingFund,
      title: `公积金直付购房${mode === 'full' ? '款' : '首付'}（${def.title}）`,
    };
    workingLedger = [hfEntry, ...workingLedger];
  }

  if (quote.cashNeeded > 0) {
    const payTx = applyTransaction(workingAcc, workingLedger, ctx, {
      account: 'cash',
      type: 'expense',
      category: 'asset_purchase',
      amount: quote.cashNeeded,
      title: `${mode === 'full' ? '全款买房' : '购房首付'}：${def.title}`,
      note: quote.loanTotal > 0 ? `余款按揭 ¥${quote.loanTotal.toLocaleString()}（月供 ¥${quote.monthlyMortgage}）` : '全款落户红本在手',
      allowCreditFallback: false,
    });
    workingAcc = payTx.accounts;
    workingLedger = payTx.ledger;
  }

  workingAcc.assetsValue = roundMoney(workingAcc.assetsValue + quote.totalPrice);

  const uniqueFurn = [...new Set(carriedFurniture)];
  const furnComfort = uniqueFurn.length * 2;
  const smartHomeBonus = state.purchasedLifestyleIds.includes('life_smart_home') ? 6 : 0;

  const newProp: PropertyOwnership = {
    id: def.id,
    cityId: state.cityId,
    title: def.title,
    tierName: def.tierName,
    area: def.area,
    totalPrice: quote.totalPrice,
    downPaymentPaid: quote.downPaymentTarget,
    loanTotal: quote.loanTotal,
    loanRemaining: quote.loanTotal,
    monthlyMortgage: quote.monthlyMortgage,
    monthlyPropertyFee: def.monthlyPropertyFee,
    purchasedDay: state.day,
    comfortBonus: def.comfortBonus + furnComfort + smartHomeBonus,
    marketValue: quote.totalPrice,
    furnitureIds: uniqueFurn,
    sceneImage: def.sceneImage,
  };

  const nextAchievements = state.achievements.includes('有房一族')
    ? state.achievements
    : [...state.achievements, '有房一族'];

  const photoId = `milestone_buy_${def.id}`;
  const nextAlbum: AlbumPhoto[] = state.album.some((a) => a.id === photoId)
    ? state.album
    : [
        {
          id: photoId,
          day: state.day,
          dateLabel: formatDateLabel(state.year, state.month, state.dayOfMonth, state.weekdayIndex),
          title: `喜提红本：${def.title}`,
          caption: `告别交房租的日子！在城市点亮了一盏真正永远属于自己的灯。`,
          category: '置业',
          image: def.sceneImage,
        },
        ...state.album,
      ];

  const nextState: GameState = {
    ...state,
    accounts: workingAcc,
    ledger: workingLedger,
    lease: null as ActiveLease | null,
    ownedProperty: newProp,
    stats: applyStatsDelta(state.stats, { mood: +28, stress: -22, sleepQuality: +12 }),
    achievements: nextAchievements,
    album: nextAlbum,
  };

  const msg = `恭喜乔迁新居「${def.title}」！总价 ¥${quote.totalPrice.toLocaleString()}，从此告别交房租！`;
  return { ok: true, state: nextState, message: msg };
}

export function prepayMortgage(
  state: GameState,
  amount: number
): { ok: boolean; reason?: string; state: GameState; message?: string } {
  const prop = state.ownedProperty;
  if (!prop || prop.loanRemaining <= 0) {
    return { ok: false, reason: '当前没有未结清的住房贷款啦～', state };
  }
  const payAmt = roundMoney(Math.min(Math.max(0, amount), prop.loanRemaining));
  if (payAmt <= 0) return { ok: false, reason: '请输入有效的提前还款金额', state };

  const liquidity = roundMoney(state.accounts.cash + state.accounts.savings);
  if (liquidity < payAmt) {
    return { ok: false, reason: `资金不足，提前还贷需 ¥${payAmt.toLocaleString()}。`, state };
  }

  const ctx: LedgerContext = {
    day: state.day,
    year: state.year,
    month: state.month,
    dayOfMonth: state.dayOfMonth,
  };
  const tx = applyTransaction(state.accounts, state.ledger, ctx, {
    account: 'cash',
    type: 'expense',
    category: 'loan',
    amount: payAmt,
    title: `提前偿还房贷本金（${prop.title}）`,
    allowCreditFallback: false,
  });

  const nextRemaining = Math.max(0, roundMoney(prop.loanRemaining - payAmt));
  const nextMonthly =
    nextRemaining <= 0 ? 0 : Math.max(200, Math.round(nextRemaining * 0.0058));

  const nextState: GameState = {
    ...state,
    accounts: tx.accounts,
    ledger: tx.ledger,
    ownedProperty: {
      ...prop,
      loanRemaining: nextRemaining,
      monthlyMortgage: nextMonthly,
    },
    stats: applyStatsDelta(state.stats, { mood: +10, stress: -10 }),
  };

  const msg =
    nextRemaining <= 0
      ? `房贷已全部提前结清！从此无债一身轻！`
      : `已提前偿还房贷 ¥${payAmt.toLocaleString()}，剩余本金 ¥${nextRemaining.toLocaleString()}（月供降至 ¥${nextMonthly}）。`;
  return { ok: true, state: nextState, message: msg };
}

export function purchaseVehicle(
  state: GameState,
  def: VehicleDef
): { ok: boolean; reason?: string; state: GameState; message?: string } {
  if (state.ownedVehicle?.id === def.id) {
    return { ok: false, reason: `车库里已经停着「${def.name}」啦～`, state };
  }

  const tradeInValue = state.ownedVehicle
    ? Math.round(state.ownedVehicle.marketValue * 0.75)
    : 0;
  const netOutlay = Math.max(0, roundMoney(def.price - tradeInValue));
  const liquidity = roundMoney(state.accounts.cash + state.accounts.savings);
  if (liquidity < netOutlay) {
    return {
      ok: false,
      reason: `资金不足：购入「${def.name}」${tradeInValue > 0 ? `（折抵旧车 ¥${tradeInValue.toLocaleString()} 后）` : ''}需 ¥${netOutlay.toLocaleString()}。`,
      state,
    };
  }

  const ctx: LedgerContext = {
    day: state.day,
    year: state.year,
    month: state.month,
    dayOfMonth: state.dayOfMonth,
  };
  let nextAcc = { ...state.accounts };
  let nextLedger = [...state.ledger];

  if (state.ownedVehicle) {
    nextAcc.assetsValue = Math.max(0, roundMoney(nextAcc.assetsValue - state.ownedVehicle.marketValue));
  }

  if (netOutlay > 0) {
    const tx = applyTransaction(nextAcc, nextLedger, ctx, {
      account: 'cash',
      type: 'expense',
      category: 'asset_purchase',
      amount: netOutlay,
      title: `${state.ownedVehicle ? '置换升级座驾' : '购置新车'}：${def.name}`,
      note: tradeInValue > 0 ? `旧车抵扣 ¥${tradeInValue.toLocaleString()}` : def.tierName,
      allowCreditFallback: false,
    });
    nextAcc = tx.accounts;
    nextLedger = tx.ledger;
  }

  const newMarketVal = Math.round(def.price * 0.85);
  nextAcc.assetsValue = roundMoney(nextAcc.assetsValue + newMarketVal);

  const ownedVehicle: OwnedVehicle = {
    id: def.id,
    name: def.name,
    tierName: def.tierName,
    price: def.price,
    marketValue: newMarketVal,
    monthlyUpkeep: def.monthlyUpkeep,
    commuteDiscount: def.commuteDiscount,
    moodBonus: def.moodBonus,
    purchasedDay: state.day,
    description: def.description,
    sceneImage: def.sceneImage,
  };

  const nextAchievements = state.achievements.includes('有车一族')
    ? state.achievements
    : [...state.achievements, '有车一族'];

  const photoId = `milestone_car_${def.id}`;
  const nextAlbum: AlbumPhoto[] =
    def.price >= 50000 && !state.album.some((a) => a.id === photoId)
      ? [
          {
            id: photoId,
            day: state.day,
            dateLabel: formatDateLabel(state.year, state.month, state.dayOfMonth, state.weekdayIndex),
            title: `提车大吉：${def.name}`,
            caption: `手握方向盘的一刻，整座城市的风和周末都向你敞开！`,
            category: '生活',
            image: def.sceneImage,
          },
          ...state.album,
        ]
      : state.album;

  const nextState: GameState = {
    ...state,
    accounts: nextAcc,
    ledger: nextLedger,
    ownedVehicle,
    stats: applyStatsDelta(state.stats, { mood: +18, stress: -12 }),
    achievements: nextAchievements,
    album: nextAlbum,
  };

  return {
    ok: true,
    state: nextState,
    message: `喜提「${def.name}」！${def.perkSummary}`,
  };
}

export function buyInvestment(
  state: GameState,
  productId: string,
  rawAmount: number
): { ok: boolean; reason?: string; state: GameState; message?: string } {
  const product = INVESTMENT_PRODUCTS.find((p) => p.id === productId);
  if (!product) return { ok: false, reason: '未找到该金融产品', state };

  const amount = roundMoney(Math.max(0, rawAmount));
  if (amount < product.minAmount) {
    return {
      ok: false,
      reason: `「${product.name}」最低起投金额为 ¥${product.minAmount.toLocaleString()}。`,
      state,
    };
  }
  const liquidity = roundMoney(state.accounts.cash + state.accounts.savings);
  if (liquidity < amount) {
    return { ok: false, reason: `可用现金与储蓄不足 ¥${amount.toLocaleString()}。`, state };
  }

  const ctx: LedgerContext = {
    day: state.day,
    year: state.year,
    month: state.month,
    dayOfMonth: state.dayOfMonth,
  };
  const tx = applyTransaction(state.accounts, state.ledger, ctx, {
    account: 'cash',
    type: 'expense',
    category: 'investment',
    amount,
    title: `申购理财：${product.name}`,
    note: product.expectedAnnualPct,
    allowCreditFallback: false,
  });

  const existing = state.investments[product.id];
  const updatedHolding: InvestmentHolding = existing
    ? {
        ...existing,
        principal: roundMoney(existing.principal + amount),
        currentValue: roundMoney(existing.currentValue + amount),
      }
    : {
        productId: product.id,
        name: product.name,
        risk: product.risk,
        principal: amount,
        currentValue: amount,
        cumulativeProfit: 0,
        lastDailyPct: 0,
      };

  const xpRes = addSkillXp(state.skills, 'finance', 8);
  const nextAchievements = state.achievements.includes('理财起步')
    ? state.achievements
    : [...state.achievements, '理财起步'];

  const nextState: GameState = {
    ...state,
    accounts: tx.accounts,
    ledger: tx.ledger,
    investments: {
      ...state.investments,
      [product.id]: updatedHolding,
    },
    skills: xpRes.skills,
    achievements: nextAchievements,
  };

  return {
    ok: true,
    state: nextState,
    message: `成功申购「${product.name}」¥${amount.toLocaleString()}，每日收盘结算收益！`,
  };
}

export function redeemInvestment(
  state: GameState,
  productId: string,
  ratio: number
): { ok: boolean; reason?: string; state: GameState; message?: string } {
  const holding = state.investments[productId];
  if (!holding || holding.currentValue <= 0) {
    return { ok: false, reason: '当前没有持仓该产品哦～', state };
  }
  const safeRatio = Math.max(0.05, Math.min(1, ratio));
  const redeemAmount =
    safeRatio >= 0.999 ? roundMoney(holding.currentValue) : roundMoney(holding.currentValue * safeRatio);
  if (redeemAmount <= 0) {
    return { ok: false, reason: '可赎回金额过小', state };
  }

  const ctx: LedgerContext = {
    day: state.day,
    year: state.year,
    month: state.month,
    dayOfMonth: state.dayOfMonth,
  };
  const tx = applyTransaction(state.accounts, state.ledger, ctx, {
    account: 'cash',
    type: 'income',
    category: 'investment_return',
    amount: redeemAmount,
    title: `赎回理财：${holding.name}`,
    note: safeRatio >= 0.999 ? '全部清仓落袋' : `部分赎回 ${Math.round(safeRatio * 100)}%`,
  });

  const nextInvestments = { ...state.investments };
  if (safeRatio >= 0.999 || holding.currentValue - redeemAmount < 1) {
    delete nextInvestments[productId];
  } else {
    const keepRatio = 1 - redeemAmount / holding.currentValue;
    nextInvestments[productId] = {
      ...holding,
      principal: roundMoney(holding.principal * keepRatio),
      currentValue: roundMoney(holding.currentValue - redeemAmount),
    };
  }

  return {
    ok: true,
    state: {
      ...state,
      accounts: tx.accounts,
      ledger: tx.ledger,
      investments: nextInvestments,
    },
    message: `已赎回「${holding.name}」¥${redeemAmount.toLocaleString()} 至现金账户！`,
  };
}

export function bookTravelPackage(
  state: GameState,
  pkg: TravelPackageDef
): { ok: boolean; reason?: string; state: GameState; message?: string } {
  const hasRoadTripCar = Boolean(
    pkg.selfDriveDiscountable &&
      state.ownedVehicle &&
      (state.ownedVehicle.id === 'veh_suv' || state.ownedVehicle.id === 'veh_coupe')
  );
  const finalPrice = hasRoadTripCar ? Math.round(pkg.price * 0.85) : pkg.price;

  const liquidity = roundMoney(state.accounts.cash + state.accounts.savings);
  if (liquidity < finalPrice) {
    return {
      ok: false,
      reason: `资金不足：预定「${pkg.title}」需要 ¥${finalPrice.toLocaleString()}。`,
      state,
    };
  }

  const ctx: LedgerContext = {
    day: state.day,
    year: state.year,
    month: state.month,
    dayOfMonth: state.dayOfMonth,
  };
  const tx = applyTransaction(state.accounts, state.ledger, ctx, {
    account: 'cash',
    type: 'expense',
    category: 'travel',
    amount: finalPrice,
    title: `度假旅行：${pkg.destination} · ${pkg.title}`,
    note: hasRoadTripCar ? '含自驾专享 85 折优惠' : pkg.daysLabel,
    allowCreditFallback: false,
  });

  const xpRes = addSkillXp(state.skills, 'resilience', pkg.resilienceXp);
  const nextStats = applyStatsDelta(state.stats, pkg.statsBoost);

  // Boost close friends/partner slightly + pet intimacy if adopted
  const nextNpcs = { ...state.npcs };
  for (const key of Object.keys(nextNpcs)) {
    if (nextNpcs[key].met && nextNpcs[key].affinity >= 40) {
      nextNpcs[key] = {
        ...nextNpcs[key],
        affinity: Math.min(100, nextNpcs[key].affinity + 6),
      };
    }
  }
  const nextPet = state.pet.adopted
    ? {
        ...state.pet,
        mood: Math.min(100, state.pet.mood + 20),
        intimacy: Math.min(100, state.pet.intimacy + 10),
      }
    : state.pet;

  let nextAchievements = [...state.achievements];
  if (!nextAchievements.includes('说走就走')) {
    nextAchievements.push('说走就走');
  }
  if (pkg.unlocksWorldAchievement && !nextAchievements.includes('环游世界')) {
    nextAchievements.push('环游世界');
  }

  const albumId = `travel_${pkg.id}_${state.travelCount + 1}`;
  const nextAlbum: AlbumPhoto[] = [
    {
      id: albumId,
      day: state.day,
      dateLabel: formatDateLabel(state.year, state.month, state.dayOfMonth, state.weekdayIndex),
      title: `旅途记忆 · ${pkg.destination}`,
      caption: `${pkg.title}（${hasRoadTripCar ? '自驾漫游 85 折' : pkg.daysLabel}）：暂时忘掉KPI，去看山看海看世界！`,
      category: '旅行',
      image: pkg.sceneImage,
    },
    ...state.album,
  ];

  const nextState: GameState = {
    ...state,
    accounts: tx.accounts,
    ledger: tx.ledger,
    stats: nextStats,
    skills: xpRes.skills,
    npcs: nextNpcs,
    pet: nextPet,
    album: nextAlbum,
    achievements: nextAchievements,
    travelCount: state.travelCount + 1,
  };

  return {
    ok: true,
    state: nextState,
    message: `出发去了「${pkg.destination}」（花费 ¥${finalPrice.toLocaleString()}），身心焕然一新并收录了相册明信片！`,
  };
}

export function buyLifestyleUpgrade(
  state: GameState,
  item: LifestyleUpgradeDef
): { ok: boolean; reason?: string; state: GameState; message?: string } {
  if (state.purchasedLifestyleIds.includes(item.id)) {
    return { ok: false, reason: `你已经享受过「${item.title}」啦！`, state };
  }
  const liquidity = roundMoney(state.accounts.cash + state.accounts.savings);
  if (liquidity < item.price) {
    return { ok: false, reason: `资金不足：购置「${item.title}」需要 ¥${item.price.toLocaleString()}。`, state };
  }

  const ctx: LedgerContext = {
    day: state.day,
    year: state.year,
    month: state.month,
    dayOfMonth: state.dayOfMonth,
  };
  const tx = applyTransaction(state.accounts, state.ledger, ctx, {
    account: 'cash',
    type: 'expense',
    category: 'shopping',
    amount: item.price,
    title: `品质升级：${item.title}`,
    allowCreditFallback: false,
  });

  let nextAcc = tx.accounts;
  let nextStats = { ...state.stats };
  let nextSkills = { ...state.skills };
  let nextAchievements = [...state.achievements];
  let nextAlbum = [...state.album];
  let nextProperty = state.ownedProperty;
  let nextLease = state.lease;

  if (item.id === 'life_spa_card') {
    nextStats = applyStatsDelta(nextStats, { health: +20, stress: -25, mood: +16, energy: +15 });
  } else if (item.id === 'life_filial_gift') {
    nextStats = applyStatsDelta(nextStats, { mood: +32, stress: -20 });
    nextSkills = addSkillXp(nextSkills, 'resilience', 45).skills;
    if (!nextAchievements.includes('反哺之家')) nextAchievements.push('反哺之家');
    nextAlbum = [
      {
        id: 'milestone_filial_gift',
        day: state.day,
        dateLabel: formatDateLabel(state.year, state.month, state.dayOfMonth, state.weekdayIndex),
        title: '把温暖寄回给爸妈',
        caption: '用自己挣来的底气订好了父母体检，发去大红包的那天他们开心得像个孩子。',
        category: '生活',
        image: './assets/scenes/rental_cozy.png',
      },
      ...nextAlbum,
    ];
  } else if (item.id === 'life_smart_home') {
    nextAcc.assetsValue = roundMoney(nextAcc.assetsValue + 4500);
    nextSkills = addSkillXp(nextSkills, 'repair', 20).skills;
    if (nextProperty) {
      nextProperty = { ...nextProperty, comfortBonus: nextProperty.comfortBonus + 6 };
    }
    if (nextLease) {
      nextLease = { ...nextLease, comfortBonus: nextLease.comfortBonus + 6 };
    }
    nextStats = applyStatsDelta(nextStats, { mood: +16, hygiene: +12 });
  } else if (item.id === 'life_creator_rig') {
    nextAcc.assetsValue = roundMoney(nextAcc.assetsValue + 8500);
    nextSkills = addSkillXp(nextSkills, 'career', 30).skills;
    nextStats = applyStatsDelta(nextStats, { mood: +18 });
  }

  const nextState: GameState = {
    ...state,
    accounts: nextAcc,
    ledger: tx.ledger,
    stats: nextStats,
    skills: nextSkills,
    achievements: nextAchievements,
    album: nextAlbum,
    ownedProperty: nextProperty,
    lease: nextLease,
    purchasedLifestyleIds: [...state.purchasedLifestyleIds, item.id],
  };

  return {
    ok: true,
    state: nextState,
    message: `已享受到「${item.title}」，生活质感与幸福感明显飙升！`,
  };
}

export function tickDailyInvestments(state: GameState): {
  rngState: number;
  marketIndex: number;
  investments: Record<string, InvestmentHolding>;
} {
  let rngState = state.rngState;
  const finLv = state.skills.finance.level;
  // Smooth bounded macro market index movement (-2.6% .. +2.9% daily swing)
  const { value: macroRoll, nextState: s1 } = nextInt(rngState, -26, 29);
  rngState = s1;
  // Slightly positive mean-reverting bias + weekly tech/market trend boost
  const weeklyBoost = getWeeklyCityTrend(state.day).id === 'market' ? 0.0015 : 0;
  const revertBias =
    (state.marketIndex < 880 ? 0.004 : state.marketIndex > 1380 ? -0.003 : 0.0005) + weeklyBoost;
  const marketPct = macroRoll / 1000 + revertBias;
  const nextMarketIndex = Math.max(700, Math.min(1800, roundMoney(state.marketIndex * (1 + marketPct))));

  const nextHoldings: Record<string, InvestmentHolding> = {};
  for (const [id, holding] of Object.entries(state.investments)) {
    const def = INVESTMENT_PRODUCTS.find((p) => p.id === id);
    if (!def || holding.currentValue <= 0) continue;

    let dailyPct = def.dailyBaseRate + (finLv - 1) * 0.00003;
    if (def.risk === 'low') {
      const { value: j, nextState: s2 } = nextInt(rngState, -1, 3);
      rngState = s2;
      dailyPct += j * def.dailyVolatility;
      if (id === 'fin_money_fund') dailyPct = Math.max(0.00005, dailyPct);
    } else if (def.risk === 'medium') {
      const { value: noise, nextState: s2 } = nextInt(rngState, -40, 42);
      rngState = s2;
      dailyPct += marketPct * 0.55 + (noise / 10000);
    } else {
      const { value: noise, nextState: s2 } = nextInt(rngState, -120, 125);
      rngState = s2;
      dailyPct += marketPct * 1.15 + (noise / 10000);
    }

    const nextVal = Math.max(10, roundMoney(holding.currentValue * (1 + dailyPct)));
    nextHoldings[id] = {
      ...holding,
      currentValue: nextVal,
      cumulativeProfit: roundMoney(nextVal - holding.principal),
      lastDailyPct: Math.round(dailyPct * 10000) / 100, // percentage e.g. 1.25 (%)
    };
  }

  return {
    rngState,
    marketIndex: nextMarketIndex,
    investments: nextHoldings,
  };
}

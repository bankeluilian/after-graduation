import {
  AccountsState,
  ActiveLease,
  HouseDefect,
  HouseListing,
  LedgerEntry,
} from './types';
import { applyTransaction, LedgerContext, roundMoney } from './economy';

export const MAX_INSPECTION_PROBES = 5;

export const INSPECTION_SPOTS: HouseDefect['spot'][] = [
  '墙壁',
  '窗户',
  '水龙头',
  '电表',
  '家具',
  '厨房',
  '卫生间',
  '门锁',
  '网络信号',
  '楼道',
];

export interface InspectionProbeResult {
  spot: HouseDefect['spot'];
  foundDefects: HouseDefect[];
  message: string;
}

export function inspectHouseSpot(
  house: HouseListing,
  spot: HouseDefect['spot'],
  alreadyProbedSpots: HouseDefect['spot'][]
): {
  probedSpots: HouseDefect['spot'][];
  result: InspectionProbeResult;
  newlyDiscovered: HouseDefect[];
} {
  if (alreadyProbedSpots.includes(spot) || alreadyProbedSpots.length >= MAX_INSPECTION_PROBES) {
    const existing = house.defects.filter((d) => d.spot === spot);
    return {
      probedSpots: alreadyProbedSpots,
      result: {
        spot,
        foundDefects: existing,
        message: alreadyProbedSpots.includes(spot)
          ? `已经检查过「${spot}」啦。`
          : '本次看房的 5 次仔细排查机会已用完。',
      },
      newlyDiscovered: [],
    };
  }

  const nextProbed = [...alreadyProbedSpots, spot];
  const found = house.defects.filter((d) => d.spot === spot);
  const message =
    found.length > 0
      ? `仔细检查「${spot}」后发现：${found.map((d) => d.label).join('、')}！可作为砍价筹码。`
      : `检查了「${spot}」，状态不错，没有明显隐患。`;

  return {
    probedSpots: nextProbed,
    result: { spot, foundDefects: found, message },
    newlyDiscovered: found,
  };
}

export interface NegotiationResult {
  accepted: boolean;
  finalRent: number;
  repairedDefectIds: string[];
  reply: string;
  discountGranted: number;
}

export function negotiateLeaseOffer(params: {
  house: HouseListing;
  selectedDefectIds: string[];
  demandRepair: boolean;
  careerSkillLevel: number;
  landlordAffinity: number;
}): NegotiationResult {
  const { house, selectedDefectIds, demandRepair, careerSkillLevel, landlordAffinity } = params;
  const discoveredDefects = house.defects.filter((d) => selectedDefectIds.includes(d.id));
  const rawDiscount = discoveredDefects.reduce((sum, d) => sum + d.rentDiscount, 0);

  // Career communication skill & landlord affinity increase bargaining leverage
  const skillBonus = Math.max(0, (careerSkillLevel - 1) * 40);
  const affinityBonus = landlordAffinity >= 25 ? 50 : 0;
  const maxAllowedDiscount = Math.max(0, house.baseRent - house.landlordMinRent);

  // If player demands repair on top of discount, landlord shares split: half discount + repairs
  const targetDiscount = demandRepair
    ? Math.round(rawDiscount * 0.55) + Math.round(skillBonus * 0.5)
    : rawDiscount + skillBonus + affinityBonus;

  const granted = Math.min(maxAllowedDiscount, targetDiscount);
  const finalRent = Math.max(house.landlordMinRent, house.baseRent - granted);

  const repairedDefectIds = demandRepair
    ? discoveredDefects
        .filter((d) => d.spot !== '电表' && d.spot !== '楼道' && d.severity !== 'major')
        .map((d) => d.id)
    : [];

  if (discoveredDefects.length === 0 && demandRepair) {
    return {
      accepted: false,
      finalRent: house.baseRent,
      repairedDefectIds: [],
      discountGranted: 0,
      reply: '房东：你还没指出具体哪里有问题呢，这房子挂出来已经是诚意价啦。',
    };
  }

  if (granted > 0 || repairedDefectIds.length > 0) {
    const repairText =
      repairedDefectIds.length > 0
        ? `并且同意入住前安排维修「${discoveredDefects
            .filter((d) => repairedDefectIds.includes(d.id))
            .map((d) => d.label)
            .join('、')}」`
        : '';
    return {
      accepted: true,
      finalRent,
      repairedDefectIds,
      discountGranted: house.baseRent - finalRent,
      reply: `房东：看你刚毕业挺真诚的，指出这些问题也有道理。月租给你让到 ¥${finalRent}/月${repairText}，能定下来咱就签合同！`,
    };
  }

  return {
    accepted: true,
    finalRent: house.baseRent,
    repairedDefectIds: [],
    discountGranted: 0,
    reply: `房东：这套位置太紧俏了，月租 ¥${house.baseRent} 真已经是底价了，不过押金条款保证写得清清楚楚。`,
  };
}

export function signLeaseContract(params: {
  house: HouseListing;
  agreedRent: number;
  discoveredDefectIds: string[];
  repairedDefectIds: string[];
  accounts: AccountsState;
  ledger: LedgerEntry[];
  ctx: LedgerContext;
  existingLease: ActiveLease | null;
}): {
  ok: boolean;
  reason?: string;
  lease: ActiveLease | null;
  accounts: AccountsState;
  ledger: LedgerEntry[];
} {
  const {
    house,
    agreedRent,
    discoveredDefectIds,
    repairedDefectIds,
    accounts,
    ledger,
    ctx,
    existingLease,
  } = params;

  const deposit = roundMoney(agreedRent * house.depositMonths);
  const firstRent = roundMoney(agreedRent);
  const totalUpfront = roundMoney(deposit + firstRent);

  const availableLiquidity = accounts.cash + accounts.savings;
  if (availableLiquidity < totalUpfront) {
    return {
      ok: false,
      reason: `资金不足：签约需首月房租 ¥${firstRent} + 押金 ¥${deposit} = ¥${totalUpfront}，当前可用现金与储蓄共 ¥${availableLiquidity}。`,
      lease: existingLease,
      accounts,
      ledger,
    };
  }

  let nextAcc = { ...accounts };
  let nextLedger = [...ledger];

  // If moving out from an older leased house, refund old deposit (minus minor wear if unrepaired)
  if (existingLease && existingLease.depositPaid > 0) {
    const refund = existingLease.depositPaid;
    nextAcc.housingDeposit = Math.max(0, roundMoney(nextAcc.housingDeposit - refund));
    const resRefund = applyTransaction(nextAcc, nextLedger, ctx, {
      account: 'cash',
      type: 'income',
      category: 'deposit_refund',
      amount: refund,
      title: `退回旧居押金（${existingLease.houseTitle}）`,
    });
    nextAcc = resRefund.accounts;
    nextLedger = resRefund.ledger;
  }

  // Pay Deposit (tracked in housingDeposit separately from rent!)
  const depTx = applyTransaction(nextAcc, nextLedger, ctx, {
    account: 'cash',
    type: 'expense',
    category: 'deposit',
    amount: deposit,
    title: `租房押金（${house.title}）`,
    note: `押${house.depositMonths}付1，退租时可凭合同退还`,
    allowCreditFallback: false,
  });
  nextAcc = depTx.accounts;
  nextLedger = depTx.ledger;
  nextAcc.housingDeposit = roundMoney(nextAcc.housingDeposit + deposit);

  // Pay First Month Rent
  const rentTx = applyTransaction(nextAcc, nextLedger, ctx, {
    account: 'cash',
    type: 'expense',
    category: 'rent',
    amount: firstRent,
    title: `首月房租（${house.title}）`,
    note: `周期：30天`,
    allowCreditFallback: false,
  });
  nextAcc = rentTx.accounts;
  nextLedger = rentTx.ledger;

  const newLease: ActiveLease = {
    houseId: house.id,
    houseTitle: house.title,
    houseType: house.houseType,
    district: house.district,
    monthlyRent: agreedRent,
    depositPaid: deposit,
    elecRate: house.elecRate,
    waterRate: house.waterRate,
    commuteMinutes: house.commuteMinutes,
    petsAllowed: house.petsAllowed,
    canCook: house.canCook,
    startDay: ctx.day,
    daysUntilDue: 30,
    discoveredDefectIds,
    repairedDefectIds,
    landlordId: house.landlordId,
    comfortBonus: Math.round((house.lightScore + house.soundScore + house.hygieneScore) / 30),
    furnitureIds: existingLease ? [...existingLease.furnitureIds] : [],
  };

  return {
    ok: true,
    lease: newLease,
    accounts: nextAcc,
    ledger: nextLedger,
  };
}

export interface RoomComfortTier {
  label: string;
  emoji: string;
  badgeBg: string;
}

export function getRoomComfortTier(comfortBonus: number): RoomComfortTier {
  if (comfortBonus >= 16) {
    return { emoji: '✨', label: '梦中情房', badgeBg: '#FFE184' };
  }
  if (comfortBonus >= 11) {
    return { emoji: '🧁', label: '奶油暖居', badgeBg: '#FFEED8' };
  }
  if (comfortBonus >= 7) {
    return { emoji: '🪴', label: '整洁小窝', badgeBg: '#E5F6E8' };
  }
  return { emoji: '📦', label: '简陋落脚', badgeBg: '#F4EAE0' };
}

export interface DefectRepairQuote {
  repairable: boolean;
  cost: number;
  diyDiscounted: boolean;
  comfortGain: number;
  skillXpGain: number;
  actionLabel: string;
  hint: string;
}

export function getDefectRepairQuote(
  defect: HouseDefect,
  repairSkillLevel: number
): DefectRepairQuote {
  if (defect.spot === '电表') {
    return {
      repairable: false,
      cost: 0,
      diyDiscounted: false,
      comfortGain: 0,
      skillXpGain: 0,
      actionLabel: '物业规则不可改',
      hint: '属于楼栋商业/分表计价规则，无法私自改装电表，仅可通过搬换民水民电房源解决。',
    };
  }

  const baseCost = defect.severity === 'major' ? 280 : defect.severity === 'medium' ? 180 : 110;
  const diyDiscounted = repairSkillLevel >= 2;
  const cost = diyDiscounted ? Math.round(baseCost * 0.45) : baseCost;
  const comfortGain = defect.severity === 'minor' ? 2 : 3;
  const skillXpGain = diyDiscounted ? 18 : 8;

  return {
    repairable: true,
    cost,
    diyDiscounted,
    comfortGain,
    skillXpGain,
    actionLabel: diyDiscounted ? `🛠️ DIY 改造 ¥${cost}` : `🔧 请师傅修理 ¥${cost}`,
    hint: diyDiscounted
      ? `家居维修 Lv.${repairSkillLevel} 生效，自购五金材料省 55%！`
      : '请附近师傅上门处理（家居维修升至 Lv.2 可半价 DIY 自修）',
  };
}

export function repairLeasedDefect(params: {
  lease: ActiveLease;
  defect: HouseDefect;
  repairSkillLevel: number;
  accounts: AccountsState;
  ledger: LedgerEntry[];
  ctx: LedgerContext;
}): {
  ok: boolean;
  reason?: string;
  lease: ActiveLease;
  accounts: AccountsState;
  ledger: LedgerEntry[];
  comfortGain: number;
  skillXpGain: number;
  diyDiscounted: boolean;
  cost: number;
} {
  const { lease, defect, repairSkillLevel, accounts, ledger, ctx } = params;

  if (lease.repairedDefectIds.includes(defect.id)) {
    return {
      ok: false,
      reason: '这处居住隐患已经修缮好啦！',
      lease,
      accounts,
      ledger,
      comfortGain: 0,
      skillXpGain: 0,
      diyDiscounted: false,
      cost: 0,
    };
  }

  const quote = getDefectRepairQuote(defect, repairSkillLevel);
  if (!quote.repairable) {
    return {
      ok: false,
      reason: quote.hint,
      lease,
      accounts,
      ledger,
      comfortGain: 0,
      skillXpGain: 0,
      diyDiscounted: false,
      cost: 0,
    };
  }

  if (accounts.cash + accounts.savings < quote.cost) {
    return {
      ok: false,
      reason: `资金不足：改善「${defect.label}」需要 ¥${quote.cost}。`,
      lease,
      accounts,
      ledger,
      comfortGain: 0,
      skillXpGain: 0,
      diyDiscounted: quote.diyDiscounted,
      cost: quote.cost,
    };
  }

  const tx = applyTransaction(accounts, ledger, ctx, {
    account: 'cash',
    type: 'expense',
    category: 'repair',
    amount: quote.cost,
    title: `${quote.diyDiscounted ? 'DIY改造' : '房屋修缮'}：${defect.label}`,
    note: `小窝舒适度 +${quote.comfortGain}`,
  });

  const nextLease: ActiveLease = {
    ...lease,
    discoveredDefectIds: lease.discoveredDefectIds.includes(defect.id)
      ? lease.discoveredDefectIds
      : [...lease.discoveredDefectIds, defect.id],
    repairedDefectIds: [...lease.repairedDefectIds, defect.id],
    comfortBonus: lease.comfortBonus + quote.comfortGain,
  };

  return {
    ok: true,
    lease: nextLease,
    accounts: tx.accounts,
    ledger: tx.ledger,
    comfortGain: quote.comfortGain,
    skillXpGain: quote.skillXpGain,
    diyDiscounted: quote.diyDiscounted,
    cost: quote.cost,
  };
}

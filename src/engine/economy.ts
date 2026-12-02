import {
  AccountsState,
  AccountType,
  CityConfig,
  ExpenseCategory,
  GameState,
  IncomeCategory,
  LedgerEntry,
  TaxRecord,
} from './types';

export function computePortfolioValue(state: Pick<GameState, 'investments'>): number {
  return roundMoney(
    Object.values(state.investments ?? {}).reduce((sum, h) => sum + (h?.currentValue ?? 0), 0)
  );
}

export function computeTotalNetWorth(state: GameState): number {
  const investVal = computePortfolioValue(state);
  const loanDebt = state.ownedProperty?.loanRemaining ?? 0;
  return Math.round(
    state.accounts.cash +
      state.accounts.savings +
      state.accounts.housingFund +
      state.accounts.housingDeposit +
      state.accounts.assetsValue +
      investVal -
      state.accounts.creditDebt -
      loanDebt
  );
}

export interface LedgerContext {
  day: number;
  year: number;
  month: number;
  dayOfMonth: number;
}

export function roundMoney(val: number): number {
  return Math.round(val * 100) / 100;
}

export function applyTransaction(
  accounts: AccountsState,
  ledger: LedgerEntry[],
  ctx: LedgerContext,
  params: {
    account?: AccountType;
    type: 'income' | 'expense';
    category: IncomeCategory | ExpenseCategory;
    amount: number;
    title: string;
    note?: string;
    allowCreditFallback?: boolean;
  }
): { accounts: AccountsState; ledger: LedgerEntry[]; paidViaCredit: boolean } {
  const amt = roundMoney(Math.max(0, params.amount));
  if (amt === 0) {
    return { accounts, ledger, paidViaCredit: false };
  }

  const next = { ...accounts };
  let nextLedger = ledger;
  let account: AccountType = params.account ?? 'cash';
  let paidViaCredit = false;
  let balanceAfter = next.cash;

  if (params.type === 'income') {
    if (account === 'cash') {
      next.cash = roundMoney(next.cash + amt);
      balanceAfter = next.cash;
    } else if (account === 'savings') {
      next.savings = roundMoney(next.savings + amt);
      balanceAfter = next.savings;
    } else if (account === 'housingFund') {
      next.housingFund = roundMoney(next.housingFund + amt);
      balanceAfter = next.housingFund;
    } else if (account === 'assets') {
      next.assetsValue = roundMoney(next.assetsValue + amt);
      balanceAfter = next.assetsValue;
    }
  } else {
    // Expense
    if (account === 'cash') {
      if (next.cash >= amt) {
        next.cash = roundMoney(next.cash - amt);
        balanceAfter = next.cash;
      } else if (next.savings >= amt - next.cash) {
        // Record explicit savings -> cash transfer so both accounts stay reconciled in ledger
        const fromSavings = roundMoney(amt - next.cash);
        next.savings = roundMoney(next.savings - fromSavings);
        next.cash = roundMoney(next.cash + fromSavings);
        const xferEntry: LedgerEntry = {
          id: `tx_${ctx.day}_${nextLedger.length + 1}_autoxfer`,
          day: ctx.day,
          year: ctx.year,
          month: ctx.month,
          dayOfMonth: ctx.dayOfMonth,
          account: 'savings',
          type: 'transfer',
          category: 'transfer',
          amount: fromSavings,
          balanceAfter: next.savings,
          title: '储蓄自动划转补足现金',
        };
        nextLedger = [xferEntry, ...nextLedger];
        next.cash = roundMoney(next.cash - amt);
        balanceAfter = next.cash;
      } else if (params.allowCreditFallback !== false && next.creditDebt + amt <= next.creditLimit) {
        account = 'credit';
        next.creditDebt = roundMoney(next.creditDebt + amt);
        balanceAfter = -next.creditDebt;
        paidViaCredit = true;
      } else {
        // Clamp cash to negative/zero if unavoidable emergency
        next.cash = roundMoney(next.cash - amt);
        balanceAfter = next.cash;
      }
    } else if (account === 'credit') {
      next.creditDebt = roundMoney(next.creditDebt + amt);
      balanceAfter = -next.creditDebt;
      paidViaCredit = true;
    } else if (account === 'savings') {
      next.savings = roundMoney(next.savings - amt);
      balanceAfter = next.savings;
    }
  }

  const entry: LedgerEntry = {
    id: `tx_${ctx.day}_${nextLedger.length + 1}_${Math.round(amt * 100)}`,
    day: ctx.day,
    year: ctx.year,
    month: ctx.month,
    dayOfMonth: ctx.dayOfMonth,
    account,
    type: params.type,
    category: params.category,
    amount: amt,
    balanceAfter,
    title: params.title,
    note: params.note,
  };

  return {
    accounts: next,
    ledger: [entry, ...nextLedger],
    paidViaCredit,
  };
}

export function transferBetweenCashAndSavings(
  accounts: AccountsState,
  ledger: LedgerEntry[],
  ctx: LedgerContext,
  direction: 'to_savings' | 'to_cash',
  amount: number
): { accounts: AccountsState; ledger: LedgerEntry[]; ok: boolean } {
  const amt = roundMoney(Math.max(0, amount));
  if (amt <= 0) return { accounts, ledger, ok: false };
  const next = { ...accounts };
  if (direction === 'to_savings') {
    if (next.cash < amt) return { accounts, ledger, ok: false };
    next.cash = roundMoney(next.cash - amt);
    next.savings = roundMoney(next.savings + amt);
  } else {
    if (next.savings < amt) return { accounts, ledger, ok: false };
    next.savings = roundMoney(next.savings - amt);
    next.cash = roundMoney(next.cash + amt);
  }
  const entry: LedgerEntry = {
    id: `tx_${ctx.day}_${ledger.length + 1}_xfer`,
    day: ctx.day,
    year: ctx.year,
    month: ctx.month,
    dayOfMonth: ctx.dayOfMonth,
    account: direction === 'to_savings' ? 'savings' : 'cash',
    type: 'transfer',
    category: 'transfer',
    amount: amt,
    balanceAfter: direction === 'to_savings' ? next.savings : next.cash,
    title: direction === 'to_savings' ? '转入储蓄账户' : '从储蓄账户取出',
  };
  return { accounts: next, ledger: [entry, ...ledger], ok: true };
}

export function repayCreditCard(
  accounts: AccountsState,
  ledger: LedgerEntry[],
  ctx: LedgerContext,
  amount: number
): { accounts: AccountsState; ledger: LedgerEntry[]; paid: number } {
  const pay = roundMoney(Math.min(Math.max(0, amount), accounts.creditDebt, Math.max(0, accounts.cash)));
  if (pay <= 0) return { accounts, ledger, paid: 0 };
  const next = {
    ...accounts,
    cash: roundMoney(accounts.cash - pay),
    creditDebt: roundMoney(accounts.creditDebt - pay),
  };
  const entry: LedgerEntry = {
    id: `tx_${ctx.day}_${ledger.length + 1}_repay`,
    day: ctx.day,
    year: ctx.year,
    month: ctx.month,
    dayOfMonth: ctx.dayOfMonth,
    account: 'cash',
    type: 'expense',
    category: 'other',
    amount: pay,
    balanceAfter: next.cash,
    title: '偿还信用账单',
    note: `剩余待还 ¥${next.creditDebt.toFixed(0)}`,
  };
  return { accounts: next, ledger: [entry, ...ledger], paid: pay };
}

/**
 * China progressive comprehensive income tax brackets (annualized).
 */
export function computeCumulativeIncomeTax(taxableIncome: number): number {
  if (taxableIncome <= 0) return 0;
  if (taxableIncome <= 36000) return roundMoney(taxableIncome * 0.03);
  if (taxableIncome <= 144000) return roundMoney(taxableIncome * 0.1 - 2520);
  if (taxableIncome <= 300000) return roundMoney(taxableIncome * 0.2 - 16920);
  if (taxableIncome <= 420000) return roundMoney(taxableIncome * 0.25 - 31920);
  if (taxableIncome <= 660000) return roundMoney(taxableIncome * 0.3 - 52920);
  if (taxableIncome <= 960000) return roundMoney(taxableIncome * 0.35 - 85920);
  return roundMoney(taxableIncome * 0.45 - 181920);
}

export interface PayrollBreakdown {
  grossSalary: number;
  mealSubsidy: number;
  personalSocial: number;
  personalHousingFund: number;
  employerHousingFund: number;
  incomeTaxWithheld: number;
  netCashPay: number;
  totalHousingFundAdded: number;
}

export function calculateMonthlyPayroll(params: {
  baseSalary: number;
  mealSubsidy: number;
  performance: number;
  hasSocialInsurance: boolean;
  housingFundRate: number;
  city: CityConfig;
  hasActiveLease: boolean;
  taxRecord: TaxRecord;
  monthsWorkedThisYear: number;
}): { breakdown: PayrollBreakdown; nextTaxRecord: TaxRecord } {
  // Performance multiplier: 80..100+ can add small bonus
  const perfBonus = params.performance >= 85 ? roundMoney(params.baseSalary * 0.08) : 0;
  const grossSalary = roundMoney(params.baseSalary + perfBonus);
  const personalSocial = params.hasSocialInsurance
    ? roundMoney(grossSalary * params.city.socialInsuranceRate.personal)
    : 0;
  const personalHousingFund = params.hasSocialInsurance
    ? roundMoney(grossSalary * params.housingFundRate)
    : 0;
  const employerHousingFund = params.hasSocialInsurance
    ? roundMoney(grossSalary * Math.max(params.housingFundRate, params.city.socialInsuranceRate.employerHousingFund))
    : 0;

  const specialRentDeduction = params.hasActiveLease ? 1500 : 0;
  const nextGross = roundMoney(params.taxRecord.cumulativeGross + grossSalary + params.mealSubsidy);
  const nextSocial = roundMoney(params.taxRecord.cumulativeSocial + personalSocial + personalHousingFund);
  const nextSpecial = roundMoney(params.taxRecord.cumulativeSpecialDeduction + specialRentDeduction);

  const monthsCount = Math.max(1, params.monthsWorkedThisYear);
  const taxable = Math.max(0, nextGross - monthsCount * 5000 - nextSocial - nextSpecial);
  const cumulativeTaxShould = computeCumulativeIncomeTax(taxable);
  const taxThisMonth = Math.max(0, roundMoney(cumulativeTaxShould - params.taxRecord.cumulativeTaxPaid));

  const netCashPay = roundMoney(
    grossSalary + params.mealSubsidy - personalSocial - personalHousingFund - taxThisMonth
  );

  return {
    breakdown: {
      grossSalary,
      mealSubsidy: params.mealSubsidy,
      personalSocial,
      personalHousingFund,
      employerHousingFund,
      incomeTaxWithheld: taxThisMonth,
      netCashPay,
      totalHousingFundAdded: roundMoney(personalHousingFund + employerHousingFund),
    },
    nextTaxRecord: {
      ...params.taxRecord,
      cumulativeGross: nextGross,
      cumulativeSocial: nextSocial,
      cumulativeSpecialDeduction: nextSpecial,
      cumulativeTaxPaid: roundMoney(params.taxRecord.cumulativeTaxPaid + taxThisMonth),
    },
  };
}

/**
 * Annual Personal Income Tax Settlement (个税年度汇算) based on actual records, never random!
 */
export function settleAnnualTax(
  taxRecord: TaxRecord,
  monthsInTaxYear: number
): { refundOrOwe: number; taxShould: number; taxPaid: number } {
  const taxable = Math.max(
    0,
    taxRecord.cumulativeGross -
      monthsInTaxYear * 5000 -
      taxRecord.cumulativeSocial -
      taxRecord.cumulativeSpecialDeduction
  );
  const taxShould = computeCumulativeIncomeTax(taxable);
  const refundOrOwe = roundMoney(taxRecord.cumulativeTaxPaid - taxShould);
  return {
    refundOrOwe,
    taxShould,
    taxPaid: taxRecord.cumulativeTaxPaid,
  };
}

export interface MonthlyExpenseSummary {
  totalExpense: number;
  totalIncome: number;
  netSurplus: number;
  byGroup: {
    key: string;
    label: string;
    amount: number;
    percent: number;
    color: string;
  }[];
}

export function summarizeMonthLedger(
  ledger: LedgerEntry[],
  year: number,
  month: number
): MonthlyExpenseSummary {
  const monthEntries = ledger.filter((e) => e.year === year && e.month === month);
  let totalIncome = 0;
  let totalExpense = 0;

  const groups: Record<string, number> = {
    housing: 0,
    food: 0,
    commute: 0,
    shopping: 0,
    wealth: 0,
    other: 0,
  };

  for (const e of monthEntries) {
    if (e.type === 'income' && e.account !== 'housingFund') {
      totalIncome += e.amount;
    } else if (e.type === 'expense' && e.account !== 'housingFund') {
      totalExpense += e.amount;
      if (e.category === 'rent' || e.category === 'utilities' || e.category === 'deposit' || e.category === 'repair') {
        groups.housing += e.amount;
      } else if (e.category === 'food') {
        groups.food += e.amount;
      } else if (e.category === 'commute') {
        groups.commute += e.amount;
      } else if (e.category === 'shopping' || e.category === 'pet' || e.category === 'travel') {
        groups.shopping += e.amount;
      } else if (e.category === 'investment' || e.category === 'asset_purchase' || e.category === 'loan') {
        groups.wealth += e.amount;
      } else {
        groups.other += e.amount;
      }
    }
  }

  const totalSafe = totalExpense > 0 ? totalExpense : 1;
  const meta: { key: keyof typeof groups; label: string; color: string }[] = [
    { key: 'housing', label: '房租修缮', color: '#FF9494' },
    { key: 'food', label: '餐饮美食', color: '#FFE184' },
    { key: 'commute', label: '交通出行', color: '#94D3A2' },
    { key: 'shopping', label: '消费旅享', color: '#C8E7FF' },
    { key: 'wealth', label: '置业理财', color: '#FFB899' },
    { key: 'other', label: '其他支出', color: '#D5C7FF' },
  ];

  const byGroup = meta.map((m) => ({
    key: m.key,
    label: m.label,
    amount: roundMoney(groups[m.key]),
    percent: totalExpense > 0 ? Math.round((groups[m.key] / totalSafe) * 100) : 0,
    color: m.color,
  }));

  return {
    totalExpense: roundMoney(totalExpense),
    totalIncome: roundMoney(totalIncome),
    netSurplus: roundMoney(totalIncome - totalExpense),
    byGroup,
  };
}

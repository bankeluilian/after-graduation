import React, { useMemo, useState } from 'react';
import { computePortfolioValue, computeTotalNetWorth, summarizeMonthLedger } from '../../engine/economy';
import { useGameStore } from '../../store/gameStore';

export const FinanceScreen: React.FC = () => {
  const { game, transferSavings, repayCredit, setMonthlyBudget, setActiveScreen } = useGameStore();
  const [selectedMonth, setSelectedMonth] = useState<{ year: number; month: number }>({
    year: game.year,
    month: game.month,
  });
  const [transferAmt, setTransferAmt] = useState<number>(500);
  const [budgetEdit, setBudgetEdit] = useState<number>(game.monthlyBudget);
  const [showBudgetPanel, setShowBudgetPanel] = useState(false);

  const summary = useMemo(
    () => summarizeMonthLedger(game.ledger, selectedMonth.year, selectedMonth.month),
    [game.ledger, selectedMonth]
  );

  // Build SVG conic donut segments
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  const shiftMonth = (delta: number) => {
    let m = selectedMonth.month + delta;
    let y = selectedMonth.year;
    if (m < 1) {
      m = 12;
      y = Math.max(1, y - 1);
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setSelectedMonth({ year: y, month: m });
  };

  const budgetRemain = Math.round(game.monthlyBudget - summary.totalExpense);

  return (
    <div className="space-y-4 animate-pop-in">
      {/* Main Monthly Finance Card matching mockup Screen 6 */}
      <div className="cream-card p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="./assets/icons/finance.png" alt="财务" className="w-8 h-8 object-contain" />
            <h2 className="text-xl font-black text-[#5A3E2B]">钱包 · 财务记账</h2>
          </div>

          <div className="flex items-center gap-2 bg-[#FFF3E0] px-3 py-1 rounded-full border border-[#DFBF9F] text-xs font-extrabold whitespace-nowrap shrink-0">
            <button onClick={() => shiftMonth(-1)} className="cursor-pointer px-1">
              ‹
            </button>
            <span className="num-tabular whitespace-nowrap">
              第{selectedMonth.year}年 · {selectedMonth.month}月
            </span>
            <button onClick={() => shiftMonth(1)} className="cursor-pointer px-1">
              ›
            </button>
          </div>
        </div>

        {/* Donut Chart + Category Breakdown */}
        <div className="cream-card-soft p-4 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          <div className="sm:col-span-5 flex items-center justify-center">
            <div className="relative w-36 h-36">
              <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="#F1DFCB"
                  strokeWidth="20"
                />
                {summary.totalExpense > 0 &&
                  summary.byGroup.map((grp) => {
                    if (grp.amount <= 0) return null;
                    const len = (grp.amount / summary.totalExpense) * circumference;
                    const seg = (
                      <circle
                        key={grp.key}
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="none"
                        stroke={grp.color}
                        strokeWidth="20"
                        strokeDasharray={`${len} ${circumference}`}
                        strokeDashoffset={-offset}
                      />
                    );
                    offset += len;
                    return seg;
                  })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[11px] font-bold text-[#8A6852]">本月支出</span>
                <span className="text-lg font-black text-[#E97272] num-tabular">
                  ¥{summary.totalExpense.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div className="sm:col-span-7 space-y-2">
            {summary.byGroup.map((g) => (
              <div key={g.key} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full border border-[#5A3E2B]/40"
                    style={{ backgroundColor: g.color }}
                  />
                  <span className="font-bold text-[#5A3E2B]">{g.label}</span>
                  <span className="text-[#8A6852] num-tabular">{g.percent}%</span>
                </div>
                <span className="font-black text-[#5A3E2B] num-tabular">
                  ¥{g.amount.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Green Monthly Summary Pill matching mockup */}
        <div
          className={`p-3 rounded-2xl border-2 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold ${
            budgetRemain >= 0
              ? 'bg-[#E5F6E8] border-[#82C692] text-[#285633]'
              : 'bg-[#FFE2E2] border-[#E97272] text-[#7A2020]'
          }`}
        >
          <span className="num-tabular">
            本月收入 ¥{summary.totalIncome.toLocaleString()} · 本月净结余 ¥
            {summary.netSurplus.toLocaleString()}
          </span>
          <span className="num-tabular">
            预算剩余：¥{budgetRemain.toLocaleString()}（目标 ¥{game.monthlyBudget}）
          </span>
        </div>

        {/* 5 Accounts Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
          {[
            { label: '现金账户', val: `¥${game.accounts.cash.toLocaleString()}`, bg: '#FFFDF9' },
            { label: '储蓄账户', val: `¥${game.accounts.savings.toLocaleString()}`, bg: '#EAF8ED' },
            {
              label: '信用待还',
              val: `¥${game.accounts.creditDebt.toLocaleString()}`,
              bg: game.accounts.creditDebt > 0 ? '#FFE4E4' : '#FFFDF9',
            },
            { label: '公积金账户', val: `¥${game.accounts.housingFund.toLocaleString()}`, bg: '#E8F3FF' },
            {
              label: '理财与资产',
              val: `¥${Math.round(game.accounts.housingDeposit + game.accounts.assetsValue + computePortfolioValue(game)).toLocaleString()}`,
              bg: '#F2ECFF',
            },
          ].map((acc) => (
            <div
              key={acc.label}
              style={{ backgroundColor: acc.bg }}
              className="p-2.5 rounded-2xl border-2 border-[#DFBF9F]"
            >
              <div className="text-[11px] font-bold text-[#8A6852]">{acc.label}</div>
              <div className="text-sm font-black text-[#5A3E2B] num-tabular mt-0.5">{acc.val}</div>
            </div>
          ))}
        </div>

        {/* Wealth / Consumption Shortcut Banner */}
        <div className="p-3 rounded-2xl bg-[#FFF6E5] border-2 border-[#DFBF9F] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <span className="font-black text-[#5A3E2B]">
              💎 当前总净资产：¥{computeTotalNetWorth(game).toLocaleString()}
            </span>
            <span className="text-[#7A5943] ml-2">
              {game.ownedProperty ? `已购房（余贷 ¥${game.ownedProperty.loanRemaining.toLocaleString()}）` : '暂无自有房产'}
              {game.ownedVehicle ? ` · 已购车（${game.ownedVehicle.name}）` : ''}
            </span>
          </div>
          <button
            onClick={() => setActiveScreen('wealth')}
            className="cream-btn px-3 py-1.5 bg-[#FFE184] text-[#5A3E2B] text-xs font-black"
          >
            🏠 买房 · 🚗 买车 · 📈 理财 · ✈️ 旅游 →
          </button>
        </div>

        {/* Interactive Transfers, Credit Repayment & Budget Controls */}
        <div className="cream-card-soft p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold">
              <span>划转金额：¥</span>
              <input
                type="number"
                min={50}
                step={100}
                value={transferAmt}
                onChange={(e) => setTransferAmt(Math.max(50, Number(e.target.value)))}
                className="w-24 px-2 py-1 rounded-xl bg-[#FFFDF9] border border-[#C8A17E] font-black num-tabular"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => transferSavings('to_savings', transferAmt)}
                className="cream-btn px-3 py-1 bg-[#94D3A2] text-[#28422E] text-xs font-black"
              >
                存入储蓄（生息）
              </button>
              <button
                onClick={() => transferSavings('to_cash', transferAmt)}
                className="cream-btn px-3 py-1 bg-[#FFFDF9] text-[#5A3E2B] text-xs font-black"
              >
                从储蓄取出
              </button>
              {game.accounts.creditDebt > 0 && (
                <button
                  onClick={() => repayCredit(game.accounts.creditDebt)}
                  className="cream-btn px-3 py-1 bg-[#FF9494] text-white text-xs font-black"
                >
                  还清信用 ¥{game.accounts.creditDebt}
                </button>
              )}
              <button
                onClick={() => setShowBudgetPanel((v) => !v)}
                className="cream-btn px-3 py-1 bg-[#FFE184] text-[#5A3E2B] text-xs font-black"
              >
                设定月预算
              </button>
            </div>
          </div>

          {showBudgetPanel && (
            <div className="flex items-center gap-3 pt-2 border-t border-[#EAD3BA] text-xs">
              <span className="font-bold">每月消费控制线：¥{budgetEdit}</span>
              <input
                type="range"
                min={1200}
                max={10000}
                step={100}
                value={budgetEdit}
                onChange={(e) => setBudgetEdit(Number(e.target.value))}
                className="flex-1 accent-[#FF9494]"
              />
              <button
                onClick={() => {
                  setMonthlyBudget(budgetEdit);
                  setShowBudgetPanel(false);
                }}
                className="px-3 py-1 rounded-full bg-[#94D3A2] border border-[#5A3E2B] font-black cursor-pointer"
              >
                保存
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Transaction Ledger History */}
      <div className="cream-card p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-[#5A3E2B]">📒 全部收支流水账本</h3>
          <span className="text-xs text-[#8A6852] num-tabular">共 {game.ledger.length} 笔记录</span>
        </div>
        <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
          {game.ledger.map((tx) => (
            <div
              key={tx.id}
              className="p-2.5 rounded-xl bg-[#FFFDF9] border border-[#E5CCB2] flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <div className="font-extrabold text-[#5A3E2B] truncate">{tx.title}</div>
                <div className="text-[11px] text-[#8A6852]">
                  第{tx.year}年{tx.month}月{tx.dayOfMonth}日 · {tx.account}
                  {tx.note ? ` · ${tx.note}` : ''}
                </div>
              </div>
              <div className="text-right shrink-0 num-tabular">
                <div
                  className={`font-black ${
                    tx.type === 'income'
                      ? 'text-[#4D9B5F]'
                      : tx.type === 'expense'
                      ? 'text-[#E97272]'
                      : 'text-[#7A5943]'
                  }`}
                >
                  {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}¥
                  {tx.amount.toLocaleString()}
                </div>
                <div className="text-[10px] text-[#A5846B]">余 ¥{tx.balanceAfter.toLocaleString()}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

import React, { useMemo } from 'react';
import { ArrowDownRight, ArrowUpRight, TrendingUp } from 'lucide-react';
import { Transaction } from '../types/finance';
import { formatEUR, formatMonthLabel } from '../utils/format';

interface CashflowAnalyticsProps {
  transactions: Transaction[];
  selectedMonth: string; // 'all' or 'YYYY-MM'
  privacyMode: boolean;
  detailed?: boolean;
}

export const CashflowAnalytics: React.FC<CashflowAnalyticsProps> = ({
  transactions,
  selectedMonth,
  privacyMode,
  detailed = false,
}) => {
  const scopedTransactions = useMemo(() => {
    if (selectedMonth === 'all') return transactions;
    return transactions.filter((t) => t.date.startsWith(selectedMonth));
  }, [transactions, selectedMonth]);

  const { totalIncome, totalExpense, netCashflow, savingsRate } = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of scopedTransactions) {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    const net = income - expense;
    const rate = income > 0 ? Math.round((net / income) * 100) : 0;
    return {
      totalIncome: income,
      totalExpense: expense,
      netCashflow: net,
      savingsRate: rate,
    };
  }, [scopedTransactions]);

  // Monthly buckets for the SVG bar chart (last 6 active months)
  const monthlySeries = useMemo(() => {
    const map = new Map<string, { income: number; expense: number }>();
    for (const tx of transactions) {
      const ym = tx.date.slice(0, 7);
      const curr = map.get(ym) ?? { income: 0, expense: 0 };
      if (tx.type === 'income') curr.income += tx.amount;
      else curr.expense += tx.amount;
      map.set(ym, curr);
    }
    const sorted = Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6);

    const maxVal = Math.max(
      1,
      ...sorted.flatMap(([, v]) => [v.income, v.expense])
    );

    return {
      items: sorted.map(([ym, v]) => {
        const [, m] = ym.split('-');
        const monthsShort = [
          'Jan',
          'Feb',
          'Mär',
          'Apr',
          'Mai',
          'Jun',
          'Jul',
          'Aug',
          'Sep',
          'Okt',
          'Nov',
          'Dez',
        ];
        return {
          ym,
          label: monthsShort[Number(m) - 1] ?? ym,
          income: v.income,
          expense: v.expense,
        };
      }),
      maxVal,
    };
  }, [transactions]);

  // Expense breakdown by category
  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of scopedTransactions) {
      if (tx.type !== 'expense') continue;
      map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amount);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([category, amount]) => ({
        category,
        amount,
        share: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
      }));
  }, [scopedTransactions, totalExpense]);

  const periodLabel =
    selectedMonth === 'all' ? 'Gesamter Zeitraum' : formatMonthLabel(selectedMonth);

  return (
    <div className="space-y-5">
      {/* 3-Column KPI Strip with hairline borders */}
      <section
        aria-label="Finanzkennzahlen"
        className="grid grid-cols-1 divide-y divide-white/[0.07] rounded-2xl border border-white/[0.08] bg-[#080D1A] sm:grid-cols-3 sm:divide-x sm:divide-y-0"
      >
        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Einnahmen</span>
            <ArrowDownRight className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-xl font-semibold text-emerald-400 tabular-nums">
            {privacyMode ? '••••••' : formatEUR(totalIncome, true)}
          </p>
          <p className="mt-1 text-xs text-slate-500">{periodLabel}</p>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Ausgaben</span>
            <ArrowUpRight className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-xl font-semibold text-white tabular-nums">
            {privacyMode ? '••••••' : `- ${formatEUR(totalExpense)}`}
          </p>
          <p className="mt-1 text-xs text-slate-500">{periodLabel}</p>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Netto-Saldo</span>
            <TrendingUp className="h-4 w-4 text-[#60A5FA]" />
          </div>
          <p
            className={`mt-2 text-xl font-semibold tabular-nums ${
              netCashflow >= 0 ? 'text-[#60A5FA]' : 'text-rose-400'
            }`}
          >
            {privacyMode
              ? '••••••'
              : formatEUR(netCashflow, netCashflow > 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Sparquote {totalIncome > 0 ? `${savingsRate}%` : '—'}
          </p>
        </div>
      </section>

      {/* Detailed Monthly Chart + Category Breakdown */}
      {(detailed || monthlySeries.items.length > 0) && (
        <div
          className={`grid grid-cols-1 gap-5 ${
            detailed ? 'lg:grid-cols-2' : 'xl:grid-cols-2'
          }`}
        >
          {/* Monthly Einnahmen vs. Ausgaben Chart */}
          <section className="rounded-2xl border border-white/[0.08] bg-[#080D1A] p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Monatsverlauf
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Einnahmen gegen Ausgaben
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-[#3B82F6]" />
                  Einnahmen
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-slate-500" />
                  Ausgaben
                </span>
              </div>
            </div>

            {monthlySeries.items.length === 0 ? (
              <div className="flex h-40 items-center justify-center text-xs text-slate-500">
                Noch keine Buchungen für eine Monatsansicht vorhanden.
              </div>
            ) : (
              <div className="mt-5 flex h-40 items-end justify-around gap-3 border-b border-white/[0.07] pb-2">
                {monthlySeries.items.map((item) => {
                  const incHeight = Math.max(
                    4,
                    Math.round((item.income / monthlySeries.maxVal) * 116)
                  );
                  const expHeight = Math.max(
                    4,
                    Math.round((item.expense / monthlySeries.maxVal) * 116)
                  );
                  return (
                    <div
                      key={item.ym}
                      className="flex flex-1 flex-col items-center gap-2"
                    >
                      <div className="flex h-[120px] items-end gap-1.5">
                        <div
                          title={`Einnahmen ${item.label}: ${formatEUR(item.income)}`}
                          style={{ height: `${incHeight}px` }}
                          className="w-3.5 rounded-t-sm bg-[#2563EB] transition-all sm:w-4"
                        />
                        <div
                          title={`Ausgaben ${item.label}: ${formatEUR(item.expense)}`}
                          style={{ height: `${expHeight}px` }}
                          className="w-3.5 rounded-t-sm bg-slate-600/80 transition-all sm:w-4"
                        />
                      </div>
                      <span className="text-[11px] font-medium text-slate-400">
                        {item.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Ausgaben nach Kategorie */}
          <section className="rounded-2xl border border-white/[0.08] bg-[#080D1A] p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Ausgaben nach Kategorie
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">{periodLabel}</p>
              </div>
              <span className="text-xs font-medium text-slate-400 tabular-nums">
                {privacyMode ? '••••' : formatEUR(totalExpense)}
              </span>
            </div>

            {categoryBreakdown.length === 0 ? (
              <div className="flex h-40 items-center justify-center text-xs text-slate-500">
                Keine Ausgaben im ausgewählten Zeitraum.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {categoryBreakdown.slice(0, detailed ? 8 : 4).map((cat) => (
                  <div key={cat.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate text-slate-200">
                        {cat.category}
                      </span>
                      <span className="shrink-0 text-slate-300 tabular-nums">
                        {privacyMode ? '••••' : formatEUR(cat.amount)}{' '}
                        <span className="text-slate-500">· {cat.share}%</span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        style={{ width: `${Math.max(4, cat.share)}%` }}
                        className="h-full rounded-full bg-[#2563EB]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

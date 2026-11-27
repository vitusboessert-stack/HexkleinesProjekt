import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { AccountAsset, NavSection, Transaction } from '../types/finance';
import { CATEGORY_VISUALS } from '../utils/categoryMeta';
import { formatEUR, formatShortDate } from '../utils/format';

interface OverviewSummaryProps {
  bankTotal: number;
  cashTotal: number;
  assets: AccountAsset[];
  transactions: Transaction[];
  privacyMode: boolean;
  onNavigate: (section: NavSection) => void;
  onEditTransaction: (tx: Transaction) => void;
}

export const OverviewSummary: React.FC<OverviewSummaryProps> = ({
  bankTotal,
  cashTotal,
  assets,
  transactions,
  privacyMode,
  onNavigate,
  onEditTransaction,
}) => {
  const gesamtTotal = bankTotal + cashTotal;

  const assetMap = useMemo(() => {
    const map = new Map<string, AccountAsset>();
    for (const a of assets) map.set(a.id, a);
    return map;
  }, [assets]);

  const { monthIncome, monthExpense, monthLabel } = useMemo(() => {
    const sorted = [...transactions].sort((a, b) =>
      b.date.localeCompare(a.date)
    );
    const activeYm = sorted[0]?.date.slice(0, 7) ?? '';
    let inc = 0;
    let exp = 0;
    for (const tx of sorted) {
      if (activeYm && !tx.date.startsWith(activeYm)) continue;
      if (tx.type === 'income') inc += tx.amount;
      else exp += tx.amount;
    }
    let label = 'Aktueller Monat';
    if (activeYm) {
      const [y, m] = activeYm.split('-').map(Number);
      if (y && m) {
        label = new Intl.DateTimeFormat('de-DE', {
          month: 'long',
          year: 'numeric',
        }).format(new Date(y, m - 1, 1));
      }
    }
    return { monthIncome: inc, monthExpense: exp, monthLabel: label };
  }, [transactions]);

  const recentTransactions = useMemo(() => {
    return [...transactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 4);
  }, [transactions]);

  return (
    <div className="space-y-6">
      {/* Minimalist Stand Breakdown */}
      <section className="rounded-2xl border border-white/[0.07] bg-[#070C1A]">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
          <h2 className="text-sm font-semibold text-white">Aktueller Stand</h2>
          <button
            type="button"
            onClick={() => onNavigate('konten')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#60A5FA] hover:text-white transition-colors"
          >
            <span>Konten & Bar</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="divide-y divide-white/[0.05]">
          <div className="flex items-center justify-between px-5 py-3.5">
            <span className="text-sm text-slate-300">Haben (Konten)</span>
            <span className="text-sm font-semibold text-white tabular-nums">
              {privacyMode ? '••••••' : formatEUR(bankTotal)}
            </span>
          </div>
          <div className="flex items-center justify-between px-5 py-3.5">
            <span className="text-sm text-slate-300">Bar & Reserven</span>
            <span className="text-sm font-semibold text-[#93C5FD] tabular-nums">
              {privacyMode ? '••••••' : formatEUR(cashTotal, cashTotal > 0)}
            </span>
          </div>
          <div className="flex items-center justify-between bg-[#09122B]/60 px-5 py-4">
            <span className="text-sm font-semibold text-white">Gesamt</span>
            <span className="text-base font-semibold text-white tabular-nums">
              {privacyMode ? '••••••' : formatEUR(gesamtTotal)}
            </span>
          </div>
        </div>
      </section>

      {/* Minimalist Month Cashflow Summary */}
      <section className="rounded-2xl border border-white/[0.07] bg-[#070C1A]">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
          <h2 className="text-sm font-semibold text-white">{monthLabel}</h2>
          <button
            type="button"
            onClick={() => onNavigate('analyse')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#60A5FA] hover:text-white transition-colors"
          >
            <span>Analyse</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 divide-x divide-white/[0.06]">
          <div className="px-5 py-4">
            <span className="text-xs text-slate-400">Einnahmen</span>
            <p className="mt-1 text-base font-semibold text-emerald-400 tabular-nums">
              {privacyMode ? '••••••' : formatEUR(monthIncome, true)}
            </p>
          </div>
          <div className="px-5 py-4">
            <span className="text-xs text-slate-400">Ausgaben</span>
            <p className="mt-1 text-base font-semibold text-white tabular-nums">
              {privacyMode ? '••••••' : `- ${formatEUR(monthExpense)}`}
            </p>
          </div>
        </div>
      </section>

      {/* Minimalist Recent 4 Movements */}
      <section className="rounded-2xl border border-white/[0.07] bg-[#070C1A]">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
          <h2 className="text-sm font-semibold text-white">Letzte Buchungen</h2>
          <button
            type="button"
            onClick={() => onNavigate('ein_aus')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#60A5FA] hover:text-white transition-colors"
          >
            <span>Ein & Aus</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <p className="px-5 py-8 text-center text-xs text-slate-500">
            Noch keine Buchungen erfasst.
          </p>
        ) : (
          <ul className="divide-y divide-white/[0.05]">
            {recentTransactions.map((tx) => {
              const asset = assetMap.get(tx.assetId);
              const visual = CATEGORY_VISUALS[tx.category];
              const Icon = visual.icon;
              const isIncome = tx.type === 'income';
              return (
                <li key={tx.id}>
                  <button
                    type="button"
                    onClick={() => onEditTransaction(tx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-[#0B1228]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        style={{ backgroundColor: visual.color }}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white"
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-100">
                          {tx.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-400">
                          {asset?.name ?? 'Konto'} · {formatShortDate(tx.date)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-sm font-semibold tabular-nums ${
                        isIncome ? 'text-emerald-400' : 'text-slate-100'
                      }`}
                    >
                      {privacyMode
                        ? '••••••'
                        : isIncome
                          ? formatEUR(tx.amount, true)
                          : `- ${formatEUR(tx.amount)}`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};

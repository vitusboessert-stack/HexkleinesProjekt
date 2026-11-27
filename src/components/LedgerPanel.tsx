import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Play,
  Plus,
  Repeat,
  Search,
} from 'lucide-react';
import {
  AccountAsset,
  RecurringRule,
  Transaction,
  TransactionCategory,
} from '../types/finance';
import { CATEGORY_VISUALS } from '../utils/categoryMeta';
import { formatEUR, formatShortDate } from '../utils/format';
import { FREQUENCY_LABELS } from '../utils/recurring';
import { CategoryDonutChart, DonutCategoryItem } from './CategoryDonutChart';

interface LedgerPanelProps {
  transactions: Transaction[];
  recurringRules: RecurringRule[];
  assets: AccountAsset[];
  selectedMonth: string;
  onChangeMonth: (month: string) => void;
  privacyMode: boolean;
  onAddTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onEditRule: (rule: RecurringRule) => void;
  onExecuteRuleNow: (ruleId: string) => void;
}

export const LedgerPanel: React.FC<LedgerPanelProps> = ({
  transactions,
  recurringRules,
  assets,
  selectedMonth,
  onChangeMonth,
  privacyMode,
  onAddTransaction,
  onEditTransaction,
  onEditRule,
  onExecuteRuleNow,
}) => {
  const [typeFilter, setTypeFilter] = useState<'expense' | 'income'>('expense');
  const [viewTab, setViewTab] = useState<'kategorien' | 'buchungen' | 'repetitiv'>(
    'kategorien'
  );
  const [selectedCategory, setSelectedCategory] =
    useState<TransactionCategory | null>(null);
  const [sourceFilter, setSourceFilter] = useState<'all' | 'bank' | 'cash'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const assetMap = useMemo(() => {
    const map = new Map<string, AccountAsset>();
    for (const a of assets) map.set(a.id, a);
    return map;
  }, [assets]);

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    for (const tx of transactions) {
      set.add(tx.date.slice(0, 7));
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [transactions]);

  const monthParts = useMemo(() => {
    if (selectedMonth === 'all') {
      return { monthName: 'Alle Monate', year: '' };
    }
    const [y, m] = selectedMonth.split('-').map(Number);
    if (!y || !m) return { monthName: selectedMonth, year: '' };
    const date = new Date(y, m - 1, 1);
    const monthName = new Intl.DateTimeFormat('de-DE', {
      month: 'long',
    }).format(date);
    return { monthName, year: String(y) };
  }, [selectedMonth]);

  const stepMonth = (dir: -1 | 1) => {
    if (availableMonths.length === 0) return;
    if (selectedMonth === 'all') {
      onChangeMonth(
        dir === -1
          ? availableMonths[availableMonths.length - 1]
          : availableMonths[0]
      );
      return;
    }
    const idx = availableMonths.indexOf(selectedMonth);
    if (idx === -1) {
      onChangeMonth(availableMonths[availableMonths.length - 1]);
      return;
    }
    const nextIdx = idx + dir;
    if (nextIdx >= 0 && nextIdx < availableMonths.length) {
      onChangeMonth(availableMonths[nextIdx]);
    } else {
      onChangeMonth('all');
    }
  };

  const scopedTransactions = useMemo(() => {
    return [...transactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((tx) => {
        if (tx.type !== typeFilter) return false;
        if (selectedMonth !== 'all' && !tx.date.startsWith(selectedMonth)) {
          return false;
        }
        if (sourceFilter !== 'all') {
          const asset = assetMap.get(tx.assetId);
          if (!asset || asset.kind !== sourceFilter) return false;
        }
        return true;
      });
  }, [transactions, typeFilter, selectedMonth, sourceFilter, assetMap]);

  const totalScoped = useMemo(
    () => scopedTransactions.reduce((sum, tx) => sum + tx.amount, 0),
    [scopedTransactions]
  );

  const categoryItems: DonutCategoryItem[] = useMemo(() => {
    const map = new Map<TransactionCategory, number>();
    for (const tx of scopedTransactions) {
      map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amount);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([category, amount]) => ({
        category,
        amount,
        share: totalScoped > 0 ? Math.round((amount / totalScoped) * 100) : 0,
      }));
  }, [scopedTransactions, totalScoped]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedTransactions.filter((tx) => {
      if (selectedCategory && tx.category !== selectedCategory) return false;
      if (q) {
        const assetName = assetMap.get(tx.assetId)?.name.toLowerCase() ?? '';
        const match =
          tx.title.toLowerCase().includes(q) ||
          tx.category.toLowerCase().includes(q) ||
          assetName.includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [scopedTransactions, selectedCategory, searchQuery, assetMap]);

  const handleExportCSV = () => {
    const headers = ['Datum', 'Titel', 'Typ', 'Kategorie', 'Quelle', 'Betrag_EUR'];
    const rows = filteredTransactions.map((tx) => {
      const asset = assetMap.get(tx.assetId);
      const signed = tx.type === 'income' ? tx.amount : -tx.amount;
      return [
        tx.date,
        `"${tx.title.replace(/"/g, '""')}"`,
        tx.type === 'income' ? 'Einnahme' : 'Ausgabe',
        `"${tx.category}"`,
        `"${asset?.name ?? 'Konto'}"`,
        signed.toFixed(2).replace('.', ','),
      ].join(';');
    });
    const csv = [headers.join(';'), ...rows].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `finanzstand_${typeFilter}_${selectedMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Controls: Ausgaben / Einnahmen + Kategorien / Buchungen / Repetitiv */}
      <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
        <div
          role="tablist"
          aria-label="Ausgaben oder Einnahmen"
          className="inline-flex rounded-xl border border-white/10 bg-[#070C1A] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={typeFilter === 'expense'}
            onClick={() => {
              setTypeFilter('expense');
              setSelectedCategory(null);
            }}
            className={`min-h-[38px] rounded-lg px-5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              typeFilter === 'expense'
                ? 'bg-[#1D3B94] text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Ausgaben
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={typeFilter === 'income'}
            onClick={() => {
              setTypeFilter('income');
              setSelectedCategory(null);
            }}
            className={`min-h-[38px] rounded-lg px-5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              typeFilter === 'income'
                ? 'bg-[#1D3B94] text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Einnahmen
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="tablist"
            aria-label="Ansicht wählen"
            className="inline-flex rounded-xl border border-white/10 bg-[#070C1A] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewTab === 'kategorien'}
              onClick={() => setViewTab('kategorien')}
              className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewTab === 'kategorien'
                  ? 'bg-[#132663] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Kategorien
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewTab === 'buchungen'}
              onClick={() => setViewTab('buchungen')}
              className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewTab === 'buchungen'
                  ? 'bg-[#132663] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Buchungen
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewTab === 'repetitiv'}
              onClick={() => setViewTab('repetitiv')}
              className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewTab === 'repetitiv'
                  ? 'bg-[#132663] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Repetitiv
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            disabled={filteredTransactions.length === 0}
            aria-label="CSV exportieren"
            title="CSV exportieren"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#070C1A] text-slate-300 transition-colors hover:border-white/25 hover:text-white disabled:opacity-40"
          >
            <Download className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Donut Card + Month Stepper */}
        <section className="rounded-2xl border border-white/[0.07] bg-[#070C1A] p-6 lg:col-span-5">
          <CategoryDonutChart
            items={categoryItems}
            totalAmount={totalScoped}
            titleLabel={typeFilter === 'expense' ? 'Ausgaben' : 'Einnahmen'}
            selectedCategory={selectedCategory}
            onSelectCategory={(cat) => {
              setSelectedCategory(cat);
              if (cat) setViewTab('buchungen');
            }}
            privacyMode={privacyMode}
          />

          <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-4">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              aria-label="Vorheriger Monat"
              className="flex h-10 w-10 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() =>
                onChangeMonth(
                  selectedMonth === 'all' && availableMonths.length > 0
                    ? availableMonths[availableMonths.length - 1]
                    : 'all'
                )
              }
              className="flex flex-col items-center text-center"
            >
              <span className="text-base font-medium text-white">
                {monthParts.monthName}
              </span>
              {monthParts.year && (
                <span className="text-xs text-slate-400 tabular-nums">
                  {monthParts.year}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => stepMonth(1)}
              aria-label="Nächster Monat"
              className="flex h-10 w-10 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </section>

        {/* Right Column */}
        <section className="rounded-2xl border border-white/[0.07] bg-[#070C1A] lg:col-span-7">
          {viewTab === 'kategorien' && (
            <>
              <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
                <h2 className="text-sm font-semibold text-white">
                  {typeFilter === 'expense'
                    ? 'Ausgaben nach Kategorie'
                    : 'Einnahmen nach Kategorie'}
                </h2>
                <select
                  aria-label="Quelle filtern"
                  value={sourceFilter}
                  onChange={(e) =>
                    setSourceFilter(e.target.value as 'all' | 'bank' | 'cash')
                  }
                  className="h-9 rounded-lg border border-white/10 bg-[#050814] px-2.5 text-base sm:text-xs text-slate-200 focus:border-[#3B82F6] focus:outline-none"
                >
                  <option value="all">Alle Quellen</option>
                  <option value="bank">Nur Konto</option>
                  <option value="cash">Nur Bar</option>
                </select>
              </div>

              {categoryItems.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <p className="text-sm text-slate-400">
                    Keine Einträge für diesen Zeitraum.
                  </p>
                  <button
                    type="button"
                    onClick={onAddTransaction}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#1D3B94] px-4 py-2 text-xs font-medium text-white hover:bg-[#254EC4]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Buchung erfassen</span>
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-white/[0.05]">
                  {categoryItems.map((item) => {
                    const visual = CATEGORY_VISUALS[item.category];
                    const Icon = visual.icon;
                    return (
                      <li key={item.category}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCategory(item.category);
                            setViewTab('buchungen');
                          }}
                          className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-[#0B1228]"
                        >
                          <div className="flex min-w-0 items-center gap-3.5">
                            <span
                              style={{ backgroundColor: visual.color }}
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white"
                            >
                              <Icon className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-slate-100">
                                {item.category}
                              </p>
                              <p className="text-xs text-slate-400 tabular-nums">
                                {item.share}%
                              </p>
                            </div>
                          </div>

                          <span className="shrink-0 text-sm font-semibold text-white tabular-nums">
                            {privacyMode
                              ? '••••••'
                              : typeFilter === 'income'
                                ? formatEUR(item.amount, true)
                                : formatEUR(item.amount)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}

          {viewTab === 'buchungen' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-3.5">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buchungen suchen..."
                    aria-label="Buchungen suchen"
                    className="h-10 w-full rounded-lg border border-white/10 bg-[#050814] pr-3 pl-9 text-base sm:text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  {selectedCategory && (
                    <button
                      type="button"
                      onClick={() => setSelectedCategory(null)}
                      className="h-9 rounded-lg border border-[#3B82F6]/50 bg-[#1D3B94]/40 px-2.5 text-xs font-medium text-white hover:bg-[#1D3B94]/70"
                    >
                      {CATEGORY_VISUALS[selectedCategory].shortLabel} ×
                    </button>
                  )}

                  <select
                    aria-label="Quelle filtern"
                    value={sourceFilter}
                    onChange={(e) =>
                      setSourceFilter(e.target.value as 'all' | 'bank' | 'cash')
                    }
                    className="h-10 rounded-lg border border-white/10 bg-[#050814] px-2.5 text-base sm:text-xs text-slate-200 focus:border-[#3B82F6] focus:outline-none"
                  >
                    <option value="all">Alle Quellen</option>
                    <option value="bank">Nur Konto</option>
                    <option value="cash">Nur Bar</option>
                  </select>
                </div>
              </div>

              {filteredTransactions.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <p className="text-sm text-slate-400">
                    Keine passenden Buchungen gefunden.
                  </p>
                  <button
                    type="button"
                    onClick={onAddTransaction}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#1D3B94] px-4 py-2 text-xs font-medium text-white hover:bg-[#254EC4]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Neue Buchung</span>
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-white/[0.05]">
                  {filteredTransactions.map((tx) => {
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
                          <div className="flex min-w-0 items-center gap-3.5">
                            <span
                              style={{ backgroundColor: visual.color }}
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white"
                            >
                              <Icon className="h-4 w-4" />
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
            </>
          )}

          {viewTab === 'repetitiv' && (
            <>
              <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Wiederkehrende Buchungen & Sparpläne
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Automatische Abbuchungen, Einnahmen und Sparplan-Abrechnungen
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onAddTransaction}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#1D3B94] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#254EC4] whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Neu</span>
                </button>
              </div>

              {recurringRules.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <p className="text-sm text-slate-400">
                    Noch keine Daueraufträge oder Sparpläne angelegt.
                  </p>
                  <button
                    type="button"
                    onClick={onAddTransaction}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#1D3B94] px-4 py-2 text-xs font-medium text-white hover:bg-[#254EC4]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Dauerauftrag / Sparplan erstellen</span>
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-white/[0.05]">
                  {recurringRules.map((rule) => {
                    const source = assetMap.get(rule.assetId);
                    const target = rule.targetAssetId
                      ? assetMap.get(rule.targetAssetId)
                      : null;
                    const visual = CATEGORY_VISUALS[rule.category];
                    const Icon = visual.icon;
                    const isIncome = rule.kind === 'income';
                    const isSparplan = rule.kind === 'sparplan';

                    return (
                      <li
                        key={rule.id}
                        className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#0B1228]"
                      >
                        <button
                          type="button"
                          onClick={() => onEditRule(rule)}
                          className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                        >
                          <span
                            style={{ backgroundColor: visual.color }}
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white ${
                              !rule.active ? 'opacity-40' : ''
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p
                                className={`truncate text-sm font-medium ${
                                  rule.active ? 'text-slate-100' : 'text-slate-500'
                                }`}
                              >
                                {isSparplan ? `Sparplan: ${rule.title}` : rule.title}
                              </p>
                              {!rule.active && (
                                <span className="text-[11px] text-slate-500">
                                  · Pausiert
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-xs text-slate-400">
                              <Repeat className="mr-1 inline h-3 w-3 text-[#60A5FA]" />
                              {FREQUENCY_LABELS[rule.frequency]} ·{' '}
                              {source?.name ?? 'Konto'}
                              {target ? ` → ${target.name}` : ''} · Nächste:{' '}
                              {formatShortDate(rule.nextDate)}
                            </p>
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center gap-3">
                          <span
                            className={`text-sm font-semibold tabular-nums ${
                              isIncome
                                ? 'text-emerald-400'
                                : isSparplan
                                  ? 'text-[#60A5FA]'
                                  : 'text-slate-100'
                            }`}
                          >
                            {privacyMode
                              ? '••••••'
                              : isIncome
                                ? formatEUR(rule.amount, true)
                                : `- ${formatEUR(rule.amount)}`}
                          </span>

                          <button
                            type="button"
                            onClick={() => onExecuteRuleNow(rule.id)}
                            title={
                              isSparplan
                                ? 'Sparplan jetzt abrechnen'
                                : 'Jetzt buchen'
                            }
                            aria-label={`${rule.title} jetzt ausführen`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#050814] text-slate-300 transition-colors hover:border-[#3B82F6] hover:text-white"
                          >
                            <Play className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
};

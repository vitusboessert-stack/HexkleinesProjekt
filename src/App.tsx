import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Landmark,
  LayoutGrid,
  Plus,
} from 'lucide-react';
import { AccountsAndCashPanel } from './components/AccountsAndCashPanel';
import { AssetModal } from './components/AssetModal';
import { CashflowAnalytics } from './components/CashflowAnalytics';
import { DeutscheBalanceHero } from './components/DeutscheBalanceHero';
import { LedgerPanel } from './components/LedgerPanel';
import { OverviewSummary } from './components/OverviewSummary';
import { TransactionModal } from './components/TransactionModal';
import { DEFAULT_FINANCE_STATE } from './data/defaultData';
import {
  AccountAsset,
  AssetKind,
  BalanceViewMode,
  FinanceState,
  NavSection,
  RecurringRule,
  Transaction,
} from './types/finance';
import { getTodayISO } from './utils/format';
import { executeRuleNow, processDueRecurringRules } from './utils/recurring';

const STORAGE_KEY = 'finanzstand_state_v1';

function loadInitialState(): FinanceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return processDueRecurringRules(DEFAULT_FINANCE_STATE);
    const parsed = JSON.parse(raw) as Partial<FinanceState>;
    if (Array.isArray(parsed.assets) && Array.isArray(parsed.transactions)) {
      const normalized: FinanceState = {
        assets: parsed.assets,
        transactions: parsed.transactions,
        recurringRules: Array.isArray(parsed.recurringRules)
          ? parsed.recurringRules
          : DEFAULT_FINANCE_STATE.recurringRules,
        privacyMode: Boolean(parsed.privacyMode),
      };
      return processDueRecurringRules(normalized);
    }
  } catch {
    // Fallback cleanly to default state
  }
  return processDueRecurringRules(DEFAULT_FINANCE_STATE);
}

export default function App() {
  const [state, setState] = useState<FinanceState>(loadInitialState);
  const [viewMode, setViewMode] = useState<BalanceViewMode>('haben');
  const [activeNav, setActiveNav] = useState<NavSection>('uebersicht');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [logoFailed, setLogoFailed] = useState(false);

  // Modals
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [editingRule, setEditingRule] = useState<RecurringRule | null>(null);

  const [assetModalOpen, setAssetModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<AccountAsset | null>(null);
  const [defaultAssetKind, setDefaultAssetKind] = useState<AssetKind>('bank');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  const { bankTotal, cashTotal, bankCount, cashCount } = useMemo(() => {
    let bank = 0;
    let cash = 0;
    let bCount = 0;
    let cCount = 0;
    for (const a of state.assets) {
      if (a.kind === 'bank') {
        bank += a.balance;
        bCount += 1;
      } else {
        cash += a.balance;
        cCount += 1;
      }
    }
    return {
      bankTotal: bank,
      cashTotal: cash,
      bankCount: bCount,
      cashCount: cCount,
    };
  }, [state.assets]);

  const handleTogglePrivacy = () => {
    setState((prev) => ({ ...prev, privacyMode: !prev.privacyMode }));
  };

  const handleOpenNewTx = () => {
    setEditingTx(null);
    setEditingRule(null);
    setTxModalOpen(true);
  };

  const handleOpenEditTx = (tx: Transaction) => {
    setEditingRule(null);
    setEditingTx(tx);
    setTxModalOpen(true);
  };

  const handleOpenEditRule = (rule: RecurringRule) => {
    setEditingTx(null);
    setEditingRule(rule);
    setTxModalOpen(true);
  };

  const handleSaveTx = (
    data: Omit<Transaction, 'id'>,
    options: { syncBalance: boolean; id?: string }
  ) => {
    setState((prev) => {
      let nextAssets = [...prev.assets];
      let nextTransactions = [...prev.transactions];

      const applyDelta = (
        assetsList: AccountAsset[],
        assetId: string,
        delta: number
      ) =>
        assetsList.map((a) =>
          a.id === assetId
            ? {
                ...a,
                balance: Math.round((a.balance + delta) * 100) / 100,
                updatedAt: getTodayISO(),
              }
            : a
        );

      if (options.id) {
        const oldTx = prev.transactions.find((t) => t.id === options.id);
        if (oldTx && options.syncBalance) {
          const reverseDelta =
            oldTx.type === 'income' ? -oldTx.amount : oldTx.amount;
          nextAssets = applyDelta(nextAssets, oldTx.assetId, reverseDelta);
        }
        nextTransactions = nextTransactions.map((t) =>
          t.id === options.id ? { ...data, id: options.id } : t
        );
      } else {
        const newTx: Transaction = {
          ...data,
          id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        };
        nextTransactions = [newTx, ...nextTransactions];
      }

      if (options.syncBalance) {
        const newDelta = data.type === 'income' ? data.amount : -data.amount;
        nextAssets = applyDelta(nextAssets, data.assetId, newDelta);
      }

      return {
        ...prev,
        assets: nextAssets,
        transactions: nextTransactions,
      };
    });
  };

  const handleDeleteTx = (id: string, syncBalance: boolean) => {
    setState((prev) => {
      const target = prev.transactions.find((t) => t.id === id);
      let nextAssets = prev.assets;
      if (target && syncBalance) {
        const reverseDelta =
          target.type === 'income' ? -target.amount : target.amount;
        nextAssets = prev.assets.map((a) =>
          a.id === target.assetId
            ? {
                ...a,
                balance: Math.round((a.balance + reverseDelta) * 100) / 100,
                updatedAt: getTodayISO(),
              }
            : a
        );
      }
      return {
        ...prev,
        assets: nextAssets,
        transactions: prev.transactions.filter((t) => t.id !== id),
      };
    });
  };

  const handleSaveRule = (
    data: Omit<RecurringRule, 'id'>,
    id?: string
  ) => {
    setState((prev) => {
      const nextRules = id
        ? prev.recurringRules.map((r) => (r.id === id ? { ...data, id } : r))
        : [
            {
              ...data,
              id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            },
            ...prev.recurringRules,
          ];
      return processDueRecurringRules({
        ...prev,
        recurringRules: nextRules,
      });
    });
  };

  const handleDeleteRule = (id: string) => {
    setState((prev) => ({
      ...prev,
      recurringRules: prev.recurringRules.filter((r) => r.id !== id),
    }));
  };

  const handleExecuteRuleNow = (ruleId: string) => {
    setState((prev) => executeRuleNow(prev, ruleId));
  };

  const handleOpenAddAsset = (kind: AssetKind) => {
    setEditingAsset(null);
    setDefaultAssetKind(kind);
    setAssetModalOpen(true);
  };

  const handleOpenEditAsset = (asset: AccountAsset) => {
    setEditingAsset(asset);
    setDefaultAssetKind(asset.kind);
    setAssetModalOpen(true);
  };

  const handleSaveAsset = (
    data: Omit<AccountAsset, 'id' | 'updatedAt'>,
    id?: string
  ) => {
    setState((prev) => {
      if (id) {
        return {
          ...prev,
          assets: prev.assets.map((a) =>
            a.id === id ? { ...a, ...data, updatedAt: getTodayISO() } : a
          ),
        };
      }
      const newAsset: AccountAsset = {
        ...data,
        id: `${data.kind}-${Date.now()}`,
        updatedAt: getTodayISO(),
      };
      return {
        ...prev,
        assets: [...prev.assets, newAsset],
      };
    });
  };

  const handleDeleteAsset = (id: string) => {
    setState((prev) => ({
      ...prev,
      assets: prev.assets.filter((a) => a.id !== id),
    }));
  };

  const navItems: {
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'uebersicht', label: 'Übersicht', icon: LayoutGrid },
    { id: 'ein_aus', label: 'Ein & Aus', icon: ArrowLeftRight },
    { id: 'konten', label: 'Konten & Bar', icon: Landmark },
    { id: 'analyse', label: 'Analyse', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-[#05070B] text-slate-100 pb-24">
      {/* Ultra-minimalist Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#05070B]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setActiveNav('uebersicht')}
            className="flex items-center gap-3 text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#3B82F6] rounded-md"
          >
            {!logoFailed ? (
              <img
                src="/assets/aistudio/Vitus_Boe_Daniel_Dalen-compressed_0bf7cfcf.png"
                alt="Finanzstand Logo"
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="h-7 w-7 rounded-full object-cover shrink-0"
              />
            ) : (
              <span
                aria-hidden="true"
                className="h-7 w-7 rounded-full bg-gradient-to-br from-[#007AFF] to-[#0055D4] shrink-0"
              />
            )}
            <span className="text-base font-semibold tracking-tight">
              Finanzstand
            </span>
          </button>

          <button
            type="button"
            onClick={handleOpenNewTx}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#1D3B94] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#254EC4] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Buchung</span>
          </button>
        </div>
      </header>

      {/* Main Content — Strict Per-Category Views */}
      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
        {activeNav === 'uebersicht' && (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-5">
              <DeutscheBalanceHero
                bankTotal={bankTotal}
                cashTotal={cashTotal}
                bankCount={bankCount}
                cashCount={cashCount}
                viewMode={viewMode}
                onChangeViewMode={setViewMode}
                privacyMode={state.privacyMode}
                onTogglePrivacy={handleTogglePrivacy}
                onAddTransaction={handleOpenNewTx}
                onAddCash={() => handleOpenAddAsset('cash')}
                onAddBank={() => handleOpenAddAsset('bank')}
              />
            </div>

            <div className="lg:col-span-7">
              <OverviewSummary
                bankTotal={bankTotal}
                cashTotal={cashTotal}
                assets={state.assets}
                transactions={state.transactions}
                privacyMode={state.privacyMode}
                onNavigate={setActiveNav}
                onEditTransaction={handleOpenEditTx}
              />
            </div>
          </div>
        )}

        {activeNav === 'ein_aus' && (
          <LedgerPanel
            transactions={state.transactions}
            recurringRules={state.recurringRules}
            assets={state.assets}
            selectedMonth={selectedMonth}
            onChangeMonth={setSelectedMonth}
            privacyMode={state.privacyMode}
            onAddTransaction={handleOpenNewTx}
            onEditTransaction={handleOpenEditTx}
            onEditRule={handleOpenEditRule}
            onExecuteRuleNow={handleExecuteRuleNow}
          />
        )}

        {activeNav === 'konten' && (
          <AccountsAndCashPanel
            assets={state.assets}
            privacyMode={state.privacyMode}
            onAddAsset={handleOpenAddAsset}
            onEditAsset={handleOpenEditAsset}
          />
        )}

        {activeNav === 'analyse' && (
          <CashflowAnalytics
            transactions={state.transactions}
            selectedMonth={selectedMonth}
            privacyMode={state.privacyMode}
            detailed
          />
        )}
      </main>

      {/* Fixed Bottom Task Bar */}
      <nav
        aria-label="Task Bar"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-white/[0.08] bg-[#060B18]/95 backdrop-blur-md"
      >
        <div className="mx-auto grid h-16 max-w-2xl grid-cols-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'text-[#60A5FA]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      <TransactionModal
        isOpen={txModalOpen}
        editingTransaction={editingTx}
        editingRule={editingRule}
        assets={state.assets}
        onClose={() => setTxModalOpen(false)}
        onSaveTransaction={handleSaveTx}
        onDeleteTransaction={handleDeleteTx}
        onSaveRule={handleSaveRule}
        onDeleteRule={handleDeleteRule}
      />

      <AssetModal
        isOpen={assetModalOpen}
        editingAsset={editingAsset}
        defaultKind={defaultAssetKind}
        onClose={() => setAssetModalOpen(false)}
        onSave={handleSaveAsset}
        onDelete={handleDeleteAsset}
      />
    </div>
  );
}

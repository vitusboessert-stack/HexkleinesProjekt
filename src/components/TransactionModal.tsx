import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { TRANSACTION_CATEGORIES } from '../data/defaultData';
import {
  AccountAsset,
  RecurringFrequency,
  RecurringKind,
  RecurringRule,
  Transaction,
  TransactionCategory,
  TransactionType,
} from '../types/finance';
import { getTodayISO } from '../utils/format';

interface TransactionModalProps {
  isOpen: boolean;
  editingTransaction: Transaction | null;
  editingRule: RecurringRule | null;
  assets: AccountAsset[];
  onClose: () => void;
  onSaveTransaction: (
    data: Omit<Transaction, 'id'>,
    options: { syncBalance: boolean; id?: string }
  ) => void;
  onDeleteTransaction?: (id: string, syncBalance: boolean) => void;
  onSaveRule: (
    data: Omit<RecurringRule, 'id'>,
    id?: string
  ) => void;
  onDeleteRule?: (id: string) => void;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  editingTransaction,
  editingRule,
  assets,
  onClose,
  onSaveTransaction,
  onDeleteTransaction,
  onSaveRule,
  onDeleteRule,
}) => {
  const [mode, setMode] = useState<'once' | 'recurring'>('once');
  const [kind, setKind] = useState<RecurringKind>('expense');
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [category, setCategory] = useState<TransactionCategory>('Lebensmittel');
  const [assetId, setAssetId] = useState('');
  const [targetAssetId, setTargetAssetId] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [syncBalance, setSyncBalance] = useState(true);
  const [active, setActive] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingRule) {
      setMode('recurring');
      setKind(editingRule.kind);
      setTitle(editingRule.title);
      setAmountInput(editingRule.amount.toFixed(2).replace('.', ','));
      setCategory(editingRule.category);
      setAssetId(editingRule.assetId);
      setTargetAssetId(editingRule.targetAssetId ?? '');
      setDate(editingRule.nextDate);
      setFrequency(editingRule.frequency);
      setActive(editingRule.active);
    } else if (editingTransaction) {
      setMode('once');
      setKind(editingTransaction.type);
      setTitle(editingTransaction.title);
      setAmountInput(editingTransaction.amount.toFixed(2).replace('.', ','));
      setCategory(editingTransaction.category);
      setAssetId(editingTransaction.assetId);
      setTargetAssetId('');
      setDate(editingTransaction.date);
      setSyncBalance(true);
    } else {
      setMode('once');
      setKind('expense');
      setTitle('');
      setAmountInput('');
      setCategory('Lebensmittel');
      setAssetId(assets[0]?.id ?? '');
      setTargetAssetId(assets.find((a) => a.id !== assets[0]?.id)?.id ?? '');
      setDate(getTodayISO());
      setFrequency('monthly');
      setSyncBalance(true);
      setActive(true);
    }
  }, [isOpen, editingTransaction, editingRule, assets]);

  if (!isOpen) return null;

  const isEditingAny = Boolean(editingTransaction || editingRule);

  const handleKindChange = (nextKind: RecurringKind) => {
    setKind(nextKind);
    if (nextKind === 'income') {
      if (category === 'Lebensmittel' || category === 'Wohnen & Miete' || category === 'Sparen & Anlage') {
        setCategory('Gehalt & Lohn');
      }
    } else if (nextKind === 'sparplan') {
      setCategory('Sparen & Anlage');
    } else {
      if (category === 'Gehalt & Lohn' || category === 'Nebeneinkünfte') {
        setCategory('Lebensmittel');
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(amountInput.replace(/\./g, '').replace(',', '.'));
    if (!title.trim()) {
      setError('Bitte einen Titel eingeben.');
      return;
    }
    if (isNaN(parsed) || parsed <= 0) {
      setError('Bitte einen gültigen Betrag größer 0,00 € eingeben.');
      return;
    }
    if (!assetId) {
      setError('Bitte ein Konto oder einen Bar-Posten auswählen.');
      return;
    }

    const rounded = Math.round(parsed * 100) / 100;

    if (mode === 'recurring') {
      onSaveRule(
        {
          title: title.trim(),
          amount: rounded,
          kind,
          frequency,
          category: kind === 'sparplan' ? 'Sparen & Anlage' : category,
          assetId,
          targetAssetId:
            kind === 'sparplan' && targetAssetId && targetAssetId !== assetId
              ? targetAssetId
              : undefined,
          nextDate: date,
          active,
        },
        editingRule?.id
      );
      onClose();
      return;
    }

    const txType: TransactionType = kind === 'income' ? 'income' : 'expense';
    onSaveTransaction(
      {
        title: title.trim(),
        amount: rounded,
        type: txType,
        category: kind === 'sparplan' ? 'Sparen & Anlage' : category,
        assetId,
        date,
      },
      {
        syncBalance,
        id: editingTransaction?.id,
      }
    );
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-white/10 bg-[#070C1D] p-6 shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
          <h2 id="tx-modal-title" className="text-base font-semibold text-white">
            {editingRule
              ? 'Dauerauftrag / Sparplan bearbeiten'
              : editingTransaction
                ? 'Buchung bearbeiten'
                : 'Neue Buchung'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Dialog schließen"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Mode Toggle: Einmalig vs Wiederkehrend (only when creating new) */}
          {!isEditingAny && (
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-[#040712] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('once');
                  if (kind === 'sparplan') setKind('expense');
                }}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                  mode === 'once'
                    ? 'bg-[#132663] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Einmalig
              </button>
              <button
                type="button"
                onClick={() => setMode('recurring')}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                  mode === 'recurring'
                    ? 'bg-[#132663] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Repetitiv / Sparplan
              </button>
            </div>
          )}

          {/* Type Switch */}
          <div
            className={`grid gap-1 rounded-xl border border-white/10 bg-[#040712] p-1 ${
              mode === 'recurring' ? 'grid-cols-3' : 'grid-cols-2'
            }`}
          >
            <button
              type="button"
              onClick={() => handleKindChange('expense')}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                kind === 'expense'
                  ? 'bg-[#1D3B94] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Ausgabe (-)
            </button>
            <button
              type="button"
              onClick={() => handleKindChange('income')}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                kind === 'income'
                  ? 'bg-emerald-600/90 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Einnahme (+)
            </button>
            {mode === 'recurring' && (
              <button
                type="button"
                onClick={() => handleKindChange('sparplan')}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                  kind === 'sparplan'
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Sparplan
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tx-amount"
                className="block text-xs font-medium text-slate-300"
              >
                Betrag (EUR)
              </label>
              <input
                id="tx-amount"
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-[#040712] px-3.5 text-base font-semibold text-white tabular-nums placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="tx-date"
                className="block text-xs font-medium text-slate-300"
              >
                {mode === 'recurring' ? 'Nächste Ausführung' : 'Datum'}
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-[#040712] px-3.5 text-base text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tx-title"
              className="block text-xs font-medium text-slate-300"
            >
              Titel
            </label>
            <input
              id="tx-title"
              type="text"
              placeholder={
                kind === 'sparplan'
                  ? 'z. B. ETF-Sparplan, Rücklage'
                  : mode === 'recurring'
                    ? 'z. B. Fitnessstudio, Geld von Oma'
                    : 'z. B. Supermarkt, Gehalt'
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-[#040712] px-3.5 text-base text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
            />
          </div>

          {mode === 'recurring' && (
            <div>
              <label
                htmlFor="tx-frequency"
                className="block text-xs font-medium text-slate-300"
              >
                Rhythmus
              </label>
              <select
                id="tx-frequency"
                value={frequency}
                onChange={(e) =>
                  setFrequency(e.target.value as RecurringFrequency)
                }
                className="mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-[#040712] px-3 text-base text-white focus:border-[#3B82F6] focus:outline-none"
              >
                <option value="weekly">Wöchentlich</option>
                <option value="monthly">Monatlich</option>
                <option value="quarterly">Vierteljährlich</option>
                <option value="yearly">Jährlich</option>
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tx-asset"
                className="block text-xs font-medium text-slate-300"
              >
                {kind === 'sparplan' ? 'Abbuchen von' : 'Konto / Bar'}
              </label>
              <select
                id="tx-asset"
                value={assetId}
                onChange={(e) => setAssetId(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-[#040712] px-3 text-base text-white focus:border-[#3B82F6] focus:outline-none"
              >
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.kind === 'cash' ? 'Bar' : 'Konto'})
                  </option>
                ))}
              </select>
            </div>

            {kind === 'sparplan' && mode === 'recurring' ? (
              <div>
                <label
                  htmlFor="tx-target-asset"
                  className="block text-xs font-medium text-slate-300"
                >
                  Zielkonto (optional)
                </label>
                <select
                  id="tx-target-asset"
                  value={targetAssetId}
                  onChange={(e) => setTargetAssetId(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-[#040712] px-3 text-base text-white focus:border-[#3B82F6] focus:outline-none"
                >
                  <option value="">Externes Depot / Anlage</option>
                  {assets
                    .filter((a) => a.id !== assetId)
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                </select>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="tx-category"
                  className="block text-xs font-medium text-slate-300"
                >
                  Kategorie
                </label>
                <select
                  id="tx-category"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as TransactionCategory)
                  }
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-[#040712] px-3 text-base text-white focus:border-[#3B82F6] focus:outline-none"
                >
                  {TRANSACTION_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {mode === 'once' ? (
            <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={syncBalance}
                onChange={(e) => setSyncBalance(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-[#040712] accent-[#2563EB]"
              />
              <span>Konto- / Barbestand automatisch anpassen</span>
            </label>
          ) : (
            <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-[#040712] accent-[#2563EB]"
              />
              <span>Automatisch zum Fälligkeitsdatum ausführen</span>
            </label>
          )}

          {error && (
            <p className="text-xs font-medium text-rose-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
            {editingTransaction && onDeleteTransaction ? (
              <button
                type="button"
                onClick={() => {
                  onDeleteTransaction(editingTransaction.id, syncBalance);
                  onClose();
                }}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Löschen</span>
              </button>
            ) : editingRule && onDeleteRule ? (
              <button
                type="button"
                onClick={() => {
                  onDeleteRule(editingRule.id);
                  onClose();
                }}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Löschen</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] rounded-xl border border-white/10 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.05] hover:text-white"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-xl bg-[#1D3B94] px-5 py-2 text-xs font-semibold text-white hover:bg-[#254EC4]"
              >
                Speichern
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

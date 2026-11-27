import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { TRANSACTION_CATEGORIES } from '../data/defaultData';
import {
  AccountAsset,
  Transaction,
  TransactionCategory,
  TransactionType,
} from '../types/finance';
import { getTodayISO } from '../utils/format';

interface TransactionModalProps {
  isOpen: boolean;
  editingTransaction: Transaction | null;
  assets: AccountAsset[];
  onClose: () => void;
  onSave: (
    data: Omit<Transaction, 'id'>,
    options: { syncBalance: boolean; id?: string }
  ) => void;
  onDelete?: (id: string, syncBalance: boolean) => void;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  editingTransaction,
  assets,
  onClose,
  onSave,
  onDelete,
}) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [category, setCategory] = useState<TransactionCategory>('Lebensmittel');
  const [assetId, setAssetId] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [note, setNote] = useState('');
  const [syncBalance, setSyncBalance] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingTransaction) {
      setType(editingTransaction.type);
      setTitle(editingTransaction.title);
      setAmountInput(editingTransaction.amount.toFixed(2).replace('.', ','));
      setCategory(editingTransaction.category);
      setAssetId(editingTransaction.assetId);
      setDate(editingTransaction.date);
      setNote(editingTransaction.note ?? '');
      setSyncBalance(true);
    } else {
      setType('expense');
      setTitle('');
      setAmountInput('');
      setCategory('Lebensmittel');
      setAssetId(assets[0]?.id ?? '');
      setDate(getTodayISO());
      setNote('');
      setSyncBalance(true);
    }
  }, [isOpen, editingTransaction, assets]);

  if (!isOpen) return null;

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

    onSave(
      {
        title: title.trim(),
        amount: Math.round(parsed * 100) / 100,
        type,
        category,
        assetId,
        date,
        note: note.trim() || undefined,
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="w-full max-w-md rounded-t-3xl border border-white/12 bg-[#080F24] p-6 shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
          <h2 id="tx-modal-title" className="text-base font-semibold text-white">
            {editingTransaction ? 'Buchung bearbeiten' : 'Neue Buchung erfassen'}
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
          {/* Type Switch */}
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-[#050814] p-1">
            <button
              type="button"
              onClick={() => {
                setType('expense');
                if (category === 'Gehalt & Lohn' || category === 'Nebeneinkünfte') {
                  setCategory('Lebensmittel');
                }
              }}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                type === 'expense'
                  ? 'bg-[#1D3B94] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Ausgabe (-)
            </button>
            <button
              type="button"
              onClick={() => {
                setType('income');
                if (category === 'Lebensmittel' || category === 'Wohnen & Miete') {
                  setCategory('Gehalt & Lohn');
                }
              }}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                type === 'income'
                  ? 'bg-emerald-600/90 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Einnahme (+)
            </button>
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
                className="mt-1.5 h-11 w-full rounded-xl border border-white/12 bg-[#050814] px-3.5 text-sm font-semibold text-white tabular-nums placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="tx-date"
                className="block text-xs font-medium text-slate-300"
              >
                Datum
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-white/12 bg-[#050814] px-3.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tx-title"
              className="block text-xs font-medium text-slate-300"
            >
              Titel / Verwendungszweck
            </label>
            <input
              id="tx-title"
              type="text"
              placeholder="z. B. Gehalt, Supermarkt, Bäcker..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-white/12 bg-[#050814] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tx-asset"
                className="block text-xs font-medium text-slate-300"
              >
                Konto / Barbestand
              </label>
              <select
                id="tx-asset"
                value={assetId}
                onChange={(e) => setAssetId(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-white/12 bg-[#050814] px-3 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              >
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.kind === 'cash' ? 'Bar' : 'Konto'})
                  </option>
                ))}
              </select>
            </div>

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
                className="mt-1.5 h-11 w-full rounded-xl border border-white/12 bg-[#050814] px-3 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              >
                {TRANSACTION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={syncBalance}
              onChange={(e) => setSyncBalance(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-[#050814] accent-[#2563EB]"
            />
            <span>Konto- / Barbestand automatisch anpassen</span>
          </label>

          {error && (
            <p className="text-xs font-medium text-rose-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
            {editingTransaction && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingTransaction.id, syncBalance);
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
                className="min-h-[42px] rounded-xl border border-white/12 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.05] hover:text-white"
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

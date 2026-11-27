import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { AccountAsset, AssetKind } from '../types/finance';

interface AssetModalProps {
  isOpen: boolean;
  editingAsset: AccountAsset | null;
  defaultKind: AssetKind;
  onClose: () => void;
  onSave: (
    data: Omit<AccountAsset, 'id' | 'updatedAt'>,
    id?: string
  ) => void;
  onDelete?: (id: string) => void;
}

export const AssetModal: React.FC<AssetModalProps> = ({
  isOpen,
  editingAsset,
  defaultKind,
  onClose,
  onSave,
  onDelete,
}) => {
  const [kind, setKind] = useState<AssetKind>(defaultKind);
  const [name, setName] = useState('');
  const [balanceInput, setBalanceInput] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingAsset) {
      setKind(editingAsset.kind);
      setName(editingAsset.name);
      setBalanceInput(editingAsset.balance.toFixed(2).replace('.', ','));
    } else {
      setKind(defaultKind);
      setName('');
      setBalanceInput('0,00');
    }
  }, [isOpen, editingAsset, defaultKind]);

  if (!isOpen) return null;

  const adjustBalance = (delta: number) => {
    const current =
      parseFloat(balanceInput.replace(/\./g, '').replace(',', '.')) || 0;
    const next = Math.max(0, Math.round((current + delta) * 100) / 100);
    setBalanceInput(next.toFixed(2).replace('.', ','));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(balanceInput.replace(/\./g, '').replace(',', '.'));
    if (!name.trim()) {
      setError('Bitte einen Namen eingeben.');
      return;
    }
    if (isNaN(parsed)) {
      setError('Bitte einen gültigen Betrag eingeben.');
      return;
    }
    onSave(
      {
        name: name.trim(),
        kind,
        balance: Math.round(parsed * 100) / 100,
      },
      editingAsset?.id
    );
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="asset-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="w-full max-w-md rounded-t-3xl border border-white/10 bg-[#070C1D] p-6 shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
          <h2 id="asset-modal-title" className="text-base font-semibold text-white">
            {editingAsset
              ? editingAsset.kind === 'bank'
                ? 'Konto bearbeiten'
                : 'Barbestand bearbeiten'
              : kind === 'bank'
                ? 'Neues Konto'
                : 'Neuer Bar-Posten'}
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
          {!editingAsset && (
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-[#040712] p-1">
              <button
                type="button"
                onClick={() => setKind('bank')}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                  kind === 'bank'
                    ? 'bg-[#1D3B94] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Konto (Haben)
              </button>
              <button
                type="button"
                onClick={() => setKind('cash')}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                  kind === 'cash'
                    ? 'bg-[#1D3B94] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Bar & Reserve
              </button>
            </div>
          )}

          <div>
            <label
              htmlFor="asset-name"
              className="block text-xs font-medium text-slate-300"
            >
              Name
            </label>
            <input
              id="asset-name"
              type="text"
              placeholder={
                kind === 'bank'
                  ? 'z. B. Girokonto, Tagesgeld'
                  : 'z. B. Portemonnaie, Reserve Zuhause'
              }
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-[#040712] px-3.5 text-base text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="asset-balance"
              className="block text-xs font-medium text-slate-300"
            >
              Stand (EUR)
            </label>
            <input
              id="asset-balance"
              type="text"
              inputMode="decimal"
              value={balanceInput}
              onChange={(e) => setBalanceInput(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-[#040712] px-3.5 text-base font-semibold text-white tabular-nums focus:border-[#3B82F6] focus:outline-none"
            />

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {[-50, -20, +20, +50, +100, +500].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  onClick={() => adjustBalance(delta)}
                  className="rounded-lg border border-white/10 bg-white/[0.02] px-2.5 py-1 text-xs font-medium text-slate-300 tabular-nums hover:border-[#3B82F6]/50 hover:text-white"
                >
                  {delta > 0 ? `+${delta} €` : `${delta} €`}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
            {editingAsset && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingAsset.id);
                  onClose();
                }}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Entfernen</span>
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

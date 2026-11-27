import React from 'react';
import { Banknote, Landmark, Plus } from 'lucide-react';
import { AccountAsset, AssetKind } from '../types/finance';
import { formatEUR } from '../utils/format';

interface AccountsAndCashPanelProps {
  assets: AccountAsset[];
  privacyMode: boolean;
  onAddAsset: (kind: AssetKind) => void;
  onEditAsset: (asset: AccountAsset) => void;
}

export const AccountsAndCashPanel: React.FC<AccountsAndCashPanelProps> = ({
  assets,
  privacyMode,
  onAddAsset,
  onEditAsset,
}) => {
  const bankAssets = assets.filter((a) => a.kind === 'bank');
  const cashAssets = assets.filter((a) => a.kind === 'cash');

  const bankTotal = bankAssets.reduce((sum, a) => sum + a.balance, 0);
  const cashTotal = cashAssets.reduce((sum, a) => sum + a.balance, 0);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Konten (Haben) */}
      <section className="rounded-2xl border border-white/[0.07] bg-[#070C1A]">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
          <div className="flex items-center gap-3">
            <Landmark className="h-4 w-4 text-[#60A5FA]" />
            <div>
              <h2 className="text-sm font-semibold text-white">Konten</h2>
              <p className="text-xs text-slate-400 tabular-nums">
                {privacyMode ? '••••••' : formatEUR(bankTotal)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onAddAsset('bank')}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-[#3B82F6]/50 hover:text-white whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Konto</span>
          </button>
        </div>

        {bankAssets.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="text-sm text-slate-400">Noch kein Konto angelegt.</p>
            <button
              type="button"
              onClick={() => onAddAsset('bank')}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1D3B94] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#254EC4]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Konto hinzufügen</span>
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.05]">
            {bankAssets.map((acc) => (
              <li key={acc.id}>
                <button
                  type="button"
                  onClick={() => onEditAsset(acc)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#0B1228]"
                >
                  <span className="truncate text-sm font-medium text-slate-100">
                    {acc.name}
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-white tabular-nums">
                    {privacyMode ? '••••••' : formatEUR(acc.balance)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Bar & Reserven */}
      <section className="rounded-2xl border border-white/[0.07] bg-[#070C1A]">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
          <div className="flex items-center gap-3">
            <Banknote className="h-4 w-4 text-[#60A5FA]" />
            <div>
              <h2 className="text-sm font-semibold text-white">Bar & Reserven</h2>
              <p className="text-xs text-slate-400 tabular-nums">
                {privacyMode ? '••••••' : formatEUR(cashTotal)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onAddAsset('cash')}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-[#3B82F6]/50 hover:text-white whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Bar-Posten</span>
          </button>
        </div>

        {cashAssets.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="text-sm text-slate-400">
              Kein Bargeld erfasst.
            </p>
            <button
              type="button"
              onClick={() => onAddAsset('cash')}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1D3B94] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#254EC4]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Bargeld hinzufügen</span>
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.05]">
            {cashAssets.map((cash) => (
              <li key={cash.id}>
                <button
                  type="button"
                  onClick={() => onEditAsset(cash)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#0B1228]"
                >
                  <span className="truncate text-sm font-medium text-slate-100">
                    {cash.name}
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-[#93C5FD] tabular-nums">
                    {privacyMode ? '••••••' : formatEUR(cash.balance)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

import {
  AccountAsset,
  FinanceState,
  RecurringFrequency,
  RecurringRule,
  Transaction,
} from '../types/finance';
import { getTodayISO } from './format';

export const FREQUENCY_LABELS: Record<RecurringFrequency, string> = {
  weekly: 'Wöchentlich',
  monthly: 'Monatlich',
  quarterly: 'Vierteljährlich',
  yearly: 'Jährlich',
};

export function advanceISODate(
  isoDate: string,
  frequency: RecurringFrequency
): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return getTodayISO();
  const date = new Date(y, m - 1, d);
  if (frequency === 'weekly') {
    date.setDate(date.getDate() + 7);
  } else if (frequency === 'monthly') {
    const targetMonth = date.getMonth() + 1;
    date.setMonth(targetMonth);
  } else if (frequency === 'quarterly') {
    date.setMonth(date.getMonth() + 3);
  } else {
    date.setFullYear(date.getFullYear() + 1);
  }
  const ny = date.getFullYear();
  const nm = String(date.getMonth() + 1).padStart(2, '0');
  const nd = String(date.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

function applySingleExecution(
  assets: AccountAsset[],
  rule: RecurringRule,
  execDate: string
): { assets: AccountAsset[]; transaction: Transaction } {
  const isIncome = rule.kind === 'income';
  const isSparplan = rule.kind === 'sparplan';

  const updatedAssets = assets.map((asset) => {
    if (asset.id === rule.assetId) {
      const delta = isIncome ? rule.amount : -rule.amount;
      return {
        ...asset,
        balance: Math.round((asset.balance + delta) * 100) / 100,
        updatedAt: execDate,
      };
    }
    if (isSparplan && rule.targetAssetId && asset.id === rule.targetAssetId) {
      return {
        ...asset,
        balance: Math.round((asset.balance + rule.amount) * 100) / 100,
        updatedAt: execDate,
      };
    }
    return asset;
  });

  const transaction: Transaction = {
    id: `tx-rec-${rule.id}-${execDate}-${Math.random().toString(36).slice(2, 6)}`,
    title: isSparplan ? `Sparplan: ${rule.title}` : rule.title,
    amount: rule.amount,
    type: isIncome ? 'income' : 'expense',
    category: isSparplan ? 'Sparen & Anlage' : rule.category,
    assetId: rule.assetId,
    date: execDate,
    recurringRuleId: rule.id,
  };

  return { assets: updatedAssets, transaction };
}

export function processDueRecurringRules(state: FinanceState): FinanceState {
  const today = getTodayISO();
  let nextAssets = [...state.assets];
  const createdTransactions: Transaction[] = [];
  let changed = false;

  const nextRules = (state.recurringRules ?? []).map((rule) => {
    if (!rule.active) return rule;
    let cursor = rule.nextDate;
    let safetyCounter = 0;

    while (cursor <= today && safetyCounter < 24) {
      changed = true;
      const result = applySingleExecution(nextAssets, rule, cursor);
      nextAssets = result.assets;
      createdTransactions.push(result.transaction);
      cursor = advanceISODate(cursor, rule.frequency);
      safetyCounter += 1;
    }

    if (cursor !== rule.nextDate) {
      return { ...rule, nextDate: cursor };
    }
    return rule;
  });

  if (!changed) return state;

  return {
    ...state,
    assets: nextAssets,
    transactions: [...createdTransactions, ...state.transactions],
    recurringRules: nextRules,
  };
}

export function executeRuleNow(
  state: FinanceState,
  ruleId: string
): FinanceState {
  const today = getTodayISO();
  const target = state.recurringRules.find((r) => r.id === ruleId);
  if (!target) return state;

  const { assets, transaction } = applySingleExecution(
    state.assets,
    target,
    today
  );

  const nextRules = state.recurringRules.map((r) =>
    r.id === ruleId
      ? {
          ...r,
          nextDate:
            r.nextDate <= today
              ? advanceISODate(today, r.frequency)
              : r.nextDate,
        }
      : r
  );

  return {
    ...state,
    assets,
    transactions: [transaction, ...state.transactions],
    recurringRules: nextRules,
  };
}

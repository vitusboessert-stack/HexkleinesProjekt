export type AssetKind = 'bank' | 'cash';

export interface AccountAsset {
  id: string;
  name: string;
  kind: AssetKind;
  balance: number;
  updatedAt: string;
}

export type TransactionType = 'income' | 'expense';

export type TransactionCategory =
  | 'Gehalt & Lohn'
  | 'Nebeneinkünfte'
  | 'Wohnen & Miete'
  | 'Lebensmittel'
  | 'Mobilität'
  | 'Freizeit & Gastronomie'
  | 'Abos & Verträge'
  | 'Sparen & Anlage'
  | 'Sonstiges';

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: TransactionCategory;
  assetId: string;
  date: string; // YYYY-MM-DD
  note?: string;
  recurringRuleId?: string;
}

export type RecurringFrequency = 'weekly' | 'monthly' | 'quarterly' | 'yearly';

export type RecurringKind = 'income' | 'expense' | 'sparplan';

export interface RecurringRule {
  id: string;
  title: string;
  amount: number;
  kind: RecurringKind;
  frequency: RecurringFrequency;
  category: TransactionCategory;
  assetId: string;
  targetAssetId?: string; // Optional destination account for Sparplan transfers
  nextDate: string; // YYYY-MM-DD
  active: boolean;
}

export type BalanceViewMode = 'haben' | 'gesamt';

export type NavSection = 'uebersicht' | 'ein_aus' | 'konten' | 'analyse';

export interface FinanceState {
  assets: AccountAsset[];
  transactions: Transaction[];
  recurringRules: RecurringRule[];
  privacyMode: boolean;
}

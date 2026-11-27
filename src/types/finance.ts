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
}

export type BalanceViewMode = 'haben' | 'gesamt';

export type NavSection = 'uebersicht' | 'ein_aus' | 'konten' | 'analyse';

export interface FinanceState {
  assets: AccountAsset[];
  transactions: Transaction[];
  privacyMode: boolean;
}

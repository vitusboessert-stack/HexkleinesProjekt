import React from 'react';
import {
  Briefcase,
  Car,
  Coffee,
  Coins,
  Home,
  PiggyBank,
  Repeat,
  Tag,
  Utensils,
} from 'lucide-react';
import { TransactionCategory } from '../types/finance';

export interface CategoryVisual {
  color: string;
  icon: React.ComponentType<{ className?: string }>;
  shortLabel: string;
}

export const CATEGORY_VISUALS: Record<TransactionCategory, CategoryVisual> = {
  'Gehalt & Lohn': {
    color: '#10B981',
    icon: Briefcase,
    shortLabel: 'Gehalt',
  },
  'Nebeneinkünfte': {
    color: '#34D399',
    icon: Coins,
    shortLabel: 'Nebenbei',
  },
  'Wohnen & Miete': {
    color: '#2563EB',
    icon: Home,
    shortLabel: 'Wohnen',
  },
  'Lebensmittel': {
    color: '#D99B26',
    icon: Utensils,
    shortLabel: 'Essen',
  },
  'Mobilität': {
    color: '#EA580C',
    icon: Car,
    shortLabel: 'Mobilität',
  },
  'Freizeit & Gastronomie': {
    color: '#7C3AED',
    icon: Coffee,
    shortLabel: 'Freizeit',
  },
  'Abos & Verträge': {
    color: '#0891B2',
    icon: Repeat,
    shortLabel: 'Abos',
  },
  'Sparen & Anlage': {
    color: '#3B82F6',
    icon: PiggyBank,
    shortLabel: 'Sparen',
  },
  'Sonstiges': {
    color: '#64748B',
    icon: Tag,
    shortLabel: 'Sonstiges',
  },
};

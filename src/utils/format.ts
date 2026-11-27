export function formatCurrencyParts(amount: number): {
  sign: string;
  value: string;
  full: string;
} {
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat('de-DE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(abs);
  const sign = amount < 0 ? '-' : '';
  return {
    sign,
    value: formatted,
    full: `${sign}${formatted} €`,
  };
}

export function formatEUR(amount: number, showPlus = false): string {
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat('de-DE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(abs);

  if (amount < 0) return `- ${formatted} €`;
  if (showPlus && amount > 0) return `+ ${formatted} €`;
  return `${formatted} €`;
}

export function formatHeroDate(date: Date = new Date()): {
  dayMonth: string;
  year: string;
} {
  const day = date.getDate();
  const months = [
    'JAN',
    'FEB',
    'MÄR',
    'APR',
    'MAI',
    'JUN',
    'JUL',
    'AUG',
    'SEP',
    'OKT',
    'NOV',
    'DEZ',
  ];
  const month = months[date.getMonth()];
  return {
    dayMonth: `${day}. ${month}`,
    year: String(date.getFullYear()),
  };
}

export function formatShortDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatMonthLabel(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!y || !m) return yearMonth;
  const date = new Date(y, m - 1, 1);
  return new Intl.DateTimeFormat('de-DE', {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

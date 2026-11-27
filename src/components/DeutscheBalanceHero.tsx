import React, { useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeftRight,
  Banknote,
  Eye,
  EyeOff,
  Landmark,
  Plus,
} from 'lucide-react';
import { BalanceViewMode } from '../types/finance';
import { formatCurrencyParts, formatEUR, formatHeroDate } from '../utils/format';

interface DeutscheBalanceHeroProps {
  bankTotal: number;
  cashTotal: number;
  bankCount: number;
  cashCount: number;
  viewMode: BalanceViewMode;
  onChangeViewMode: (mode: BalanceViewMode) => void;
  privacyMode: boolean;
  onTogglePrivacy: () => void;
  onAddTransaction: () => void;
  onAddCash: () => void;
  onAddBank: () => void;
}

const TOTAL_TICKS = 72;

export const DeutscheBalanceHero: React.FC<DeutscheBalanceHeroProps> = ({
  bankTotal,
  cashTotal,
  bankCount,
  cashCount,
  viewMode,
  onChangeViewMode,
  privacyMode,
  onTogglePrivacy,
  onAddTransaction,
  onAddCash,
  onAddBank,
}) => {
  const gesamtTotal = bankTotal + cashTotal;
  const displayedAmount = viewMode === 'haben' ? bankTotal : gesamtTotal;
  const formatted = formatCurrencyParts(displayedAmount);
  const heroDate = useMemo(() => formatHeroDate(), []);

  // Ratio of Haben (bank) to Gesamt (bank + cash) for the circular tick arc
  const habenRatio = useMemo(() => {
    if (gesamtTotal <= 0) return bankTotal > 0 ? 1 : 0;
    const raw = Math.max(0, Math.min(1, bankTotal / gesamtTotal));
    return raw;
  }, [bankTotal, gesamtTotal]);

  const activeTickCount =
    viewMode === 'gesamt'
      ? TOTAL_TICKS
      : Math.max(1, Math.round(habenRatio * TOTAL_TICKS));

  // Pointer drag / swipe handling so both touch and mouse drag switch smoothly
  const pointerStartX = useRef<number | null>(null);

  const handlePointerDown = (e: React.PointerEvent) => {
    pointerStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (pointerStartX.current === null) return;
    const deltaX = e.clientX - pointerStartX.current;
    pointerStartX.current = null;
    if (Math.abs(deltaX) > 42) {
      if (deltaX < 0 && viewMode === 'haben') {
        onChangeViewMode('gesamt');
      } else if (deltaX > 0 && viewMode === 'gesamt') {
        onChangeViewMode('haben');
      }
    }
  };

  const radius = 114;
  const center = 140;

  // Dot marker coordinate at end of Haben arc
  const habenEndAngleRad = ((habenRatio * 360 - 90) * Math.PI) / 180;
  const habenDotX = center + radius * Math.cos(habenEndAngleRad);
  const habenDotY = center + radius * Math.sin(habenEndAngleRad);

  return (
    <section
      aria-label="Kontostand und Vermögensübersicht"
      className="relative overflow-hidden rounded-3xl border border-[#1E3A8A]/30 bg-gradient-to-b from-[#0B1645] via-[#070D25] to-[#05070B] p-6 select-none"
    >
      {/* Subtle atmospheric glow behind the circular dial */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-14 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-[#2563EB]/14 blur-3xl"
      />

      {/* Top row: Minimalist view label + Privacy Toggle */}
      <div className="relative z-10 flex items-center justify-between">
        <span className="text-xs font-medium tracking-wide text-slate-300">
          {viewMode === 'haben' ? 'Haben' : 'Gesamt'}
        </span>
        <button
          type="button"
          onClick={onTogglePrivacy}
          aria-label={privacyMode ? 'Beträge einblenden' : 'Beträge ausblenden'}
          title={privacyMode ? 'Beträge einblenden' : 'Beträge ausblenden'}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-slate-300 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-2 focus-visible:outline-[#3B82F6]"
        >
          {privacyMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>

      {/* Main Dial + Right-side Deutsche Bank Ruler Scale */}
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        className="relative z-10 mt-2 flex cursor-grab items-center justify-center active:cursor-grabbing touch-pan-y"
      >
        <div className="relative flex items-center justify-center">
          {/* Circular Dotted Ring SVG */}
          <svg
            viewBox="0 0 280 280"
            className="h-[256px] w-[256px] sm:h-[280px] sm:w-[280px]"
            role="img"
            aria-label={
              viewMode === 'haben'
                ? `Haben auf Konten: ${formatEUR(bankTotal)}`
                : `Gesamtvermögen inklusive Bar: ${formatEUR(gesamtTotal)}`
            }
          >
            <defs>
              <radialGradient id="dialAura" cx="50%" cy="50%" r="50%">
                <stop offset="55%" stopColor="#0C184A" stopOpacity="0" />
                <stop offset="88%" stopColor="#60A5FA" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#0C184A" stopOpacity="0" />
              </radialGradient>
              <filter id="softDotGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Subtle luminous ring halo */}
            <circle cx={center} cy={center} r={126} fill="url(#dialAura)" />
            <circle
              cx={center}
              cy={center}
              r={122}
              fill="none"
              stroke="rgba(147, 197, 253, 0.14)"
              strokeWidth="1"
            />

            {/* 72 radial ticks matching the Deutsche Bank ring */}
            {Array.from({ length: TOTAL_TICKS }).map((_, idx) => {
              const angleDeg = (idx / TOTAL_TICKS) * 360 - 90;
              const angleRad = (angleDeg * Math.PI) / 180;
              const isActive = idx < activeTickCount;
              const isCashSegment =
                viewMode === 'gesamt' && idx >= Math.round(habenRatio * TOTAL_TICKS);

              const rInner = radius - 3;
              const rOuter = radius + 3;
              const x1 = center + rInner * Math.cos(angleRad);
              const y1 = center + rInner * Math.sin(angleRad);
              const x2 = center + rOuter * Math.cos(angleRad);
              const y2 = center + rOuter * Math.sin(angleRad);

              let strokeColor = 'rgba(148, 163, 184, 0.24)';
              if (isActive) {
                strokeColor = isCashSegment
                  ? 'rgba(96, 165, 250, 0.92)'
                  : 'rgba(248, 250, 252, 0.92)';
              }

              return (
                <line
                  key={idx}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={strokeColor}
                  strokeWidth={isActive ? '2.2' : '1.6'}
                  strokeLinecap="round"
                />
              );
            })}

            {/* Top 12-o'clock anchor dot */}
            <circle
              cx={center}
              cy={center - radius}
              r="3.8"
              fill="#FFFFFF"
              filter="url(#softDotGlow)"
            />

            {/* Haben/Bar boundary marker dot */}
            {cashTotal > 0 && bankTotal > 0 && (
              <circle
                cx={habenDotX}
                cy={habenDotY}
                r="4"
                fill={viewMode === 'gesamt' ? '#60A5FA' : '#FFFFFF'}
                filter="url(#softDotGlow)"
              />
            )}
          </svg>

          {/* Center Swipeable Balance Typography */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={viewMode}
                initial={{
                  opacity: 0,
                  x: viewMode === 'gesamt' ? 22 : -22,
                }}
                animate={{ opacity: 1, x: 0 }}
                exit={{
                  opacity: 0,
                  x: viewMode === 'gesamt' ? -22 : 22,
                }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col items-center"
              >
                <span className="text-xs font-medium tracking-[0.16em] text-slate-300">
                  EUR
                </span>
                <div className="mt-1 text-[1.95rem] sm:text-[2.25rem] font-semibold tracking-tight text-white tabular-nums leading-none">
                  {privacyMode ? '••••••' : `${formatted.sign}${formatted.value}`}
                </div>

                {/* Dotted Deutsche Bank divider */}
                <div className="mt-3.5 flex flex-col items-center">
                  <span className="text-[11px] font-medium tracking-[0.12em] text-slate-200">
                    {heroDate.dayMonth}
                  </span>
                  <div
                    aria-hidden="true"
                    className="my-1.5 flex items-center gap-[3px]"
                  >
                    {Array.from({ length: 13 }).map((_, i) => (
                      <span
                        key={i}
                        className="h-[2px] w-[2px] rounded-full bg-slate-400/70"
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-normal tracking-widest text-slate-400">
                    {heroDate.year}
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Right-Side Interactive Deutsche Bank Ruler Scale */}
        <div className="ml-1 hidden min-[370px]:flex flex-col items-end gap-5 pr-0.5">
          <button
            type="button"
            onClick={() => onChangeViewMode('gesamt')}
            className={`group flex items-center gap-2 py-1 text-right transition-colors focus-visible:outline-2 focus-visible:outline-[#3B82F6] ${
              viewMode === 'gesamt'
                ? 'font-semibold text-white'
                : 'font-normal text-slate-400 hover:text-slate-200'
            }`}
          >
            <span className="text-xs sm:text-sm whitespace-nowrap">Gesamt</span>
            <span
              className={`h-[2px] transition-all ${
                viewMode === 'gesamt'
                  ? 'w-5 bg-white'
                  : 'w-2.5 bg-slate-500/60 group-hover:w-4 group-hover:bg-slate-300'
              }`}
            />
          </button>

          {/* Decorative ruler intermediate ticks matching screenshot */}
          <div aria-hidden="true" className="flex flex-col items-end gap-1.5 pr-0">
            <span className="h-[1px] w-2 bg-slate-500/40" />
            <span className="h-[1px] w-3 bg-slate-400/50" />
            <span className="h-[1px] w-2 bg-slate-500/40" />
          </div>

          <button
            type="button"
            onClick={() => onChangeViewMode('haben')}
            className={`group flex items-center gap-2 py-1 text-right transition-colors focus-visible:outline-2 focus-visible:outline-[#3B82F6] ${
              viewMode === 'haben'
                ? 'font-semibold text-white'
                : 'font-normal text-slate-400 hover:text-slate-200'
            }`}
          >
            <span className="text-xs sm:text-sm whitespace-nowrap">Haben</span>
            <span
              className={`h-[2px] transition-all ${
                viewMode === 'haben'
                  ? 'w-5 bg-white'
                  : 'w-2.5 bg-slate-500/60 group-hover:w-4 group-hover:bg-slate-300'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Swipe / Mode Switcher & Exact Breakdown Line */}
      <div className="relative z-10 mt-2 flex flex-col items-center gap-2.5">
        <div
          role="tablist"
          aria-label="Ansicht wechseln zwischen Haben und Gesamt"
          className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#050814]/80 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'haben'}
            onClick={() => onChangeViewMode('haben')}
            className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'haben'
                ? 'bg-[#1D3B94] text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Haben (Konto)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'gesamt'}
            onClick={() => onChangeViewMode('gesamt')}
            className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'gesamt'
                ? 'bg-[#1D3B94] text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Gesamt (+ Bar)
          </button>
        </div>

        {/* Clean unboxed breakdown subtitle */}
        <p className="flex items-center gap-2 text-xs text-slate-300 tabular-nums">
          {viewMode === 'haben' ? (
            <>
              <span>{bankCount} {bankCount === 1 ? 'Konto' : 'Konten'}</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <button
                type="button"
                onClick={() => onChangeViewMode('gesamt')}
                className="inline-flex items-center gap-1 text-[#60A5FA] hover:text-white transition-colors"
              >
                <ArrowLeftRight className="h-3 w-3" />
                <span>
                  {privacyMode
                    ? '+ Bar & Reserven einbeziehen'
                    : `+ ${formatEUR(cashTotal)} Bar zum Swipen`}
                </span>
              </button>
            </>
          ) : (
            <>
              <span>
                Haben {privacyMode ? '••••' : formatEUR(bankTotal)}
              </span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="text-[#60A5FA]">
                + {privacyMode ? '••••' : formatEUR(cashTotal)} Bar ({cashCount})
              </span>
            </>
          )}
        </p>
      </div>

      {/* 3 Circular Quick Actions matching Deutsche Bank reference */}
      <div className="relative z-10 mt-6 grid grid-cols-3 gap-3 border-t border-white/[0.08] pt-5">
        <button
          type="button"
          onClick={onAddTransaction}
          className="group flex flex-col items-center gap-2 focus-visible:outline-2 focus-visible:outline-[#3B82F6] rounded-xl py-1"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-white/[0.04] text-white transition-all duration-150 group-hover:border-[#60A5FA] group-hover:bg-[#1E3A8A]/50 group-active:scale-95">
            <Plus className="h-5 w-5" />
          </span>
          <span className="text-xs font-medium text-slate-200 whitespace-nowrap">
            Buchung
          </span>
        </button>

        <button
          type="button"
          onClick={onAddCash}
          className="group flex flex-col items-center gap-2 focus-visible:outline-2 focus-visible:outline-[#3B82F6] rounded-xl py-1"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-white/[0.04] text-white transition-all duration-150 group-hover:border-[#60A5FA] group-hover:bg-[#1E3A8A]/50 group-active:scale-95">
            <Banknote className="h-5 w-5" />
          </span>
          <span className="text-xs font-medium text-slate-200 whitespace-nowrap">
            Barbestand
          </span>
        </button>

        <button
          type="button"
          onClick={onAddBank}
          className="group flex flex-col items-center gap-2 focus-visible:outline-2 focus-visible:outline-[#3B82F6] rounded-xl py-1"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-white/[0.04] text-white transition-all duration-150 group-hover:border-[#60A5FA] group-hover:bg-[#1E3A8A]/50 group-active:scale-95">
            <Landmark className="h-5 w-5" />
          </span>
          <span className="text-xs font-medium text-slate-200 whitespace-nowrap">
            Konten
          </span>
        </button>
      </div>
    </section>
  );
};

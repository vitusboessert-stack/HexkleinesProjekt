import React, { useMemo, useState } from 'react';
import { TransactionCategory } from '../types/finance';
import { CATEGORY_VISUALS } from '../utils/categoryMeta';
import { formatEUR } from '../utils/format';

export interface DonutCategoryItem {
  category: TransactionCategory;
  amount: number;
  share: number; // 0..100
}

interface CategoryDonutChartProps {
  items: DonutCategoryItem[];
  totalAmount: number;
  titleLabel: string; // e.g. "Ausgaben" | "Einnahmen" | "Umsatz"
  selectedCategory: TransactionCategory | null;
  onSelectCategory: (category: TransactionCategory | null) => void;
  privacyMode: boolean;
}

export const CategoryDonutChart: React.FC<CategoryDonutChartProps> = ({
  items,
  totalAmount,
  titleLabel,
  selectedCategory,
  onSelectCategory,
  privacyMode,
}) => {
  const [hoveredCategory, setHoveredCategory] =
    useState<TransactionCategory | null>(null);

  const size = 300;
  const cx = size / 2;
  const cy = size / 2;
  const outerRadius = 114;
  const innerRadius = 60;
  const strokeWidth = outerRadius - innerRadius;
  const ringRadius = (outerRadius + innerRadius) / 2;
  const circumference = 2 * Math.PI * ringRadius;

  const segments = useMemo(() => {
    if (totalAmount <= 0 || items.length === 0) return [];
    let accumulatedRatio = 0;
    return items.map((item) => {
      const ratio = item.amount / totalAmount;
      const startAngleDeg = accumulatedRatio * 360 - 90;
      const sweepAngleDeg = ratio * 360;
      const midAngleDeg = startAngleDeg + sweepAngleDeg / 2;
      const midAngleRad = (midAngleDeg * Math.PI) / 180;

      accumulatedRatio += ratio;

      // Label inside ring (for slices >= 7%)
      const labelX = cx + ringRadius * Math.cos(midAngleRad);
      const labelY = cy + ringRadius * Math.sin(midAngleRad);

      // Outer badge icon pinned right on outer rim (for slices >= 4%)
      const badgeX = cx + outerRadius * Math.cos(midAngleRad);
      const badgeY = cy + outerRadius * Math.sin(midAngleRad);

      const visual = CATEGORY_VISUALS[item.category];
      return {
        ...item,
        ratio,
        dashArray: `${Math.max(0, ratio * circumference)} ${circumference}`,
        rotationDeg: startAngleDeg,
        labelX,
        labelY,
        badgeX,
        badgeY,
        visual,
      };
    });
  }, [items, totalAmount, circumference, cx, cy, outerRadius, ringRadius]);

  const activeCategory = hoveredCategory ?? selectedCategory;
  const activeItem = activeCategory
    ? items.find((i) => i.category === activeCategory)
    : null;

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-[280px] w-[280px] sm:h-[300px] sm:w-[300px]">
        {segments.length === 0 ? (
          <div className="flex h-full w-full items-center justify-center">
            <div className="flex h-52 w-52 flex-col items-center justify-center rounded-full border-[18px] border-white/[0.05] text-center">
              <span className="text-xs text-slate-400">{titleLabel}:</span>
              <span className="mt-1 text-lg font-semibold text-white tabular-nums">
                {privacyMode ? '••••••' : formatEUR(0)}
              </span>
            </div>
          </div>
        ) : (
          <>
            <svg
              viewBox={`0 0 ${size} ${size}`}
              className="h-full w-full overflow-visible"
              role="img"
              aria-label={`${titleLabel} Verteilung`}
            >
              {/* Subtle base ring track */}
              <circle
                cx={cx}
                cy={cy}
                r={ringRadius}
                fill="none"
                stroke="rgba(255,255,255,0.04)"
                strokeWidth={strokeWidth}
              />

              {/* Donut Segments */}
              {segments.map((seg) => {
                const isSelected = selectedCategory === seg.category;
                const isDimmed =
                  activeCategory !== null && activeCategory !== seg.category;
                return (
                  <circle
                    key={seg.category}
                    cx={cx}
                    cy={cy}
                    r={ringRadius}
                    fill="none"
                    stroke={seg.visual.color}
                    strokeWidth={isSelected ? strokeWidth + 5 : strokeWidth}
                    strokeDasharray={seg.dashArray}
                    transform={`rotate(${seg.rotationDeg} ${cx} ${cy})`}
                    opacity={isDimmed ? 0.35 : 1}
                    className="cursor-pointer transition-all duration-150"
                    onMouseEnter={() => setHoveredCategory(seg.category)}
                    onMouseLeave={() => setHoveredCategory(null)}
                    onClick={() =>
                      onSelectCategory(
                        selectedCategory === seg.category ? null : seg.category
                      )
                    }
                  />
                );
              })}

              {/* Center Dark Cutout */}
              <circle cx={cx} cy={cy} r={innerRadius} fill="#070C1A" />

              {/* In-slice crisp labels for significant slices */}
              {segments.map((seg) => {
                if (seg.share < 8) return null;
                const isDimmed =
                  activeCategory !== null && activeCategory !== seg.category;
                return (
                  <g
                    key={`lbl-${seg.category}`}
                    className="pointer-events-none transition-opacity duration-150"
                    opacity={isDimmed ? 0.35 : 1}
                  >
                    <text
                      x={seg.labelX}
                      y={seg.labelY - 5}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#FFFFFF"
                      fontSize="10"
                      fontWeight="600"
                    >
                      {seg.visual.shortLabel}
                    </text>
                    <text
                      x={seg.labelX}
                      y={seg.labelY + 8}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="rgba(255,255,255,0.9)"
                      fontSize="10"
                      fontWeight="500"
                    >
                      {seg.share}%
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Outer Rim Circular Category Icon Badges (matching reference image) */}
            {segments.map((seg) => {
              if (seg.share < 4) return null;
              const Icon = seg.visual.icon;
              const isSelected = selectedCategory === seg.category;
              const isDimmed =
                activeCategory !== null && activeCategory !== seg.category;
              const leftPct = (seg.badgeX / size) * 100;
              const topPct = (seg.badgeY / size) * 100;

              return (
                <button
                  key={`badge-${seg.category}`}
                  type="button"
                  title={`${seg.category}: ${seg.share}%`}
                  aria-label={`${seg.category} filtern`}
                  onMouseEnter={() => setHoveredCategory(seg.category)}
                  onMouseLeave={() => setHoveredCategory(null)}
                  onClick={() =>
                    onSelectCategory(
                      selectedCategory === seg.category ? null : seg.category
                    )
                  }
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    backgroundColor: seg.visual.color,
                  }}
                  className={`absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#070C1A] text-white shadow-md transition-transform duration-150 ${
                    isSelected ? 'scale-115 ring-2 ring-white/70' : 'hover:scale-110'
                  } ${isDimmed ? 'opacity-40' : 'opacity-100'}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              );
            })}

            {/* Center Total Typography */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-12 text-center">
              <span className="text-xs font-medium text-slate-400 truncate max-w-[104px]">
                {activeItem
                  ? CATEGORY_VISUALS[activeItem.category].shortLabel
                  : `${titleLabel}:`}
              </span>
              <span className="mt-0.5 text-lg font-semibold text-white tabular-nums leading-tight">
                {privacyMode
                  ? '••••••'
                  : formatEUR(activeItem ? activeItem.amount : totalAmount)}
              </span>
              {activeItem && (
                <span className="mt-0.5 text-[11px] font-medium text-[#60A5FA] tabular-nums">
                  {activeItem.share}%
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

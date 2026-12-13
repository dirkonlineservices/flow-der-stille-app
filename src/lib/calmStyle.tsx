import React from 'react';
import { Flower2, Gift, ScrollText, Leaf, Sparkles } from 'lucide-react';

// One calm look for icons and badges (design variant B, 13.12.2026):
// every icon in one dark sage tone on the same light tile, badges as
// outline pills in normal case. Colours come from CSS variables in
// index.css, so light and dark theme both stay readable.
export const ICON_TILE = 'bg-[var(--calm-tile)] text-[var(--calm-ink)]';
export const CALM_TEXT = 'text-[var(--calm-ink)]';
export const PILL =
  'inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-[var(--calm-line)] text-[var(--calm-ink)] text-[13px] font-medium';
export const PILL_SMALL =
  'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[var(--calm-line)] text-[var(--calm-ink)] text-xs font-medium';

// The advent sections always sit on light cards, so they use fixed colours.
export const PILL_ON_LIGHT =
  'inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-[#C9D1C6] text-[#344034] text-[13px] font-medium';
export const TILE_ON_LIGHT = 'bg-[#EBEFE8] text-[#344034]';

const PILLAR_ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number }>> = {
  MEDITATIONEN: Flower2,
  GEWINNSPIELE: Gift,
  'ALTES WISSEN': ScrollText,
  ACHTSAMKEIT: Leaf,
};

// Replaces the emoji of an advent pillar with a line icon in a sage tile.
export const PillarIcon: React.FC<{ title: string; size?: 'sm' | 'md' }> = ({ title, size = 'md' }) => {
  const Icon = PILLAR_ICONS[title] ?? Sparkles;
  const box = size === 'sm' ? 'w-7 h-7 rounded-lg' : 'w-10 h-10 rounded-xl';
  return (
    <span className={`${box} ${TILE_ON_LIGHT} inline-flex items-center justify-center shrink-0`} aria-hidden="true">
      <Icon size={size === 'sm' ? 15 : 19} strokeWidth={1.75} />
    </span>
  );
};

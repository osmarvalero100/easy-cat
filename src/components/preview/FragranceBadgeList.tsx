import React from 'react';
import { Sparkles } from 'lucide-react';
import { getAccessibleTextColor } from '../../lib/colorContrast';

interface FragranceBadgeListProps {
  fragrances: string[];
  color?: string;
  className?: string;
  label?: string;
  compact?: boolean;
}

export const FragranceBadgeList: React.FC<FragranceBadgeListProps> = ({
  fragrances,
  color = '#2D4A3E',
  className = '',
  label,
  compact = false,
}) => {
  if (!fragrances || fragrances.length === 0) return null;

  const accessibleText = getAccessibleTextColor(color, '#FFFFFF', '#1C1917');

  return (
    <div className={`flex flex-wrap items-center ${compact ? 'gap-1' : 'gap-1.5'} ${className}`}>
      <span
        className={`${
          compact ? 'text-[11px]' : 'text-xs'
        } font-semibold tracking-wide uppercase text-stone-700 mr-0.5 flex items-center gap-1`}
      >
        <Sparkles className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} style={{ color: accessibleText }} />
        {label || 'Detalles / Notas:'}
      </span>
      {fragrances.map((fragrance, idx) => (
        <span
          key={idx}
          className={`inline-flex items-center rounded-full font-medium transition-all ${
            compact ? 'px-2 py-0.5 text-[11.5px] leading-snug' : 'px-2.5 py-0.5 text-xs sm:text-[13px]'
          }`}
          style={{
            backgroundColor: `${accessibleText}10`,
            color: accessibleText,
            border: `1px solid ${accessibleText}30`,
          }}
        >
          {fragrance}
        </span>
      ))}
    </div>
  );
};

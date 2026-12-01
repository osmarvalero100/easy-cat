import React from 'react';
import { Sparkles } from 'lucide-react';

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

  return (
    <div className={`flex flex-wrap items-center ${compact ? 'gap-1' : 'gap-1.5'} ${className}`}>
      <span className={`${compact ? 'text-[10px]' : 'text-[11px]'} font-medium tracking-wide uppercase text-slate-500 mr-0.5 flex items-center gap-1`}>
        <Sparkles className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} style={{ color }} />
        {label || 'Detalles / Notas:'}
      </span>
      {fragrances.map((fragrance, idx) => (
        <span
          key={idx}
          className={`inline-flex items-center rounded-full font-medium transition-all ${
            compact ? 'px-2 py-0.5 text-[10px] leading-tight' : 'px-2.5 py-0.5 text-xs'
          }`}
          style={{
            backgroundColor: `${color}10`,
            color: color,
            border: `1px solid ${color}25`,
          }}
        >
          {fragrance}
        </span>
      ))}
    </div>
  );
};

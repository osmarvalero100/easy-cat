import React from 'react';
import { CandleColor } from '../../types/catalog';

interface ColorSwatchListProps {
  colors: CandleColor[];
  className?: string;
  showLabel?: boolean;
  compact?: boolean;
}

export const ColorSwatchList: React.FC<ColorSwatchListProps> = ({
  colors,
  className = '',
  showLabel = true,
  compact = false,
}) => {
  if (!colors || colors.length === 0) return null;

  return (
    <div className={`flex flex-wrap items-center ${compact ? 'gap-1' : 'gap-2'} ${className}`}>
      {showLabel && (
        <span className={`${compact ? 'text-[11px]' : 'text-xs'} font-semibold tracking-wide uppercase text-stone-700 mr-0.5`}>
          Colores:
        </span>
      )}
      <div className={`flex flex-wrap items-center ${compact ? 'gap-1' : 'gap-1.5'}`}>
        {colors.map((c, idx) => (
          <div
            key={idx}
            className={`group relative flex items-center rounded-full border border-stone-300 bg-white shadow-2xs hover:border-stone-400 transition-all cursor-default ${
              compact ? 'gap-1 px-2 py-0.5' : 'gap-1.5 px-2.5 py-0.5'
            }`}
            title={`${c.name} (${c.hex})`}
          >
            <span
              className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} rounded-full border border-black/20 shadow-2xs flex-shrink-0`}
              style={{ backgroundColor: c.hex }}
            />
            <span className={`${compact ? 'text-[11.5px] leading-snug' : 'text-xs sm:text-[13px]'} text-stone-800 font-medium whitespace-nowrap`}>
              {c.name}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

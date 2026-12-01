import React from 'react';
import { PackageCheck } from 'lucide-react';
import { getAccessibleTextColor } from '../../lib/colorContrast';

interface IncludesBadgeListProps {
  includes: string[];
  color?: string;
  className?: string;
  compact?: boolean;
}

export const IncludesBadgeList: React.FC<IncludesBadgeListProps> = ({
  includes,
  color = '#2D4A3E',
  className = '',
  compact = false,
}) => {
  if (!includes || includes.length === 0) return null;

  const accessibleText = getAccessibleTextColor(color, '#FFFFFF', '#1C1917');

  return (
    <div className={`flex flex-wrap items-center ${compact ? 'gap-1' : 'gap-1.5'} ${className}`}>
      <span
        className={`${
          compact ? 'text-[11px]' : 'text-xs'
        } font-semibold tracking-wide uppercase text-stone-700 mr-0.5 flex items-center gap-1`}
      >
        <PackageCheck className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} style={{ color: accessibleText }} />
        Incluye:
      </span>
      {includes.map((item, idx) => (
        <span
          key={idx}
          className={`inline-flex items-center rounded-full font-medium transition-all ${
            compact ? 'px-2 py-0.5 text-[11.5px] leading-snug' : 'px-2.5 py-0.5 text-xs sm:text-[13px]'
          }`}
          style={{
            backgroundColor: `${accessibleText}0D`,
            color: accessibleText,
            border: `1px solid ${accessibleText}30`,
          }}
        >
          {item}
        </span>
      ))}
    </div>
  );
};

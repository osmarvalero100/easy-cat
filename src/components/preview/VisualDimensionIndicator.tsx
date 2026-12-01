import React from 'react';

interface VisualDimensionIndicatorProps {
  heightCm: number;
  widthCm: number;
  color?: string;
  textColor?: string;
  className?: string;
  compact?: boolean;
  size?: 'default' | 'sm';
}

export const VisualDimensionIndicator: React.FC<VisualDimensionIndicatorProps> = ({
  heightCm,
  widthCm,
  color = '#2D4A3E',
  textColor = '#333333',
  className = '',
  compact = false,
  size = 'default',
}) => {
  const isSmall = size === 'sm';
  const numH = Number(heightCm) || 0;
  const numW = Number(widthCm) || 0;

  // If no dimension data (both dimensions are 0 or less), do not render this section
  if (numH <= 0 && numW <= 0) {
    return null;
  }

  // Calculate relative aspect ratio for product silhouette preview
  const safeHeight = Math.max(numH || numW || 10, 2);
  const safeWidth = Math.max(numW || numH || 6, 1);
  const ratio = safeHeight / safeWidth;

  const maxCanvasHeight = compact ? 52 : 56;
  const maxCanvasWidth = compact ? 42 : 48;

  let prodH = maxCanvasHeight - 8;
  let prodW = prodH / ratio;

  if (prodW > maxCanvasWidth - 8) {
    prodW = maxCanvasWidth - 8;
    prodH = prodW * ratio;
  }
  // Clamp boundaries
  prodW = Math.max(14, Math.min(prodW, maxCanvasWidth - 6));
  prodH = Math.max(16, Math.min(prodH, maxCanvasHeight - 6));

  const prodX = 35 - prodW / 2;
  const prodY = 12 + (maxCanvasHeight - prodH) / 2;

  if (compact) {
    return (
      <div className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-md border text-xs font-mono bg-white/70 backdrop-blur-sm shadow-xs ${className}`}>
        {numH > 0 && (
          <div className="flex items-center gap-1 font-semibold text-slate-700">
            <span className="text-[10px] text-slate-400">↕</span>
            <span>{numH} cm</span>
          </div>
        )}
        {numH > 0 && numW > 0 && <span className="text-slate-300">×</span>}
        {numW > 0 && (
          <div className="flex items-center gap-1 font-semibold text-slate-700">
            <span className="text-[10px] text-slate-400">↔</span>
            <span>{numW} cm</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center w-fit max-w-full rounded-lg border transition-all ${
        isSmall ? 'p-1.5' : 'p-2'
      } ${className}`}
      style={{
        borderColor: `${color}25`,
        backgroundColor: `${color}06`,
      }}
    >
      {/* Universal Architectural Product Dimension Silhouette */}
      <div
        className={`relative flex items-center justify-center border-r border-dashed shrink-0 ${
          isSmall ? 'pr-2' : 'pr-2.5 sm:pr-3'
        }`}
        style={{ borderColor: `${color}30` }}
      >
        <svg
          width={isSmall ? '42' : '74'}
          height={isSmall ? '46' : '82'}
          viewBox="0 0 74 82"
          className="overflow-visible"
        >
          {/* Subtle background grid pattern for architectural scale */}
          <rect
            x={prodX}
            y={prodY}
            width={prodW}
            height={prodH}
            rx="4"
            fill="currentColor"
            style={{ color: color }}
            fillOpacity="0.12"
            stroke={color}
            strokeWidth="1.5"
          />

          {/* Corner architectural marks */}
          <path
            d={`M ${prodX + 3} ${prodY} L ${prodX} ${prodY} L ${prodX} ${prodY + 3}`}
            stroke={color}
            strokeWidth="2"
            fill="none"
          />
          <path
            d={`M ${prodX + prodW - 3} ${prodY} L ${prodX + prodW} ${prodY} L ${prodX + prodW} ${prodY + 3}`}
            stroke={color}
            strokeWidth="2"
            fill="none"
          />
          <path
            d={`M ${prodX + 3} ${prodY + prodH} L ${prodX} ${prodY + prodH} L ${prodX} ${prodY + prodH - 3}`}
            stroke={color}
            strokeWidth="2"
            fill="none"
          />
          <path
            d={`M ${prodX + prodW - 3} ${prodY + prodH} L ${prodX + prodW} ${prodY + prodH} L ${prodX + prodW} ${prodY + prodH - 3}`}
            stroke={color}
            strokeWidth="2"
            fill="none"
          />

          {/* Height Dimension Line (Vertical Guide) */}
          {numH > 0 && (
            <g transform={`translate(${Math.min(65, prodX + prodW + 8)}, 0)`}>
              <line
                x1="0"
                y1={prodY}
                x2="0"
                y2={prodY + prodH}
                stroke={color}
                strokeWidth="1"
                strokeDasharray="2 2"
              />
              {/* Top tick arrow */}
              <path d={`M -3 ${prodY + 3} L 0 ${prodY} L 3 ${prodY + 3}`} stroke={color} strokeWidth="1" fill="none" />
              {/* Bottom tick arrow */}
              <path d={`M -3 ${prodY + prodH - 3} L 0 ${prodY + prodH} L 3 ${prodY + prodH - 3}`} stroke={color} strokeWidth="1" fill="none" />
            </g>
          )}

          {/* Width Dimension Line (Horizontal Guide) */}
          {numW > 0 && (
            <g transform={`translate(0, ${prodY + prodH + 8})`}>
              <line
                x1={prodX}
                y1="0"
                x2={prodX + prodW}
                y2="0"
                stroke={color}
                strokeWidth="1"
                strokeDasharray="2 2"
              />
              {/* Left tick arrow */}
              <path d={`M ${prodX + 3} -3 L ${prodX} 0 L ${prodX + 3} 3`} stroke={color} strokeWidth="1" fill="none" />
              {/* Right tick arrow */}
              <path d={`M ${prodX + prodW - 3} -3 L ${prodX + prodW} 0 L ${prodX + prodW - 3} 3`} stroke={color} strokeWidth="1" fill="none" />
            </g>
          )}
        </svg>
      </div>

      {/* Numerical Dimension Callout Labels */}
      <div
        className={`flex flex-col justify-center ${
          isSmall ? 'pl-2 gap-1 min-w-[78px]' : 'pl-3 gap-1.5 min-w-[96px]'
        }`}
      >
        {numH > 0 && (
          <div className={`flex items-center ${isSmall ? 'gap-1.5 text-xs' : 'gap-1.5 text-[13px]'}`}>
            <span
              className={`inline-flex items-center justify-center rounded-full font-bold text-white shadow-xs ${
                isSmall ? 'w-4 h-4 text-[10px]' : 'w-5 h-5 text-[11px]'
              }`}
              style={{ backgroundColor: color }}
            >
              ↕
            </span>
            <div className="flex flex-col leading-tight">
              <span className={`${isSmall ? 'text-[10px]' : 'text-[11px]'} uppercase tracking-wider font-semibold text-stone-600`}>
                Alto
              </span>
              <span className={`font-bold tabular-nums ${isSmall ? 'text-xs' : 'text-[13px]'}`} style={{ color: textColor }}>
                {numH} cm
              </span>
            </div>
          </div>
        )}

        {numW > 0 && (
          <div className={`flex items-center ${isSmall ? 'gap-1.5 text-xs' : 'gap-1.5 text-[13px]'}`}>
            <span
              className={`inline-flex items-center justify-center rounded-full font-bold text-white shadow-xs ${
                isSmall ? 'w-4 h-4 text-[10px]' : 'w-5 h-5 text-[11px]'
              }`}
              style={{ backgroundColor: color }}
            >
              ↔
            </span>
            <div className="flex flex-col leading-tight">
              <span className={`${isSmall ? 'text-[10px]' : 'text-[11px]'} uppercase tracking-wider font-semibold text-stone-600`}>
                Ancho / Ø
              </span>
              <span className={`font-bold tabular-nums ${isSmall ? 'text-xs' : 'text-[13px]'}`} style={{ color: textColor }}>
                {numW} cm
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

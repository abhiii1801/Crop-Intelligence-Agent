import React from 'react';

export interface MetricBarProps {
  value: number;
  min?: number;
  max?: number;
  status?: 'healthy' | 'risk' | 'critical' | 'clay' | 'red' | string;
  barColor?: string;
  unit?: string;
  showValue?: boolean;
  label?: string;
  height?: number;
  style?: React.CSSProperties;
}

export function MetricBar({
  value,
  min = 0,
  max = 100,
  status = 'healthy',
  barColor,
  unit = '%',
  showValue = true,
  label,
  height = 6,
  style
}: MetricBarProps) {
  // Normalize percentage for bar width
  const normalizedMax = max > min ? max : 100;
  const percentage = Math.min(100, Math.max(0, ((value - min) / (normalizedMax - min)) * 100));

  // Determine fill color from status tokens if barColor not explicitly provided
  let fill: string = 'var(--status-healthy-fg)';
  if (barColor) {
    fill = barColor;
  } else if (status === 'risk' || status === 'clay' || status === 'AT RISK') {
    fill = 'var(--status-risk-fg)';
  } else if (status === 'critical' || status === 'red' || status === 'CRITICAL') {
    fill = 'var(--status-critical-fg)';
  } else if (status === 'teal' || status === 'water') {
    fill = 'var(--irrigation-teal)';
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', width: '100%', ...style }}>
      {label && <span className="text-subtle" style={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}>{label}</span>}
      <div 
        style={{ 
          flex: 1, 
          height: `${height}px`, 
          backgroundColor: 'var(--stone-300)', 
          borderRadius: `${height}px`, 
          overflow: 'hidden',
          position: 'relative' 
        }}
      >
        <div 
          style={{ 
            width: `${percentage}%`, 
            height: '100%', 
            backgroundColor: fill, 
            borderRadius: `${height}px`, 
            transition: 'width 0.3s ease-in-out' 
          }} 
        />
      </div>
      {showValue && (
        <span className="text-mono" style={{ fontSize: '0.8125rem', minWidth: '40px', textAlign: 'right', color: 'var(--ink-900)' }}>
          {value}{unit}
        </span>
      )}
    </div>
  );
}

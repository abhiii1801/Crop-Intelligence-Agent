import React from 'react';
import { ShieldCheck, AlertTriangle, AlertCircle } from 'lucide-react';

export interface StatusChipProps {
  status: 'healthy' | 'risk' | 'critical' | 'clay' | 'red' | 'HEALTHY' | 'AT RISK' | 'CRITICAL' | string;
  text?: string;
  showIcon?: boolean;
  size?: 'sm' | 'md';
  style?: React.CSSProperties;
}

export function StatusChip({ status, text, showIcon = true, size = 'sm', style }: StatusChipProps) {
  const normStatus = (status || '').toString().toLowerCase();

  let bg = 'var(--status-healthy-bg)';
  let fg = 'var(--status-healthy-fg)';
  let label = text || 'HEALTHY';
  let IconComponent: React.ElementType = ShieldCheck;

  if (normStatus.includes('risk') || normStatus.includes('clay') || normStatus.includes('at risk')) {
    bg = 'var(--status-risk-bg)';
    fg = 'var(--status-risk-fg)';
    if (!text) label = 'AT RISK';
    IconComponent = AlertTriangle;
  } else if (normStatus.includes('critical') || normStatus.includes('red')) {
    bg = 'var(--status-critical-bg)';
    fg = 'var(--status-critical-fg)';
    if (!text) label = 'CRITICAL';
    IconComponent = AlertCircle;
  }

  const isSmall = size === 'sm';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: isSmall ? '0.35rem' : '0.45rem',
        padding: isSmall ? '0.2rem 0.6rem' : '0.3rem 0.75rem',
        borderRadius: '9999px', // Pill radius
        backgroundColor: bg,
        color: fg,
        fontSize: isSmall ? '0.75rem' : '0.8125rem',
        fontWeight: 600,
        letterSpacing: '0.02em',
        textTransform: 'uppercase',
        whiteSpace: 'nowrap',
        lineHeight: 1.2,
        ...style
      }}
    >
      {showIcon && <IconComponent size={isSmall ? 13 : 15} strokeWidth={2.2} />}
      <span>{label}</span>
    </span>
  );
}

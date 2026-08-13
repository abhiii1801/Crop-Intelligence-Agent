import { useState } from 'react';
import { Info, ChevronDown, ChevronUp, Sprout, Droplets, Sun, Thermometer, TrendingUp } from 'lucide-react';
import { StatusChip } from './StatusChip';

export function HealthScoreExplanation() {
  const [expanded, setExpanded] = useState(false);

  const formulaWeights = [
    { name: 'Yield', weight: 25, color: 'var(--canopy-700)', icon: TrendingUp, desc: 'Ratio of actual harvested yield vs. target' },
    { name: 'Soil', weight: 25, color: 'var(--canopy-500)', icon: Sprout, desc: 'Soil moisture, Nitrogen & optimal pH 6.0–7.5' },
    { name: 'Water', weight: 20, color: 'var(--irrigation-teal)', icon: Droplets, desc: 'Root zone moisture & cumulative rainfall' },
    { name: 'NDVI', weight: 20, color: 'var(--moss-300)', icon: Sun, desc: 'Canopy vegetation index (chlorophyll density)' },
    { name: 'Weather', weight: 10, color: 'var(--clay-500)', icon: Thermometer, desc: 'Stress penalty for daily max temp > 30°C' }
  ];

  return (
    <div className="card" style={{ marginBottom: '1.5rem', background: 'var(--stone-100)', borderColor: 'var(--stone-200)' }}>
      <div 
        onClick={() => setExpanded(!expanded)}
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', userSelect: 'none' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <Info size={18} color="var(--canopy-700)" />
          <h3 style={{ margin: 0, fontSize: '0.95rem', fontFamily: 'var(--font-body)', fontWeight: 600, color: 'var(--ink-900)' }}>
            How Are Agronomic Health & Risk Scores Calculated?
          </h3>
        </div>
        <button className="ghost" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}>
          <span>{expanded ? 'Hide Formula' : 'View Formula'}</span>
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {expanded && (
        <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--stone-200)', fontSize: '0.875rem', lineHeight: '1.6' }}>
          <p className="text-subtle" style={{ marginBottom: '1rem' }}>
            The <strong>Composite Field Health Score (0–100)</strong> is calculated dynamically across 5 telemetry sub-domains using a weighted agronomic formula:
          </p>

          {/* Visual Stacked Proportion Bar */}
          <div style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', height: '10px', borderRadius: '5px', overflow: 'hidden', backgroundColor: 'var(--stone-300)', marginBottom: '0.75rem' }}>
              {formulaWeights.map((fw) => (
                <div 
                  key={fw.name}
                  style={{ width: `${fw.weight}%`, backgroundColor: fw.color }}
                  title={`${fw.name}: ${fw.weight}%`}
                />
              ))}
            </div>

            {/* Formula Chips */}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {formulaWeights.map((fw) => {
                const IconComponent = fw.icon;
                return (
                  <div
                    key={fw.name}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.3rem 0.65rem',
                      borderRadius: '6px',
                      background: 'var(--stone-50)',
                      border: '1px solid var(--stone-200)',
                      fontSize: '0.8125rem'
                    }}
                  >
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: fw.color }} />
                    <IconComponent size={13} color="var(--ink-600)" />
                    <span style={{ fontWeight: 600, color: 'var(--ink-900)' }}>{fw.name}</span>
                    <span className="text-mono" style={{ fontSize: '0.75rem', color: 'var(--ink-600)' }}>{fw.weight}%</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sub-domain descriptions */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem', margin: '1.25rem 0' }}>
            {formulaWeights.map((fw) => {
              const IconComponent = fw.icon;
              return (
                <div key={fw.name} style={{ padding: '0.75rem', borderRadius: '8px', background: 'var(--stone-50)', border: '1px solid var(--stone-200)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.25rem', fontWeight: 600 }}>
                    <IconComponent size={14} color={fw.color} />
                    <span>{fw.name} ({fw.weight}%)</span>
                  </div>
                  <div className="text-subtle" style={{ fontSize: '0.78rem' }}>{fw.desc}</div>
                </div>
              );
            })}
          </div>

          <h4 style={{ margin: '1rem 0 0.5rem 0', fontSize: '0.875rem' }}>
            Status & Risk Tiers
          </h4>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <StatusChip status="HEALTHY" text="HEALTHY (≥ 78.0): Optimal growing conditions" />
            <StatusChip status="AT RISK" text="AT RISK (60.0 – 77.9): Mild stress detected" />
            <StatusChip status="CRITICAL" text="CRITICAL (< 60.0): Severe stress; action needed" />
          </div>
        </div>
      )}
    </div>
  );
}

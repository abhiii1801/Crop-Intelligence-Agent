import { useState } from 'react';
import { Info, ChevronDown, ChevronUp, ShieldCheck, AlertCircle, AlertTriangle } from 'lucide-react';

export function HealthScoreExplanation() {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="card" style={{ marginBottom: '1.5rem', background: 'rgba(0,0,0,0.015)', border: '1px solid var(--mist)' }}>
      <div 
        onClick={() => setExpanded(!expanded)}
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', userSelect: 'none' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Info size={18} color="var(--moss)" />
          <h3 style={{ margin: 0, fontSize: '0.95rem', fontFamily: 'var(--font-display)', color: 'var(--ink)' }}>
            How Are Agronomic Health & Risk Scores Calculated?
          </h3>
        </div>
        <button style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '0.2rem', display: 'flex', alignItems: 'center' }}>
          {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>
      </div>

      {expanded && (
        <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--mist)', fontSize: '0.88rem', lineHeight: '1.6' }}>
          <p className="text-subtle" style={{ marginBottom: '1rem' }}>
            The <strong>Composite Field Health Score (0–100)</strong> is calculated dynamically across 5 telemetry sub-domains using a weighted agronomic algorithm:
          </p>

          <div style={{ background: 'var(--paper)', padding: '0.85rem 1rem', borderRadius: '6px', border: '1px solid var(--mist)', marginBottom: '1.25rem', fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}>
            <strong>Composite Score</strong> = (0.25 × Yield) + (0.25 × Soil) + (0.20 × Water) + (0.20 × NDVI) + (0.10 × Weather)
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem', marginBottom: '1.25rem' }}>
            <div style={{ padding: '0.75rem', borderRadius: '6px', background: 'var(--paper)', border: '1px solid var(--mist)' }}>
              <strong>🌾 Yield Score (25% Weight)</strong>
              <div className="text-subtle" style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
                Ratio of actual harvested yield vs. expected area yield target.
              </div>
            </div>

            <div style={{ padding: '0.75rem', borderRadius: '6px', background: 'var(--paper)', border: '1px solid var(--mist)' }}>
              <strong>🌱 Soil Health (25% Weight)</strong>
              <div className="text-subtle" style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
                Combines soil moisture (40%), soil Nitrogen (40%), and optimal pH 6.0–7.5 (20%).
              </div>
            </div>

            <div style={{ padding: '0.75rem', borderRadius: '6px', background: 'var(--paper)', border: '1px solid var(--mist)' }}>
              <strong>💧 Water Stress (20% Weight)</strong>
              <div className="text-subtle" style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
                Evaluates root zone soil moisture percentage and cumulative weekly rainfall.
              </div>
            </div>

            <div style={{ padding: '0.75rem', borderRadius: '6px', background: 'var(--paper)', border: '1px solid var(--mist)' }}>
              <strong>☀️ Crop Health (20% Weight)</strong>
              <div className="text-subtle" style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
                NDVI satellite vegetation index measuring canopy chlorophyll density (NDVI × 135).
              </div>
            </div>

            <div style={{ padding: '0.75rem', borderRadius: '6px', background: 'var(--paper)', border: '1px solid var(--mist)' }}>
              <strong>🌡️ Weather Stress (10% Weight)</strong>
              <div className="text-subtle" style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
                Temperature stress penalty applied when daily maximum exceeds 30°C.
              </div>
            </div>
          </div>

          <h4 style={{ margin: '1rem 0 0.5rem 0', fontSize: '0.88rem', fontFamily: 'var(--font-display)' }}>
            Status & Risk Tiers
          </h4>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--moss)', fontWeight: 600, fontSize: '0.82rem' }}>
              <ShieldCheck size={16} /> HEALTHY (≥ 78.0): Optimal growing conditions
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--clay)', fontWeight: 600, fontSize: '0.82rem' }}>
              <AlertTriangle size={16} /> AT RISK (60.0 – 77.9): Mild stress detected
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--signal-red)', fontWeight: 600, fontSize: '0.82rem' }}>
              <AlertCircle size={16} /> CRITICAL (&lt; 60.0): Severe stress; action needed
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

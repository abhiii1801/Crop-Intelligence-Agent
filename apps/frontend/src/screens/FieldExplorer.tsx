import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MetricBar } from '../components/MetricBar';
import { StatusChip } from '../components/StatusChip';
import { HealthScoreExplanation } from '../components/HealthScoreExplanation';
import { ArrowLeft, MessageSquare, Droplets, Sun, Activity, TrendingUp, Search, BarChart2, ArrowUpRight, ArrowDownRight } from 'lucide-react';

export default function FieldExplorer() {
  const { id } = useParams();
  const [field, setField] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/fields/${id}`)
      .then(res => res.json())
      .then(data => {
        setField(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return (
      <div className="card text-subtle" style={{ padding: '3rem', textAlign: 'center' }}>
        Loading field telemetry for {id}...
      </div>
    );
  }

  if (!field || field.detail) {
    return (
      <div>
        <Link to="/fields" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
          <ArrowLeft size={16} /> Back to Field Explorer
        </Link>
        <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
          <h2>Field {id} Not Found</h2>
          <p className="text-subtle" style={{ marginTop: '0.5rem' }}>
            The requested field ID does not exist in the active telemetry database.
          </p>
        </div>
      </div>
    );
  }

  const cropName = field.latest_crop?.crop || 'Wheat';
  const area = field.area_hectares || 5.0;
  const soilType = field.soil_type || 'Loamy';
  const irrigationType = field.irrigation_type || 'Drip';
  const farmerName = field.farmer_name || 'Farmer';
  const healthScore = field.health_score ?? 68;
  const risk = healthScore >= 78 ? 'healthy' : (healthScore >= 60 ? 'risk' : 'critical');
  const statusText = risk === 'healthy' ? 'HEALTHY' : (risk === 'risk' ? 'AT RISK' : 'CRITICAL');

  const yieldTons = field.latest_crop?.expected_yield_tons ? (field.latest_crop.expected_yield_tons / area).toFixed(2) : '3.80';

  return (
    <div>
      {/* Navigation Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <Link to="/fields" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}>
          <ArrowLeft size={18} />
          <span style={{ fontWeight: 500 }}>Back to Field Explorer</span>
        </Link>
        <div className="text-subtle">
          Field ID: <span className="text-mono" style={{ fontWeight: 600, color: 'var(--ink-900)' }}>{field.field_id}</span> · Region: {field.region}
        </div>
      </div>
      <hr />

      {/* Field Overview Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="text-display">
            {field.field_name || `Field ${field.field_id}`}
          </h1>
          <div className="text-subtle" style={{ marginTop: '0.25rem' }}>
            Managed by {farmerName} · {cropName} ({area} hectares) · {soilType} soil · {irrigationType} irrigation
          </div>
        </div>

        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <StatusChip status={statusText} text={`STATUS: ${statusText} (${healthScore}/100)`} size="md" />

          <Link to={`/agent?q=Analyze field ${field.field_id} crop health, yield history, and irrigation needs.`}>
            <button className="primary">
              <MessageSquare size={16} /> Ask Agent About Field →
            </button>
          </Link>
        </div>
      </div>

      {/* How Risk & Health Scores Are Calculated Explanation */}
      <HealthScoreExplanation />

      {/* Primary Telemetry Grid with MetricBars and Trend Indicators */}
      <div className="grid-12" style={{ marginBottom: '2rem' }}>
        <div className="card" style={{ gridColumn: 'span 4' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="text-subtle">Expected Yield</span>
            <Activity size={16} color="var(--canopy-700)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.6rem', margin: '0.5rem 0' }}>
            <div className="text-mono" style={{ fontSize: '1.6rem', fontWeight: 600 }}>{yieldTons} t/ha</div>
            <span style={{ fontSize: '0.78rem', color: 'var(--status-healthy-fg)', display: 'inline-flex', alignItems: 'center', fontWeight: 600 }}>
              <ArrowUpRight size={14} /> +2.4% vs avg
            </span>
          </div>
          <MetricBar value={65} status="risk" unit="%" showValue={true} />
        </div>

        <div className="card" style={{ gridColumn: 'span 4' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="text-subtle">NDVI Vegetation Index</span>
            <Sun size={16} color="var(--clay-500)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.6rem', margin: '0.5rem 0' }}>
            <div className="text-mono" style={{ fontSize: '1.6rem', fontWeight: 600 }}>0.48</div>
            <span style={{ fontSize: '0.78rem', color: 'var(--status-risk-fg)', display: 'inline-flex', alignItems: 'center', fontWeight: 600 }}>
              <ArrowDownRight size={14} /> -0.04 vs last
            </span>
          </div>
          <MetricBar value={48} status="risk" unit="" showValue={false} />
        </div>

        <div className="card" style={{ gridColumn: 'span 4' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="text-subtle">Soil Moisture</span>
            <Droplets size={16} color="var(--irrigation-teal)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.6rem', margin: '0.5rem 0' }}>
            <div className="text-mono" style={{ fontSize: '1.6rem', fontWeight: 600 }}>22.4%</div>
            <span style={{ fontSize: '0.78rem', color: 'var(--status-critical-fg)', display: 'inline-flex', alignItems: 'center', fontWeight: 600 }}>
              <ArrowDownRight size={14} /> -3.1% stress
            </span>
          </div>
          <MetricBar value={22} status="critical" unit="%" showValue={true} />
        </div>
      </div>

      {/* Secondary Metrics Card */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <h3 style={{ fontSize: '1rem', marginBottom: '1rem', fontWeight: 600 }}>
          Detailed Telemetry & Soil Chemistry
        </h3>
        <div className="grid-12">
          <div style={{ gridColumn: 'span 3' }}>
            <div className="text-subtle">Soil pH</div>
            <div className="text-mono" style={{ fontSize: '1.2rem', marginTop: '0.2rem', fontWeight: 600 }}>6.8 (Optimal)</div>
          </div>
          <div style={{ gridColumn: 'span 3' }}>
            <div className="text-subtle">Nitrogen (N)</div>
            <div className="text-mono" style={{ fontSize: '1.2rem', marginTop: '0.2rem', fontWeight: 600 }}>45.2 mg/kg</div>
          </div>
          <div style={{ gridColumn: 'span 3' }}>
            <div className="text-subtle">Phosphorus (P)</div>
            <div className="text-mono" style={{ fontSize: '1.2rem', marginTop: '0.2rem', fontWeight: 600 }}>18.5 mg/kg</div>
          </div>
          <div style={{ gridColumn: 'span 3' }}>
            <div className="text-subtle">Potassium (K)</div>
            <div className="text-mono" style={{ fontSize: '1.2rem', marginTop: '0.2rem', fontWeight: 600 }}>150.3 mg/kg</div>
          </div>
        </div>
      </div>

      {/* Suggested Diagnostics & Actions */}
      <div className="card" style={{ background: 'var(--stone-100)' }}>
        <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem', fontWeight: 600 }}>
          Agent Recommended Actions for {field.field_id}
        </h3>
        <p className="text-subtle" style={{ marginBottom: '1.25rem' }}>
          Soil moisture is below optimal thresholds. Soil nitrogen levels indicate potential mild nutrient stress.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link to={`/agent?q=Predict next season yield for field ${field.field_id}`}>
            <button className="primary">
              <TrendingUp size={16} /> Predict Yield
            </button>
          </Link>
          <Link to={`/agent?q=Check anomalies in field ${field.field_id} for ndvi and soil moisture`}>
            <button>
              <Search size={16} /> Detect Anomalies
            </button>
          </Link>
          <Link to={`/agent?q=Compare field ${field.field_id} with F001 over last week`}>
            <button>
              <BarChart2 size={16} /> Compare with Baseline
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}

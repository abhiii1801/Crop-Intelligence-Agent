import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { TickRow } from '../components/TickRow';
import { HealthScoreExplanation } from '../components/HealthScoreExplanation';
import { ArrowLeft, MessageSquare, AlertTriangle, Droplets, Sun, Activity } from 'lucide-react';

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

  return (
    <div>
      {/* Navigation Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <Link to="/fields" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}>
          <ArrowLeft size={18} />
          <span style={{ fontWeight: 500 }}>Back to Field Explorer</span>
        </Link>
        <div className="text-subtle">
          Field ID: <span className="text-mono" style={{ fontWeight: 600 }}>{field.field_id}</span> · Region: {field.region}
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
          <span style={{ 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '0.4rem', 
            padding: '0.3rem 0.75rem', 
            borderRadius: '4px', 
            fontSize: '0.85rem', 
            fontWeight: 600,
            background: 'rgba(162, 59, 59, 0.1)',
            color: 'var(--signal-red)',
            border: '1px solid var(--signal-red)'
          }}>
            <AlertTriangle size={14} /> STATUS: AT RISK
          </span>

          <Link to={`/agent?q=Analyze field ${field.field_id} crop health, yield history, and irrigation needs.`}>
            <button className="primary">
              <MessageSquare size={16} /> Ask Agent About Field →
            </button>
          </Link>
        </div>
      </div>

      {/* How Risk & Health Scores Are Calculated Explanation */}
      <HealthScoreExplanation />

      {/* Primary Telemetry Grid */}
      <div className="grid-12" style={{ marginBottom: '2rem' }}>
        <div className="card" style={{ gridColumn: 'span 4' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="text-subtle">Expected Yield</span>
            <Activity size={16} style={{ opacity: 0.6 }} />
          </div>
          <div className="text-metric" style={{ margin: '0.5rem 0' }}>
            {field.latest_crop?.expected_yield_tons ? (field.latest_crop.expected_yield_tons / area).toFixed(2) : '3.80'} t/ha
          </div>
          <TickRow percent={65} risk="clay" />
        </div>

        <div className="card" style={{ gridColumn: 'span 4' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="text-subtle">NDVI Vegetation Index</span>
            <Sun size={16} style={{ opacity: 0.6 }} />
          </div>
          <div className="text-metric" style={{ margin: '0.5rem 0' }}>0.48</div>
          <TickRow percent={48} risk="clay" />
        </div>

        <div className="card" style={{ gridColumn: 'span 4' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="text-subtle">Soil Moisture</span>
            <Droplets size={16} style={{ opacity: 0.6 }} />
          </div>
          <div className="text-metric" style={{ margin: '0.5rem 0' }}>22.4%</div>
          <TickRow percent={22} risk="red" />
        </div>
      </div>

      {/* Secondary Metrics Card */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <h3 style={{ fontSize: '1rem', marginBottom: '1rem', fontFamily: 'var(--font-display)' }}>
          Detailed Telemetry & Soil Chemistry
        </h3>
        <div className="grid-12">
          <div style={{ gridColumn: 'span 3' }}>
            <div className="text-subtle">Soil pH</div>
            <div className="text-mono" style={{ fontSize: '1.25rem', marginTop: '0.2rem' }}>6.8 (Optimal)</div>
          </div>
          <div style={{ gridColumn: 'span 3' }}>
            <div className="text-subtle">Nitrogen (N)</div>
            <div className="text-mono" style={{ fontSize: '1.25rem', marginTop: '0.2rem' }}>45.2 mg/kg</div>
          </div>
          <div style={{ gridColumn: 'span 3' }}>
            <div className="text-subtle">Phosphorus (P)</div>
            <div className="text-mono" style={{ fontSize: '1.25rem', marginTop: '0.2rem' }}>18.5 mg/kg</div>
          </div>
          <div style={{ gridColumn: 'span 3' }}>
            <div className="text-subtle">Potassium (K)</div>
            <div className="text-mono" style={{ fontSize: '1.25rem', marginTop: '0.2rem' }}>150.3 mg/kg</div>
          </div>
        </div>
      </div>

      {/* Suggested Diagnostics & Actions */}
      <div className="card" style={{ background: '#f4f3ed' }}>
        <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem', fontFamily: 'var(--font-display)' }}>
          Agent Recommended Actions for {field.field_id}
        </h3>
        <p className="text-subtle" style={{ marginBottom: '1rem' }}>
          Soil moisture is below optimal thresholds. Soil nitrogen levels indicate potential mild nutrient stress.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link to={`/agent?q=Predict next season yield for field ${field.field_id}`}>
            <button className="primary">
              🔮 Predict Yield
            </button>
          </Link>
          <Link to={`/agent?q=Check anomalies in field ${field.field_id} for ndvi and soil moisture`}>
            <button>
              🔍 Detect Anomalies
            </button>
          </Link>
          <Link to={`/agent?q=Compare field ${field.field_id} with F001 over last week`}>
            <button>
              📊 Compare with Baseline
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}

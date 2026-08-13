import { useEffect, useState } from 'react';
import { TickRow } from '../components/TickRow';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const [fields, setFields] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/fields')
      .then(res => res.json())
      .then(data => {
        setFields(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h1 className="text-display">Fields overview</h1>
        <div className="text-subtle">Region: All</div>
      </div>
      <hr />
      
      <div className="grid-12" style={{ marginBottom: '3rem' }}>
        <div style={{ gridColumn: 'span 3', padding: '1rem 0' }}>
          <div className="text-subtle">Total</div>
          <div className="text-metric">{loading ? '--' : fields.length}</div>
        </div>
        <div style={{ gridColumn: 'span 3', padding: '1rem 0' }}>
          <div className="text-subtle">Healthy</div>
          <div className="text-metric" style={{ color: 'var(--moss)' }}>{loading ? '--' : Math.floor(fields.length * 0.7)}</div>
        </div>
        <div style={{ gridColumn: 'span 3', padding: '1rem 0' }}>
          <div className="text-subtle">At risk</div>
          <div className="text-metric" style={{ color: 'var(--clay)' }}>{loading ? '--' : Math.floor(fields.length * 0.2)}</div>
        </div>
        <div style={{ gridColumn: 'span 3', padding: '1rem 0' }}>
          <div className="text-subtle">Critical</div>
          <div className="text-metric" style={{ color: 'var(--signal-red)' }}>{loading ? '--' : Math.floor(fields.length * 0.1)}</div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 className="text-display" style={{ fontSize: '18px' }}>Fields needing attention</h2>
        <Link to="/fields" style={{ fontSize: '0.9rem', fontWeight: 500 }}>
          View all fields in Explorer →
        </Link>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Field ID</th>
              <th>Crop</th>
              <th>Region</th>
              <th>Status</th>
              <th>Metrics</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5}>Loading fields...</td></tr>
            ) : fields.slice(0, 10).map((f: any, i: number) => {
              // Mocking risk calculation for display purposes
              const risk = i % 3 === 0 ? 'red' : (i % 2 === 0 ? 'clay' : 'healthy');
              const yieldPercent = risk === 'red' ? 30 : (risk === 'clay' ? 60 : 85);
              const statusText = risk === 'red' ? 'CRITICAL' : (risk === 'clay' ? 'AT RISK' : 'HEALTHY');
              const statusColor = risk === 'red' ? 'var(--signal-red)' : (risk === 'clay' ? 'var(--clay)' : 'var(--moss)');

              return (
                <tr key={f.field_id}>
                  <td className="text-mono">
                    <Link to={`/field/${f.field_id}`}>{f.field_id}</Link>
                  </td>
                  <td>{f.crop || 'Unknown'}</td>
                  <td>{f.region}</td>
                  <td style={{ color: statusColor, fontSize: '0.85rem', fontWeight: 500 }}>
                    ● {statusText}
                  </td>
                  <td style={{ width: '30%' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <span className="text-subtle" style={{ width: '40px' }}>yield</span>
                      <TickRow percent={yieldPercent} risk={risk} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { TickRow } from '../components/TickRow';
import { Link } from 'react-router-dom';
import { Pagination } from '../components/Pagination';

export default function Dashboard() {
  const [fields, setFields] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 20;

  useEffect(() => {
    fetch('/api/fields')
      .then(res => res.json())
      .then(data => {
        setFields(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const healthyCount = fields.filter(f => f.risk === 'healthy' || f.statusText === 'HEALTHY').length;
  const atRiskCount = fields.filter(f => f.risk === 'clay' || f.statusText === 'AT RISK').length;
  const criticalCount = fields.filter(f => f.risk === 'red' || f.statusText === 'CRITICAL').length;

  const totalPages = Math.ceil(fields.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedFields = fields.slice(startIndex, startIndex + pageSize);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h1 className="text-display">Fields Overview</h1>
        <div className="text-subtle">All 100 Managed Fields</div>
      </div>
      <hr />
      
      <div className="grid-12" style={{ marginBottom: '2.5rem' }}>
        <div style={{ gridColumn: 'span 3', padding: '1rem 0' }}>
          <div className="text-subtle">Total Fields</div>
          <div className="text-metric">{loading ? '--' : fields.length}</div>
        </div>
        <div style={{ gridColumn: 'span 3', padding: '1rem 0' }}>
          <div className="text-subtle">Healthy</div>
          <div className="text-metric" style={{ color: 'var(--moss)' }}>{loading ? '--' : healthyCount}</div>
        </div>
        <div style={{ gridColumn: 'span 3', padding: '1rem 0' }}>
          <div className="text-subtle">At Risk</div>
          <div className="text-metric" style={{ color: 'var(--clay)' }}>{loading ? '--' : atRiskCount}</div>
        </div>
        <div style={{ gridColumn: 'span 3', padding: '1rem 0' }}>
          <div className="text-subtle">Critical</div>
          <div className="text-metric" style={{ color: 'var(--signal-red)' }}>{loading ? '--' : criticalCount}</div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 className="text-display" style={{ fontSize: '18px' }}>Field Telemetry Directory ({fields.length} Fields)</h2>
        <Link to="/fields" style={{ fontSize: '0.9rem', fontWeight: 500 }}>
          View in Field Explorer →
        </Link>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Field ID</th>
              <th>Crop</th>
              <th>Region</th>
              <th>Health Score</th>
              <th>Status</th>
              <th>Yield Index</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6}>Loading fields...</td></tr>
            ) : paginatedFields.map((f: any) => {
              const risk = f.risk || (f.statusText === 'CRITICAL' ? 'red' : f.statusText === 'AT RISK' ? 'clay' : 'healthy');
              const statusText = f.statusText || 'HEALTHY';
              const statusColor = risk === 'red' ? 'var(--signal-red)' : (risk === 'clay' ? 'var(--clay)' : 'var(--moss)');
              const yieldPercent = Math.round(f.sub_scores?.yield_performance || (risk === 'red' ? 35 : risk === 'clay' ? 62 : 88));

              return (
                <tr key={f.field_id}>
                  <td className="text-mono">
                    <Link to={`/field/${f.field_id}`}>{f.field_id}</Link>
                  </td>
                  <td>{f.crop || 'Wheat'}</td>
                  <td>{f.region}</td>
                  <td className="text-mono" style={{ fontWeight: 600 }}>{f.health_score ?? '--'}/100</td>
                  <td style={{ color: statusColor, fontSize: '0.85rem', fontWeight: 600 }}>
                    ● {statusText}
                  </td>
                  <td style={{ width: '25%' }}>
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

        <Pagination 
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={fields.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  );
}

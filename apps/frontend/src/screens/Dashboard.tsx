import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MetricBar } from '../components/MetricBar';
import { StatusChip } from '../components/StatusChip';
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
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h1 className="text-display">Fields Overview</h1>
        <div className="text-subtle">All {fields.length || 100} Managed Fields</div>
      </div>
      <hr />
      
      {/* 4 Stat Cards */}
      <div className="grid-12" style={{ marginBottom: '2.25rem' }}>
        <div className="stat-card" style={{ gridColumn: 'span 3' }}>
          <div className="text-subtle">Total Fields</div>
          <div className="stat-number">{loading ? '--' : fields.length}</div>
        </div>
        <div className="stat-card healthy" style={{ gridColumn: 'span 3' }}>
          <div className="text-subtle">Healthy</div>
          <div className="stat-number" style={{ color: 'var(--status-healthy-fg)' }}>{loading ? '--' : healthyCount}</div>
        </div>
        <div className="stat-card risk" style={{ gridColumn: 'span 3' }}>
          <div className="text-subtle">At Risk</div>
          <div className="stat-number" style={{ color: 'var(--status-risk-fg)' }}>{loading ? '--' : atRiskCount}</div>
        </div>
        <div className="stat-card critical" style={{ gridColumn: 'span 3' }}>
          <div className="text-subtle">Critical</div>
          <div className="stat-number" style={{ color: 'var(--status-critical-fg)' }}>{loading ? '--' : criticalCount}</div>
        </div>
      </div>

      {/* Directory Section Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 className="text-display" style={{ fontSize: '1.35rem' }}>Field Telemetry Directory ({fields.length} Fields)</h2>
        <Link to="/fields" style={{ fontSize: '0.875rem', fontWeight: 600 }}>
          View in Field Explorer →
        </Link>
      </div>

      {/* Table Card */}
      <div className="card" style={{ padding: '1rem 1.25rem' }}>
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
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '2rem' }}>Loading fields...</td></tr>
            ) : paginatedFields.map((f: any) => {
              const risk = f.risk || (f.statusText === 'CRITICAL' ? 'red' : f.statusText === 'AT RISK' ? 'clay' : 'healthy');
              const statusText = f.statusText || (risk === 'red' ? 'CRITICAL' : risk === 'clay' ? 'AT RISK' : 'HEALTHY');
              const yieldPercent = Math.round(f.sub_scores?.yield_performance || (risk === 'red' ? 35 : risk === 'clay' ? 62 : 88));

              return (
                <tr key={f.field_id}>
                  <td className="text-mono">
                    <Link to={`/field/${f.field_id}`} style={{ fontWeight: 600 }}>{f.field_id}</Link>
                  </td>
                  <td>{f.crop || 'Wheat'}</td>
                  <td className="text-subtle" style={{ opacity: 0.9 }}>{f.region}</td>
                  <td className="text-mono" style={{ fontWeight: 600, color: 'var(--ink-900)' }}>{f.health_score ?? '--'}/100</td>
                  <td>
                    <StatusChip status={statusText} />
                  </td>
                  <td style={{ width: '28%' }}>
                    <MetricBar value={yieldPercent} status={risk} unit="%" showValue={true} />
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

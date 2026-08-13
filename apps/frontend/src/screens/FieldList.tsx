import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MetricBar } from '../components/MetricBar';
import { StatusChip } from '../components/StatusChip';
import { Pagination } from '../components/Pagination';
import { HealthScoreExplanation } from '../components/HealthScoreExplanation';
import { Search, Filter, MapPin, Sprout, MessageSquare } from 'lucide-react';

export default function FieldList() {
  const [fields, setFields] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('All');
  const [selectedSoil, setSelectedSoil] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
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

  // Filter fields
  const filteredFields = fields.filter(f => {
    const q = searchQuery.toLowerCase().trim();
    const statusText = f.statusText || (f.risk === 'red' ? 'CRITICAL' : f.risk === 'clay' ? 'AT RISK' : 'HEALTHY');
    const matchesSearch = !q || 
      f.field_id?.toLowerCase().includes(q) ||
      f.field_name?.toLowerCase().includes(q) ||
      f.region?.toLowerCase().includes(q) ||
      f.crop?.toLowerCase().includes(q) ||
      f.soil_type?.toLowerCase().includes(q);

    const matchesRegion = selectedRegion === 'All' || f.region === selectedRegion;
    const matchesSoil = selectedSoil === 'All' || f.soil_type === selectedSoil;
    const matchesStatus = selectedStatus === 'All' || statusText === selectedStatus;

    return matchesSearch && matchesRegion && matchesSoil && matchesStatus;
  });

  // Reset page on filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedRegion, selectedSoil, selectedStatus]);

  const totalPages = Math.ceil(filteredFields.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedFields = filteredFields.slice(startIndex, startIndex + pageSize);

  const regions = ['All', ...Array.from(new Set(fields.map(f => f.region).filter(Boolean)))];
  const soils = ['All', ...Array.from(new Set(fields.map(f => f.soil_type).filter(Boolean)))];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div>
          <h1 className="text-display">Field Explorer</h1>
          <div className="text-subtle" style={{ marginTop: '0.25rem' }}>
            Search, filter, and inspect agricultural field telemetry across all {fields.length || 100} fields
          </div>
        </div>
        <div className="text-subtle">
          Showing {filteredFields.length} of {fields.length} fields
        </div>
      </div>
      <hr />

      {/* Health Score Calculation Explanation Banner */}
      <HealthScoreExplanation />

      {/* Search and Filters Bar */}
      <div className="card" style={{ marginBottom: '2rem', padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: 1, minWidth: '240px', position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={16} color="var(--ink-400)" style={{ position: 'absolute', left: '0.85rem' }} />
            <input 
              type="text" 
              placeholder="Search by Field ID (e.g. F001), Crop, Region, or Soil..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '2.5rem', width: '100%' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={15} color="var(--ink-600)" />
            <span className="text-subtle">Region:</span>
            <select 
              value={selectedRegion} 
              onChange={e => setSelectedRegion(e.target.value)}
            >
              {regions.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="text-subtle">Soil:</span>
            <select 
              value={selectedSoil} 
              onChange={e => setSelectedSoil(e.target.value)}
            >
              {soils.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="text-subtle">Status:</span>
            <select 
              value={selectedStatus} 
              onChange={e => setSelectedStatus(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="HEALTHY">HEALTHY</option>
              <option value="AT RISK">AT RISK</option>
              <option value="CRITICAL">CRITICAL</option>
            </select>
          </div>
        </div>
      </div>

      {/* Field Cards Grid */}
      {loading ? (
        <div className="card text-subtle" style={{ padding: '3rem', textAlign: 'center' }}>
          Loading field telemetry...
        </div>
      ) : filteredFields.length === 0 ? (
        <div className="card text-subtle" style={{ padding: '3rem', textAlign: 'center' }}>
          No fields matched your search criteria. Try clearing search or filters.
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
            {paginatedFields.map(f => {
              const risk = f.risk || (f.statusText === 'CRITICAL' ? 'red' : f.statusText === 'AT RISK' ? 'clay' : 'healthy');
              const statusText = f.statusText || (risk === 'red' ? 'CRITICAL' : risk === 'clay' ? 'AT RISK' : 'HEALTHY');
              const yieldPercent = Math.round(f.sub_scores?.yield_performance || (risk === 'red' ? 35 : risk === 'clay' ? 62 : 88));

              return (
                <div key={f.field_id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                      <div className="text-mono" style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--ink-900)' }}>
                        {f.field_id} {f.field_name ? `· ${f.field_name}` : ''}
                      </div>
                      <StatusChip status={statusText} text={`${statusText} (${f.health_score ?? '--'})`} />
                    </div>

                    <div className="text-subtle" style={{ marginBottom: '1rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <MapPin size={14} color="var(--ink-600)" />
                        <span>{f.region} · {f.soil_type || 'Loamy soil'}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Sprout size={14} color="var(--canopy-700)" />
                        <span>Active Crop: <strong style={{ color: 'var(--ink-900)' }}>{f.crop || 'Wheat'}</strong> ({f.area_hectares} ha)</span>
                      </div>
                    </div>

                    <div style={{ marginBottom: '1.25rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--ink-600)', marginBottom: '0.35rem' }}>
                        <span>Yield Index</span>
                        <span className="text-mono" style={{ fontWeight: 500 }}>{yieldPercent}%</span>
                      </div>
                      <MetricBar value={yieldPercent} status={risk} showValue={false} height={6} />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <Link to={`/field/${f.field_id}`} style={{ flex: 1 }}>
                      <button className="primary" style={{ width: '100%', justifyContent: 'center' }}>
                        View Field Profile →
                      </button>
                    </Link>
                    <Link to={`/agent?q=Analyze field ${f.field_id} crop health and status`}>
                      <button className="ghost" title="Ask agent about this field" style={{ border: '1px solid var(--stone-300)' }}>
                        <MessageSquare size={16} />
                      </button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          <Pagination 
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredFields.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
          />
        </>
      )}
    </div>
  );
}

import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';

export interface ChartDataset {
  label: string;
  data: number[];
  color?: string;
}

export interface ChartSpec {
  widget?: string;
  chart_type: 'line' | 'bar' | 'pie' | 'doughnut' | 'radar';
  title: string;
  labels: string[];
  datasets: ChartDataset[];
  x_axis_label?: string;
  y_axis_label?: string;
}

const COLOR_PALETTE = [
  '#3B5D46', // Moss
  '#C87D55', // Clay
  '#2563EB', // Blue
  '#10B981', // Emerald
  '#8B5CF6', // Purple
  '#F59E0B', // Amber
  '#EC4899', // Pink
];

export default function ChartWidget({ spec }: { spec: ChartSpec }) {
  if (!spec || !spec.labels || !spec.datasets) return null;

  const { chart_type, title, labels, datasets, x_axis_label, y_axis_label } = spec;

  // Transform labels + datasets into Recharts formatted array
  const formattedData = labels.map((label, idx) => {
    const row: Record<string, any> = { category: label };
    datasets.forEach(ds => {
      row[ds.label] = ds.data[idx] !== undefined ? ds.data[idx] : 0;
    });
    return row;
  });

  // Pie chart data transformation
  const pieData = labels.map((label, idx) => ({
    name: label,
    value: datasets[0]?.data[idx] !== undefined ? Math.abs(datasets[0].data[idx]) : 0
  }));

  const renderChartContent = () => {
    switch (chart_type) {
      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={formattedData} margin={{ top: 15, right: 20, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--mist)" />
              <XAxis dataKey="category" label={{ value: x_axis_label, position: 'insideBottom', offset: -10, fontSize: 11, fill: 'var(--subtle)' }} tick={{ fontSize: 11, fill: 'var(--subtle)' }} />
              <YAxis label={{ value: y_axis_label, angle: -90, position: 'insideLeft', fontSize: 11, fill: 'var(--subtle)' }} tick={{ fontSize: 11, fill: 'var(--subtle)' }} />
              <Tooltip contentStyle={{ background: 'var(--paper)', borderRadius: '8px', border: '1px solid var(--mist)', fontSize: '0.85rem', color: 'var(--charcoal)' }} />
              <Legend wrapperStyle={{ fontSize: '0.8rem', paddingTop: '10px' }} />
              {datasets.map((ds, idx) => (
                <Bar key={ds.label} dataKey={ds.label} fill={ds.color || COLOR_PALETTE[idx % COLOR_PALETTE.length]} radius={[4, 4, 0, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        );

      case 'pie':
      case 'doughnut':
        return (
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={chart_type === 'doughnut' ? 50 : 0}
                outerRadius={90}
                paddingAngle={3}
                label={({ name, percent }) => `${name}: ${((percent || 0) * 100).toFixed(0)}%`}
              >
                {pieData.map((_, idx) => (
                  <Cell key={`cell-${idx}`} fill={COLOR_PALETTE[idx % COLOR_PALETTE.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: 'var(--paper)', borderRadius: '8px', border: '1px solid var(--mist)', fontSize: '0.85rem', color: 'var(--charcoal)' }} />
              <Legend wrapperStyle={{ fontSize: '0.8rem' }} />
            </PieChart>
          </ResponsiveContainer>
        );

      case 'radar':
        return (
          <ResponsiveContainer width="100%" height={260}>
            <RadarChart data={formattedData} margin={{ top: 10, right: 20, left: 20, bottom: 10 }}>
              <PolarGrid stroke="var(--mist)" />
              <PolarAngleAxis dataKey="category" tick={{ fontSize: 11, fill: 'var(--subtle)' }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
              {datasets.map((ds, idx) => (
                <Radar key={ds.label} name={ds.label} dataKey={ds.label} stroke={COLOR_PALETTE[idx % COLOR_PALETTE.length]} fill={COLOR_PALETTE[idx % COLOR_PALETTE.length]} fillOpacity={0.4} />
              ))}
              <Tooltip contentStyle={{ background: 'var(--paper)', borderRadius: '8px', border: '1px solid var(--mist)', fontSize: '0.85rem', color: 'var(--charcoal)' }} />
              <Legend wrapperStyle={{ fontSize: '0.8rem' }} />
            </RadarChart>
          </ResponsiveContainer>
        );

      case 'line':
      default:
        return (
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={formattedData} margin={{ top: 15, right: 20, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--mist)" />
              <XAxis dataKey="category" label={{ value: x_axis_label, position: 'insideBottom', offset: -10, fontSize: 11, fill: 'var(--subtle)' }} tick={{ fontSize: 11, fill: 'var(--subtle)' }} />
              <YAxis label={{ value: y_axis_label, angle: -90, position: 'insideLeft', fontSize: 11, fill: 'var(--subtle)' }} tick={{ fontSize: 11, fill: 'var(--subtle)' }} />
              <Tooltip contentStyle={{ background: 'var(--paper)', borderRadius: '8px', border: '1px solid var(--mist)', fontSize: '0.85rem', color: 'var(--charcoal)' }} />
              <Legend wrapperStyle={{ fontSize: '0.8rem', paddingTop: '10px' }} />
              {datasets.map((ds, idx) => (
                <Line key={ds.label} type="monotone" dataKey={ds.label} stroke={ds.color || COLOR_PALETTE[idx % COLOR_PALETTE.length]} strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        );
    }
  };

  return (
    <div style={{
      margin: '1.25rem 0',
      padding: '1.25rem',
      maxWidth: '650px',
      width: '100%',
      background: 'rgba(0,0,0,0.015)',
      border: '1px solid var(--mist)',
      borderRadius: '8px'
    }}>
      {title && (
        <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem', fontWeight: 600, color: 'var(--charcoal)', textAlign: 'center' }}>
          📊 {title}
        </h4>
      )}
      {renderChartContent()}
    </div>
  );
}

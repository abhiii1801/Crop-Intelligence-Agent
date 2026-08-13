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
  CartesianGrid,
  LabelList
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
  '#2C4A38', // Canopy 700 (Primary)
  '#2E6E6E', // Irrigation Teal (Secondary)
  '#A9C4AC', // Moss 300
  '#A85C3F', // Clay 500
  '#35663F', // Status Healthy
  '#966B1F', // Status Risk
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

  const showBarLabels = labels.length <= 6;

  const renderChartContent = () => {
    switch (chart_type) {
      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={formattedData} margin={{ top: 20, right: 20, left: 0, bottom: 20 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--stone-200)" strokeOpacity={0.6} />
              <XAxis 
                dataKey="category" 
                tickLine={false}
                axisLine={{ stroke: 'var(--stone-200)' }}
                label={{ value: x_axis_label, position: 'insideBottom', offset: -10, fontSize: 11, fill: 'var(--ink-400)', fontFamily: 'var(--font-mono)' }} 
                tick={{ fontSize: 11, fill: 'var(--ink-400)', fontFamily: 'var(--font-mono)' }} 
              />
              <YAxis 
                tickLine={false}
                axisLine={{ stroke: 'var(--stone-200)' }}
                label={{ value: y_axis_label, angle: -90, position: 'insideLeft', fontSize: 11, fill: 'var(--ink-400)', fontFamily: 'var(--font-mono)' }} 
                tick={{ fontSize: 11, fill: 'var(--ink-400)', fontFamily: 'var(--font-mono)' }} 
              />
              <Tooltip 
                contentStyle={{ 
                  background: 'var(--stone-100)', 
                  borderRadius: '8px', 
                  border: '1px solid var(--stone-200)', 
                  fontSize: '0.8125rem', 
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--ink-900)',
                  boxShadow: '0 4px 12px rgba(27,33,28,0.08)'
                }} 
              />
              <Legend wrapperStyle={{ fontSize: '0.8125rem', paddingTop: '10px', fontFamily: 'var(--font-body)' }} />
              {datasets.map((ds, idx) => (
                <Bar 
                  key={ds.label} 
                  dataKey={ds.label} 
                  fill={ds.color || COLOR_PALETTE[idx % COLOR_PALETTE.length]} 
                  radius={[4, 4, 0, 0]} 
                >
                  {showBarLabels && (
                    <LabelList 
                      dataKey={ds.label} 
                      position="top" 
                      style={{ fontSize: '10px', fill: 'var(--ink-600)', fontFamily: 'var(--font-mono)', fontWeight: 500 }} 
                    />
                  )}
                </Bar>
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
              <Tooltip 
                contentStyle={{ 
                  background: 'var(--stone-100)', 
                  borderRadius: '8px', 
                  border: '1px solid var(--stone-200)', 
                  fontSize: '0.8125rem', 
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--ink-900)'
                }} 
              />
              <Legend wrapperStyle={{ fontSize: '0.8125rem', fontFamily: 'var(--font-body)' }} />
            </PieChart>
          </ResponsiveContainer>
        );

      case 'radar':
        return (
          <ResponsiveContainer width="100%" height={260}>
            <RadarChart data={formattedData} margin={{ top: 10, right: 20, left: 20, bottom: 10 }}>
              <PolarGrid stroke="var(--stone-200)" />
              <PolarAngleAxis dataKey="category" tick={{ fontSize: 11, fill: 'var(--ink-600)', fontFamily: 'var(--font-mono)' }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10, fontFamily: 'var(--font-mono)' }} />
              {datasets.map((ds, idx) => (
                <Radar 
                  key={ds.label} 
                  name={ds.label} 
                  dataKey={ds.label} 
                  stroke={COLOR_PALETTE[idx % COLOR_PALETTE.length]} 
                  fill={COLOR_PALETTE[idx % COLOR_PALETTE.length]} 
                  fillOpacity={0.4} 
                />
              ))}
              <Tooltip 
                contentStyle={{ 
                  background: 'var(--stone-100)', 
                  borderRadius: '8px', 
                  border: '1px solid var(--stone-200)', 
                  fontSize: '0.8125rem', 
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--ink-900)'
                }} 
              />
              <Legend wrapperStyle={{ fontSize: '0.8125rem', fontFamily: 'var(--font-body)' }} />
            </RadarChart>
          </ResponsiveContainer>
        );

      case 'line':
      default:
        return (
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={formattedData} margin={{ top: 15, right: 20, left: 0, bottom: 20 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--stone-200)" strokeOpacity={0.6} />
              <XAxis 
                dataKey="category" 
                tickLine={false}
                axisLine={{ stroke: 'var(--stone-200)' }}
                label={{ value: x_axis_label, position: 'insideBottom', offset: -10, fontSize: 11, fill: 'var(--ink-400)', fontFamily: 'var(--font-mono)' }} 
                tick={{ fontSize: 11, fill: 'var(--ink-400)', fontFamily: 'var(--font-mono)' }} 
              />
              <YAxis 
                tickLine={false}
                axisLine={{ stroke: 'var(--stone-200)' }}
                label={{ value: y_axis_label, angle: -90, position: 'insideLeft', fontSize: 11, fill: 'var(--ink-400)', fontFamily: 'var(--font-mono)' }} 
                tick={{ fontSize: 11, fill: 'var(--ink-400)', fontFamily: 'var(--font-mono)' }} 
              />
              <Tooltip 
                contentStyle={{ 
                  background: 'var(--stone-100)', 
                  borderRadius: '8px', 
                  border: '1px solid var(--stone-200)', 
                  fontSize: '0.8125rem', 
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--ink-900)'
                }} 
              />
              <Legend wrapperStyle={{ fontSize: '0.8125rem', paddingTop: '10px', fontFamily: 'var(--font-body)' }} />
              {datasets.map((ds, idx) => (
                <Line 
                  key={ds.label} 
                  type="monotone" 
                  dataKey={ds.label} 
                  stroke={ds.color || COLOR_PALETTE[idx % COLOR_PALETTE.length]} 
                  strokeWidth={2.5} 
                  dot={{ r: 3.5, fill: ds.color || COLOR_PALETTE[idx % COLOR_PALETTE.length] }} 
                  activeDot={{ r: 5 }} 
                />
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
      background: 'var(--stone-100)',
      border: '1px solid var(--stone-200)',
      borderRadius: '10px',
      boxShadow: '0 1px 2px rgba(27, 33, 28, 0.04), 0 4px 12px rgba(27, 33, 28, 0.03)'
    }}>
      {title && (
        <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.9375rem', fontWeight: 600, color: 'var(--ink-900)', textAlign: 'center' }}>
          {title}
        </h4>
      )}
      {renderChartContent()}
    </div>
  );
}

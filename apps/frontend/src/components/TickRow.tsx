

export function TickRow({ percent, risk = 'healthy' }: { percent: number, risk?: 'healthy' | 'clay' | 'red' }) {
  let fillClass = 'tick-row-fill';
  if (risk === 'clay') fillClass += ' risk-clay';
  if (risk === 'red') fillClass += ' risk-red';

  return (
    <div className="tick-row-container">
      <div className="tick-row-bg" />
      <div className={fillClass} style={{ width: `${percent}%` }} />
    </div>
  );
}

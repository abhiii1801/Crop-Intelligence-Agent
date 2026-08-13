import { MetricBar } from './MetricBar';

export function TickRow({ percent, risk = 'healthy' }: { percent: number; risk?: 'healthy' | 'clay' | 'red' | string }) {
  return <MetricBar value={percent} status={risk} showValue={false} height={6} />;
}

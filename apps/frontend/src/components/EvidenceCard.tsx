import { useState } from 'react';
import { FileText, ChevronDown, ChevronUp } from 'lucide-react';
import { MetricBar } from './MetricBar';

export interface EvidenceCardProps {
  source: string;
  relevanceScore?: number;
  qualityRating?: string;
  excerpt: string;
  metadata?: Record<string, any>;
}

const stripMarkdown = (str: string) => {
  if (!str) return '';
  return str
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/^Excerpt:\s*/i, '')
    .replace(/^Quality:\s*/i, '')
    .replace(/^Source:\s*/i, '')
    .replace(/^Document:\s*/i, '')
    .replace(/^Relevance:\s*/i, '')
    .trim();
};

export function EvidenceCard({ source, relevanceScore = 46, qualityRating, excerpt }: EvidenceCardProps) {
  const [expanded, setExpanded] = useState(false);

  const cleanSource = stripMarkdown(source);
  const cleanQuality = stripMarkdown(qualityRating || '');
  const cleanExcerpt = stripMarkdown(excerpt || '');

  // Clean filename representation from path
  const sourceName = cleanSource ? cleanSource.split('/').pop()?.replace('.pdf', '').replace('.txt', '') || cleanSource : 'Research Document';

  return (
    <div 
      style={{
        background: 'var(--stone-100)',
        border: '1px solid var(--stone-200)',
        borderRadius: '8px',
        padding: '0.85rem 1rem',
        margin: '0.65rem 0',
        boxShadow: '0 1px 2px rgba(27,33,28,0.03)'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <FileText size={16} color="var(--canopy-700)" />
          <span className="text-mono" style={{ fontWeight: 600, fontSize: '0.8125rem', color: 'var(--ink-900)' }}>
            {sourceName}
          </span>
          {cleanQuality && (
            <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', borderRadius: '4px', background: 'var(--stone-200)', color: 'var(--ink-600)', fontWeight: 500 }}>
              {cleanQuality}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '120px' }}>
            <MetricBar value={relevanceScore} max={100} unit="%" height={5} status="healthy" showValue={true} />
          </div>

          <button
            className="ghost"
            onClick={() => setExpanded(!expanded)}
            style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
          >
            <span>{expanded ? 'Less' : 'Excerpt'}</span>
            {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        </div>
      </div>

      {expanded ? (
        <div style={{ marginTop: '0.65rem', paddingTop: '0.65rem', borderTop: '1px solid var(--stone-200)', fontSize: '0.85rem', color: 'var(--ink-600)', lineHeight: '1.5' }}>
          <p style={{ fontStyle: 'italic' }}>"{cleanExcerpt}"</p>
        </div>
      ) : (
        <div style={{ marginTop: '0.35rem', fontSize: '0.8125rem', color: 'var(--ink-600)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {cleanExcerpt}
        </div>
      )}
    </div>
  );
}

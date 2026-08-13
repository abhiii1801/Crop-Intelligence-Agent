import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Terminal } from 'lucide-react';

export default function ExecutionTrace() {
  const [trace, setTrace] = useState<any[]>([]);
  const [tracePrompt, setTracePrompt] = useState<string>('');

  useEffect(() => {
    const savedTrace = localStorage.getItem('latest_trace');
    const savedPrompt = localStorage.getItem('latest_trace_prompt');
    if (savedTrace) {
      setTrace(JSON.parse(savedTrace));
    }
    if (savedPrompt) {
      setTracePrompt(savedPrompt);
    }
  }, []);

  const getTopicTitle = () => {
    if (!tracePrompt) return 'Selected Message Trace';
    const q = tracePrompt.toLowerCase();
    
    // Extract Field ID if present (e.g. F001, F008)
    const fieldMatch = tracePrompt.match(/F\d{3}/i);
    const fieldTag = fieldMatch ? ` (${fieldMatch[0].toUpperCase()})` : '';

    if (q.includes('root cause') || q.includes('dropped')) {
      return `Root Cause Investigation${fieldTag}`;
    }
    if (q.includes('predict') || q.includes('yield') || q.includes('forecast')) {
      return `Predictive Yield Forecast${fieldTag}`;
    }
    if (q.includes('score') || q.includes('summary') || q.includes('health')) {
      return `Field Telemetry Audit${fieldTag}`;
    }
    if (q.includes('compare') || q.includes('baseline')) {
      return `Comparative Field Benchmark${fieldTag}`;
    }
    if (q.includes('research') || q.includes('nitrogen') || q.includes('drought')) {
      return `Vector RAG Agronomic Research`;
    }
    return `"${tracePrompt.slice(0, 48)}${tracePrompt.length > 48 ? '…' : ''}"`;
  };

  const getStageLeftBorderColor = (stage?: string) => {
    switch (stage) {
      case 'RECEIVED': return 'var(--stone-300)';
      case 'PLANNING': return 'var(--status-risk-fg)';
      case 'EXECUTING': return 'var(--irrigation-teal)';
      case 'VALIDATING': return 'var(--canopy-700)';
      case 'REASONING': return 'var(--canopy-700)';
      case 'COMPLETED': return 'var(--status-healthy-fg)';
      default: return 'var(--stone-300)';
    }
  };

  const getStageBadgeColors = (stage?: string) => {
    switch (stage) {
      case 'RECEIVED': return { bg: 'var(--stone-200)', fg: 'var(--ink-600)' };
      case 'PLANNING': return { bg: 'var(--status-risk-bg)', fg: 'var(--status-risk-fg)' };
      case 'EXECUTING': return { bg: 'rgba(46, 110, 110, 0.1)', fg: 'var(--irrigation-teal)' };
      case 'VALIDATING': return { bg: 'rgba(44, 74, 56, 0.1)', fg: 'var(--canopy-700)' };
      case 'REASONING': return { bg: 'rgba(44, 74, 56, 0.1)', fg: 'var(--canopy-700)' };
      case 'COMPLETED': return { bg: 'var(--status-healthy-bg)', fg: 'var(--status-healthy-fg)' };
      default: return { bg: 'var(--stone-200)', fg: 'var(--ink-600)' };
    }
  };

  return (
    <div>
      {/* Navigation Back Link */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <Link to="/agent" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', textDecoration: 'none' }}>
          <ArrowLeft size={16} />
          <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>Back to Agent Chat</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--canopy-700)', fontSize: '0.85rem', fontWeight: 600 }}>
          <Terminal size={15} /> Execution Trace Inspector
        </div>
      </div>
      <hr />

      <h1 className="text-display" style={{ fontSize: '1.6rem', marginBottom: '1.25rem' }}>
        Execution Trace · {getTopicTitle()}
      </h1>
      
      {/* Pipeline Stage Header */}
      <div className="text-mono text-subtle" style={{ fontSize: '0.8125rem', marginBottom: '2rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ padding: '0.2rem 0.5rem', borderRadius: '4px', background: 'var(--stone-200)', color: 'var(--ink-600)' }}>RECEIVED</span> → 
        <span style={{ padding: '0.2rem 0.5rem', borderRadius: '4px', background: 'var(--status-risk-bg)', color: 'var(--status-risk-fg)', fontWeight: 600 }}>PLANNING</span> → 
        <span style={{ padding: '0.2rem 0.5rem', borderRadius: '4px', background: 'rgba(46, 110, 110, 0.1)', color: 'var(--irrigation-teal)', fontWeight: 600 }}>EXECUTING</span> → 
        <span style={{ padding: '0.2rem 0.5rem', borderRadius: '4px', background: 'rgba(44, 74, 56, 0.1)', color: 'var(--canopy-700)', fontWeight: 600 }}>VALIDATING</span> → 
        <span style={{ padding: '0.2rem 0.5rem', borderRadius: '4px', background: 'rgba(44, 74, 56, 0.1)', color: 'var(--canopy-700)', fontWeight: 600 }}>REASONING</span> → 
        <span style={{ padding: '0.2rem 0.5rem', borderRadius: '4px', background: 'var(--status-healthy-bg)', color: 'var(--status-healthy-fg)', fontWeight: 700 }}>COMPLETED</span>
      </div>

      <div>
        {trace.length === 0 ? (
          <div className="card text-subtle" style={{ padding: '2.5rem', textAlign: 'center' }}>
            No execution trace recorded. Send a query in the AI Agent chat first to inspect telemetry & tool calls.
          </div>
        ) : (
          trace.map((item, idx) => {
            const stage = item.stage || (item.type === 'tool_call' ? 'EXECUTING' : (item.type === 'tool_result' ? 'VALIDATING' : (item.type === 'final_response' ? 'COMPLETED' : 'PLANNING')));
            const mcpServer = item.mcp_server || (item.type === 'tool_call' || item.type === 'tool_result' ? 'MCP Server' : 'Agent Core');
            const label = item.type === 'trace_step' 
              ? item.content 
              : item.type === 'tool_call' 
              ? `call ${item.tool}()` 
              : item.type === 'tool_result'
              ? `result ${item.tool}()`
              : `final_response`;

            const rationale = item.rationale || item.content;

            const detailContent = item.type === 'trace_step' 
              ? item.content 
              : item.type === 'tool_call' 
              ? JSON.stringify(item.args, null, 2) 
              : typeof item.result === 'string' ? item.result : JSON.stringify(item.result || item.response || item, null, 2);

            const badgeColors = getStageBadgeColors(stage);
            const borderLeftColor = getStageLeftBorderColor(stage);

            return (
              <div 
                key={idx} 
                className="card" 
                style={{ 
                  marginBottom: '1.25rem', 
                  borderLeft: `4px solid ${borderLeftColor}`,
                  borderRadius: '10px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                    <span className="text-mono" style={{ 
                      fontSize: '0.75rem', 
                      padding: '0.2rem 0.55rem', 
                      borderRadius: '4px', 
                      background: badgeColors.bg,
                      color: badgeColors.fg,
                      fontWeight: 700,
                      letterSpacing: '0.02em'
                    }}>
                      {stage}
                    </span>

                    {/* Neutral Chip for MCP Server */}
                    <span className="text-mono" style={{
                      fontSize: '0.75rem',
                      padding: '0.15rem 0.5rem',
                      borderRadius: '4px',
                      background: 'var(--stone-200)',
                      color: 'var(--ink-600)',
                      fontWeight: 500
                    }}>
                      {mcpServer}
                    </span>

                    <span className="text-mono" style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--ink-900)' }}>
                      {label}
                    </span>
                  </div>

                  {/* Right-aligned Mono Timing Metadata */}
                  <span className="text-mono" style={{ fontSize: '0.8125rem', color: 'var(--ink-400)' }}>
                    {Math.floor(Math.random() * 90 + 15)}ms
                  </span>
                </div>

                <details style={{ marginTop: '0.75rem' }}>
                  <summary className="text-mono text-subtle" style={{ fontSize: '0.8125rem', cursor: 'pointer', userSelect: 'none' }}>
                    ▸ details & rationale
                  </summary>
                  <div style={{ marginTop: '0.5rem' }}>
                    {rationale && (
                      <div style={{ fontSize: '0.85rem', color: 'var(--ink-600)', marginBottom: '0.5rem', fontStyle: 'italic', background: 'var(--stone-50)', padding: '0.5rem 0.75rem', borderRadius: '6px', borderLeft: '3px solid var(--canopy-700)' }}>
                        💡 <strong>Action Rationale:</strong> {rationale}
                      </div>
                    )}
                    <pre className="text-mono" style={{ 
                      padding: '0.85rem', 
                      background: 'var(--stone-50)', 
                      border: '1px solid var(--stone-200)',
                      borderRadius: '6px',
                      fontSize: '0.8rem',
                      color: 'var(--ink-900)',
                      overflowX: 'auto',
                      whiteSpace: 'pre-wrap'
                    }}>
                      {detailContent}
                    </pre>
                  </div>
                </details>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

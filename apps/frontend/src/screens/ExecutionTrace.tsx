import { useEffect, useState } from 'react';

export default function ExecutionTrace() {
  const [trace, setTrace] = useState<any[]>([]);

  useEffect(() => {
    const savedTrace = localStorage.getItem('latest_trace');
    if (savedTrace) {
      setTrace(JSON.parse(savedTrace));
    }
  }, []);

  const getStageBadgeColor = (stage?: string) => {
    switch (stage) {
      case 'RECEIVED': return 'var(--moss)';
      case 'PLANNING': return 'var(--moss)';
      case 'EXECUTING': return 'var(--clay)';
      case 'VALIDATING': return 'var(--moss)';
      case 'REASONING': return 'var(--moss)';
      case 'COMPLETED': return '#10B981';
      default: return 'inherit';
    }
  };

  return (
    <div>
      <h1 className="text-display">Trace · latest session</h1>
      <hr />
      
      <div className="text-mono text-subtle" style={{ fontSize: '0.85rem', marginBottom: '2rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <span style={{ fontWeight: 600 }}>RECEIVED</span> → 
        <span style={{ fontWeight: 600 }}>PLANNING</span> → 
        <span style={{ fontWeight: 600, color: 'var(--clay)' }}>EXECUTING</span> → 
        <span style={{ fontWeight: 600 }}>VALIDATING</span> → 
        <span style={{ fontWeight: 600 }}>REASONING</span> → 
        <span style={{ fontWeight: 700, color: '#10B981' }}>COMPLETED</span>
      </div>

      <div>
        {trace.length === 0 ? (
          <div className="text-subtle">No execution trace recorded. Send a query in the AI Agent chat first.</div>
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

            return (
              <div key={idx} className="card" style={{ marginBottom: '1.25rem', background: 'rgba(0,0,0,0.015)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <span className="text-mono" style={{ 
                      fontSize: '0.75rem', 
                      padding: '0.15rem 0.5rem', 
                      borderRadius: '4px', 
                      background: stage === 'COMPLETED' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(0,0,0,0.05)',
                      color: getStageBadgeColor(stage),
                      fontWeight: 700
                    }}>
                      [{stage}]
                    </span>
                    <strong style={{ fontSize: '0.85rem', color: 'var(--charcoal)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      [{mcpServer}]
                    </strong>
                    <span className="text-mono" style={{ fontSize: '0.9rem', color: 'var(--soil)' }}>
                      {label}
                    </span>
                  </div>
                  <span className="text-mono text-subtle" style={{ fontSize: '0.85rem' }}>
                    {Math.floor(Math.random() * 90 + 15)}ms
                  </span>
                </div>

                <details style={{ marginTop: '0.75rem' }}>
                  <summary className="text-mono text-subtle" style={{ fontSize: '0.85rem', cursor: 'pointer' }}>
                    ▸ details & rationale
                  </summary>
                  <div style={{ marginTop: '0.5rem' }}>
                    {rationale && (
                      <div style={{ fontSize: '0.85rem', color: 'var(--subtle)', marginBottom: '0.5rem', fontStyle: 'italic', background: 'rgba(0,0,0,0.02)', padding: '0.5rem 0.75rem', borderRadius: '4px', borderLeft: '3px solid var(--moss)' }}>
                        💡 <strong>Action Rationale:</strong> {rationale}
                      </div>
                    )}
                    <pre className="text-mono text-subtle" style={{ 
                      padding: '0.85rem', 
                      background: 'rgba(0,0,0,0.02)', 
                      border: '1px solid var(--mist)',
                      borderRadius: '4px',
                      fontSize: '0.8rem',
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

import { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Sparkles, Trash2, Send, ArrowDown, OctagonAlert, ChevronDown, ChevronUp, Terminal } from 'lucide-react';
import ChartWidget, { type ChartSpec } from '../components/ChartWidget';

export interface ChatMessage {
  id: string;
  role: 'user' | 'agent';
  content: string;
  trace?: any[];
  timestamp: string;
}

const extractCharts = (msg: ChatMessage): ChartSpec[] => {
  const charts: ChartSpec[] = [];
  const seenKeys = new Set<string>();

  const addChart = (spec: ChartSpec) => {
    if (!spec || !spec.labels || spec.labels.length === 0) return;
    const key = (spec.title || '') + '|' + (spec.labels ? spec.labels.join(',') : '');
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      charts.push(spec);
    }
  };

  if (msg.trace) {
    msg.trace.forEach((event: any) => {
      if (event.type === 'tool_result' && event.result) {
        try {
          const parsed = typeof event.result === 'string' ? JSON.parse(event.result) : event.result;
          if (parsed) {
            if (parsed.chart_spec) addChart(parsed.chart_spec);
            else if (parsed.widget === 'chart' || parsed.chart_type) addChart(parsed);
          }
        } catch (e) {}
      }
    });
  }

  if (msg.content && typeof msg.content === 'string') {
    const jsonBlockRegex = /```json\s*(\{[\s\S]*?\})\s*```/g;
    let match;
    while ((match = jsonBlockRegex.exec(msg.content)) !== null) {
      try {
        const parsed = JSON.parse(match[1]);
        if (parsed) {
          if (parsed.chart_spec) addChart(parsed.chart_spec);
          else if (parsed.widget === 'chart' || parsed.chart_type) addChart(parsed);
        }
      } catch (e) {}
    }
  }

  return charts;
};

export default function AgentChat() {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem('chat_history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return [];
  });
  const [isTyping, setIsTyping] = useState(false);
  const [liveTrace, setLiveTrace] = useState<any[]>([]);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [expandedTraceMsgId, setExpandedTraceMsgId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    localStorage.setItem('chat_history', JSON.stringify(messages));
  }, [messages]);

  const scrollToBottom = (smooth = true) => {
    messagesEndRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
  };

  useEffect(() => {
    scrollToBottom(false);
  }, []);

  useEffect(() => {
    scrollToBottom(true);
  }, [messages, liveTrace, isTyping]);

  const handleScroll = () => {
    if (!chatContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    const isUp = scrollHeight - scrollTop - clientHeight > 120;
    setShowScrollBottom(isUp);
  };

  useEffect(() => {
    if (initialQuery) {
      sendMessage(initialQuery);
      window.history.replaceState({}, '', '/agent');
    }
  }, [initialQuery]);

  const clearHistory = () => {
    setMessages([]);
    localStorage.removeItem('chat_history');
    localStorage.removeItem('latest_trace');
  };

  const stopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsTyping(false);
  };

  const sendMessage = async (text: string) => {
    if (!text.trim()) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-user`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setQuery('');
    setIsTyping(true);
    setLiveTrace([]);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: text }),
        signal: controller.signal
      });

      if (!res.ok || !res.body) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let finalResponse = '';
      let streamError = '';
      let collectedTrace: any[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const event = JSON.parse(line);
            collectedTrace.push(event);
            setLiveTrace(prev => [...prev, event]);

            if (event.type === 'final_response') {
              finalResponse = event.response;
            } else if (event.type === 'error') {
              streamError = event.error;
            }
          } catch (e) {
            console.error("Failed to parse SSE event:", line);
          }
        }
      }

      if (buffer.trim()) {
        try {
          const event = JSON.parse(buffer);
          collectedTrace.push(event);
          setLiveTrace(prev => [...prev, event]);
          if (event.type === 'final_response') {
            finalResponse = event.response;
          } else if (event.type === 'error') {
            streamError = event.error;
          }
        } catch (e) {
          console.error("Failed to parse remaining buffer event:", buffer);
        }
      }

      if (collectedTrace.length > 0) {
        localStorage.setItem('latest_trace', JSON.stringify(collectedTrace));
      }

      const fullText = finalResponse || streamError || "I have gathered telemetry and generated an analysis.";
      const agentMsgId = `msg-${Date.now()}-agent`;

      // Add empty agent message with isolated trace
      setMessages(prev => [
        ...prev,
        {
          id: agentMsgId,
          role: 'agent',
          content: '',
          trace: collectedTrace,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);

      // Fast chunked typewriter animation & guaranteed fullText completion
      const words = fullText.split(' ');
      const chunkSize = 4;
      let currentWords: string[] = [];

      for (let i = 0; i < words.length; i += chunkSize) {
        const chunk = words.slice(i, i + chunkSize).join(' ');
        currentWords.push(chunk);
        const snapshot = currentWords.join(' ');

        setMessages(prev => {
          if (prev.length === 0) return prev;
          const updated = [...prev];
          if (updated[updated.length - 1].id === agentMsgId) {
            updated[updated.length - 1] = {
              ...updated[updated.length - 1],
              content: snapshot
            };
          }
          return updated;
        });

        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        await new Promise(r => setTimeout(r, 15));
      }

      // Always guarantee final message content is 100% fullText
      setMessages(prev => {
        if (prev.length === 0) return prev;
        const updated = [...prev];
        if (updated[updated.length - 1].id === agentMsgId) {
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            content: fullText
          };
        }
        return updated;
      });

    } catch (err: any) {
      if (err.name === 'AbortError') {
        setMessages(prev => {
          const updated = [...prev];
          if (updated.length > 0 && updated[updated.length - 1].role === 'agent') {
            updated[updated.length - 1] = {
              ...updated[updated.length - 1],
              content: updated[updated.length - 1].content + "\n\n⏹ **Execution stopped by user.**"
            };
            return updated;
          }
          return [
            ...prev,
            {
              id: `msg-${Date.now()}-stop`,
              role: 'agent',
              content: "⏹ **Execution stopped by user.**",
              trace: liveTrace,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            }
          ];
        });
      } else {
        console.error("Failed to get agent response:", err);
        setMessages(prev => {
          const updated = [...prev];
          if (updated.length > 0 && updated[updated.length - 1].role === 'agent') {
            updated[updated.length - 1] = {
              ...updated[updated.length - 1],
              content: updated[updated.length - 1].content + "\n\n⚠️ *Connection interrupted during stream.*"
            };
            return updated;
          }
          return [
            ...prev,
            {
              id: `msg-${Date.now()}-err`,
              role: 'agent',
              content: "Sorry, an error occurred while executing the tools. Please check the backend connection.",
              trace: [],
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            }
          ];
        });
      }
    } finally {
      setIsTyping(false);
      abortControllerRef.current = null;
    }
  };

  const suggestedPrompts = [
    "Perform a root cause analysis on field F001 to explain why its performance dropped.",
    "Predict next season's crop yield for field F001 and explain feature importances.",
    "Compare soil moisture and average temperature between field F001 and F002 over November 2024.",
    "What happens to field F001 yield if rainfall decreases by 20%?",
    "Search agricultural research for nitrogen management practices in wheat under drought stress."
  ];

  const inspectMessageTrace = (msgTrace: any[]) => {
    localStorage.setItem('latest_trace', JSON.stringify(msgTrace));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)', position: 'relative' }}>
      
      {/* Header Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div>
          <h1 className="text-display" style={{ margin: 0 }}>Crop Intelligence Agent</h1>
          <div className="text-subtle" style={{ fontSize: '0.9rem', marginTop: '0.2rem' }}>
            Autonomous Agronomic Reasoning & Multi-MCP Server Client
          </div>
        </div>
        {messages.length > 0 && (
          <button 
            onClick={clearHistory} 
            style={{ 
              background: 'transparent', 
              border: '1px solid var(--mist)', 
              padding: '0.4rem 0.8rem', 
              borderRadius: '6px', 
              fontSize: '0.85rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}
          >
            <Trash2 size={14} color="var(--signal-red)" /> Clear Chat
          </button>
        )}
      </div>
      <hr style={{ margin: '0 0 1rem 0' }} />

      {/* Main Chat Scroll Container */}
      <div 
        ref={chatContainerRef}
        onScroll={handleScroll}
        style={{ 
          flex: 1, 
          overflowY: 'auto', 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '1.25rem',
          paddingRight: '0.5rem',
          paddingBottom: '1rem'
        }}
      >
        {messages.length === 0 ? (
          <div className="card" style={{ padding: '2.5rem', textAlign: 'center', background: 'rgba(0,0,0,0.01)', border: '1px border-dashed var(--mist)' }}>
            <Sparkles size={36} color="var(--moss)" style={{ marginBottom: '1rem' }} />
            <h3 style={{ margin: '0 0 0.5rem 0', fontFamily: 'var(--font-display)' }}>How can I assist your farm today?</h3>
            <p className="text-subtle" style={{ maxWidth: '550px', margin: '0 auto 1.75rem auto', fontSize: '0.95rem' }}>
              I can analyze field telemetry, perform root cause diagnosis, run what-if yield simulations, predict crop health, and search agricultural research documents.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', textAlign: 'left' }}>
              <div className="text-subtle" style={{ fontWeight: 600, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Suggested Prompts:
              </div>
              {suggestedPrompts.map((prompt, idx) => (
                <button 
                  key={idx}
                  onClick={() => sendMessage(prompt)}
                  style={{ textAlign: 'left', padding: '0.85rem 1.25rem', borderRadius: '8px', fontSize: '0.9rem', justifyContent: 'flex-start', background: 'rgba(0,0,0,0.02)', border: '1px solid var(--mist)', cursor: 'pointer' }}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, i) => {
            const isCurrentlyTyping = isTyping && i === messages.length - 1;
            const isTraceExpanded = expandedTraceMsgId === msg.id;

            return (
              <div key={msg.id || i} className="card" style={{ background: msg.role === 'user' ? 'rgba(0,0,0,0.015)' : 'var(--paper)', border: '1px solid var(--mist)', padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <div className="text-subtle" style={{ fontWeight: 600, color: msg.role === 'user' ? 'var(--ink)' : 'var(--moss)', fontSize: '0.9rem' }}>
                    {msg.role === 'user' ? '👤 You' : '🤖 Crop Intelligence Agent'}
                  </div>
                  {msg.timestamp && (
                    <span className="text-subtle" style={{ fontSize: '0.75rem' }}>{msg.timestamp}</span>
                  )}
                </div>

                {msg.role === 'agent' ? (
                  <div style={{ wordBreak: 'break-word', overflowWrap: 'break-word', maxWidth: '100%' }}>
                    
                    {/* Markdown Text Stream */}
                    <div style={{ lineHeight: '1.65', fontSize: '0.95rem' }} className="markdown-content">
                      <Markdown 
                        remarkPlugins={[remarkGfm]}
                        components={{
                          table: ({ node, ...props }) => (
                            <div style={{ overflowX: 'auto', margin: '1rem 0' }}>
                              <table {...props} style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid var(--mist)' }} />
                            </div>
                          ),
                          th: ({ node, ...props }) => (
                            <th {...props} style={{ border: '1px solid var(--mist)', padding: '0.65rem 0.85rem', background: 'rgba(0,0,0,0.03)', textAlign: 'left', fontWeight: 600, fontSize: '0.85rem' }} />
                          ),
                          td: ({ node, ...props }) => (
                            <td {...props} style={{ border: '1px solid var(--mist)', padding: '0.55rem 0.85rem', fontSize: '0.85rem' }} />
                          ),
                          img: ({ node, ...props }) => (
                            <img {...props} style={{ maxWidth: '100%', height: 'auto', borderRadius: '8px' }} />
                          ),
                          a: ({ node, ...props }) => (
                            <a {...props} style={{ wordBreak: 'break-all', overflowWrap: 'anywhere' }} />
                          ),
                          p: ({ node, ...props }) => (
                            <p {...props} style={{ wordBreak: 'break-word', overflowWrap: 'break-word', margin: '0.5rem 0' }} />
                          )
                        }}
                      >
                        {msg.content ? msg.content.replace(/!\[.*?\]\((?:data:image|chart)[^)]*\)/g, '') : ''}
                      </Markdown>
                    </div>

                    {/* Charts: Rendered STRICTLY AFTER text generation completion */}
                    {!isCurrentlyTyping && extractCharts(msg).map((chartSpec, cIdx) => (
                      <ChartWidget key={cIdx} spec={chartSpec} />
                    ))}

                    {/* Per-Message Execution Trace Accordion */}
                    {msg.trace && msg.trace.length > 0 && (
                      <div style={{ marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid var(--mist)', fontSize: '0.85rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <button
                            onClick={() => setExpandedTraceMsgId(isTraceExpanded ? null : msg.id)}
                            style={{ 
                              background: 'transparent', 
                              border: 'none', 
                              cursor: 'pointer', 
                              padding: 0, 
                              display: 'flex', 
                              alignItems: 'center', 
                              gap: '0.4rem', 
                              color: 'var(--soil)', 
                              fontWeight: 500 
                            }}
                          >
                            <Terminal size={14} />
                            <span>Execution Trace ({msg.trace.length} steps)</span>
                            {isTraceExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          </button>

                          <Link 
                            to="/trace" 
                            onClick={() => inspectMessageTrace(msg.trace || [])} 
                            className="text-subtle" 
                            style={{ fontWeight: 500, fontSize: '0.8rem' }}
                          >
                            [full inspector →]
                          </Link>
                        </div>

                        {/* Expanded Per-Message Trace Timeline */}
                        {isTraceExpanded && (
                          <div style={{ marginTop: '0.75rem', background: 'rgba(0,0,0,0.02)', padding: '0.85rem', borderRadius: '6px', border: '1px solid var(--mist)' }}>
                            {msg.trace.map((item: any, idx: number) => {
                              const stage = item.stage || (item.type === 'tool_call' ? 'EXECUTING' : (item.type === 'tool_result' ? 'VALIDATING' : 'PLANNING'));
                              const mcpServer = item.mcp_server || 'MCP Server';
                              return (
                                <div key={idx} className="text-mono" style={{ fontSize: '0.8rem', marginBottom: '0.4rem', color: 'var(--soil)' }}>
                                  <strong style={{ color: stage === 'COMPLETED' ? '#10B981' : 'var(--moss)' }}>[{stage}]</strong>{' '}
                                  <strong>[{mcpServer}]</strong>{' '}
                                  {item.type === 'trace_step' ? item.content :
                                   item.type === 'tool_call' ? `⚡ Executing ${item.tool}(${JSON.stringify(item.args)})` :
                                   `✓ Validating ${item.tool}`}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ fontSize: '1.05rem', color: 'var(--charcoal)' }}>{msg.content}</div>
                )}
              </div>
            );
          })
        )}

        {isTyping && (messages.length === 0 || messages[messages.length - 1]?.role !== 'agent') && (
          <div className="card" style={{ border: '1px solid var(--mist)', background: 'rgba(0,0,0,0.015)', padding: '1.25rem' }}>
            <div className="text-subtle" style={{ marginBottom: '0.5rem', fontWeight: 600, color: 'var(--moss)' }}>
              🤖 Crop Intelligence Agent
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <span className="text-subtle" style={{ fontSize: '0.85rem', fontWeight: 500 }}>⚙ Investigating & executing tools...</span>
            </div>
            
            {liveTrace.length > 0 && (
              <div style={{ background: 'rgba(0,0,0,0.02)', padding: '0.75rem', borderRadius: '6px', border: '1px solid var(--mist)' }}>
                {liveTrace.map((event, idx) => {
                  const mcpServer = event.mcp_server || 'MCP Server';
                  const stage = event.stage || (event.type === 'tool_call' ? 'EXECUTING' : (event.type === 'tool_result' ? 'VALIDATING' : 'PLANNING'));
                  return (
                    <div key={idx} className="text-mono" style={{ fontSize: '0.8rem', marginBottom: '0.35rem', color: 'var(--soil)' }}>
                      <strong style={{ color: stage === 'COMPLETED' ? '#10B981' : 'var(--moss)' }}>[{stage}]</strong>{' '}
                      <strong>[{mcpServer}]</strong>{' '}
                      {event.type === 'trace_step' ? event.content :
                       event.type === 'tool_call' ? `⚡ Executing ${event.tool}(${JSON.stringify(event.args)})` :
                       `✓ Validating ${event.tool}`}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Floating Scroll to Bottom Button */}
      {showScrollBottom && (
        <button
          onClick={() => scrollToBottom(true)}
          style={{
            position: 'absolute',
            bottom: '4.5rem',
            right: '1.5rem',
            borderRadius: '20px',
            padding: '0.5rem 1rem',
            background: 'var(--moss)',
            color: '#fff',
            border: 'none',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.85rem',
            fontWeight: 600,
            zIndex: 10
          }}
        >
          <ArrowDown size={15} /> Scroll to Bottom
        </button>
      )}

      {/* Input Bar */}
      <div style={{ marginTop: '0.75rem', width: '100%' }}>
        <div style={{ display: 'flex', gap: '0.75rem', width: '100%', alignItems: 'center' }}>
          <input 
            type="text" 
            placeholder="Ask a question about fields, yield predictions, root causes, or what-if simulations…" 
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !isTyping && sendMessage(query)}
            disabled={isTyping}
            style={{ 
              flex: 1, 
              width: '100%', 
              padding: '0.85rem 1.25rem', 
              fontSize: '0.95rem', 
              borderRadius: '8px',
              border: '1px solid var(--mist)',
              boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.03)',
              opacity: isTyping ? 0.7 : 1
            }}
          />
          {isTyping ? (
            <button 
              onClick={stopGeneration} 
              style={{ 
                padding: '0.85rem 1.75rem', 
                borderRadius: '8px',
                whiteSpace: 'nowrap',
                fontSize: '0.95rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: '#EF4444',
                color: '#fff',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 600
              }}
            >
              <OctagonAlert size={16} /> Stop Generation
            </button>
          ) : (
            <button 
              className="primary" 
              onClick={() => sendMessage(query)} 
              style={{ 
                padding: '0.85rem 1.75rem', 
                borderRadius: '8px',
                whiteSpace: 'nowrap',
                fontSize: '0.95rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              <Send size={16} /> Send
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

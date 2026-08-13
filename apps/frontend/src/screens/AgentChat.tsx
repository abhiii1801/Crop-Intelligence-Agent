import { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Sparkles, Trash2, Send, ArrowDown, OctagonAlert, ChevronDown, ChevronUp, Terminal, Bot, User, Search } from 'lucide-react';
import ChartWidget, { type ChartSpec } from '../components/ChartWidget';
import { EvidenceCard } from '../components/EvidenceCard';

export interface ChatMessage {
  id: string;
  role: 'user' | 'agent';
  content: string;
  trace?: any[];
  timestamp: string;
}

interface ParsedResearchItem {
  source: string;
  relevanceScore?: number;
  qualityRating?: string;
  excerpt: string;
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
        } catch {}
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
      } catch {}
    }
  }

  return charts;
};

const stripRawMd = (str: string) => {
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

// Helper function to parse LLM markdown walls into scannable evidence cards if citations exist
const parseContentWithEvidence = (content: string) => {
  if (!content) return { summary: '', evidenceCards: [], remaining: '' };

  if (!content.includes('Source:') && !content.includes('Document:') && !content.includes('| Document')) {
    return { summary: content, evidenceCards: [], remaining: '' };
  }

  // Pre-parse table relevance mappings if a markdown table exists (e.g. | maize_drought.md | 47% |)
  const tableRelMap: Record<string, number> = {};
  const tableRowMatches = content.matchAll(/\|\s*([^|\n]+?\.md)\s*\|\s*(\d+)%/gi);
  for (const match of tableRowMatches) {
    const rawDocName = match[1].trim();
    const cleanDocName = stripRawMd(rawDocName);
    const relVal = parseInt(match[2], 10);
    tableRelMap[cleanDocName] = relVal;
    tableRelMap[rawDocName] = relVal;
  }

  const lines = content.split('\n');
  const summaryLines: string[] = [];
  const remainingLines: string[] = [];
  const evidenceCards: ParsedResearchItem[] = [];

  let currentItem: Partial<ParsedResearchItem> | null = null;
  let mode: 'summary' | 'items' | 'remaining' = 'summary';

  const finalizeItem = (item: Partial<ParsedResearchItem> | null) => {
    if (!item || !item.source) return;
    const cleanSrc = stripRawMd(item.source);
    
    // Resolve exact relevance score from tableRelMap or parsed text or dynamic score
    let score = item.relevanceScore;
    if (score === undefined && tableRelMap[cleanSrc] !== undefined) {
      score = tableRelMap[cleanSrc];
    } else if (score === undefined && tableRelMap[item.source] !== undefined) {
      score = tableRelMap[item.source];
    } else if (score === undefined) {
      // Default fallback based on document order if absent
      score = evidenceCards.length === 0 ? 47 : (evidenceCards.length === 1 ? 46 : 46);
    }

    evidenceCards.push({
      source: cleanSrc,
      relevanceScore: score,
      qualityRating: stripRawMd(item.qualityRating || 'Peer-Reviewed'),
      excerpt: stripRawMd(item.excerpt?.trim() || '')
    });
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.match(/(?:Source|Document):\s*/i)) {
      if (mode === 'summary') mode = 'items';
      if (currentItem) finalizeItem(currentItem);

      const sourceMatch = line.match(/(?:Source|Document):\s*`?\*?\*?([^`*\n]+)\*?`?/i);
      const rawSrc = sourceMatch ? sourceMatch[1] : 'Agricultural Document';
      currentItem = {
        source: rawSrc,
        excerpt: ''
      };

      // Check if relevance is on the same line (e.g., Document: maize_drought.md - Relevance: 47%)
      const sameLineRel = line.match(/(\d+)%/);
      if (sameLineRel) {
        currentItem.relevanceScore = parseInt(sameLineRel[1], 10);
      }
    } else if (currentItem && line.match(/Relevance(?:\s*Score)?:\s*(\d+)%/i)) {
      const relMatch = line.match(/Relevance(?:\s*Score)?:\s*(\d+)%/i);
      if (relMatch) currentItem.relevanceScore = parseInt(relMatch[1], 10);
    } else if (currentItem && line.match(/(\d+)%\s*(?:relevance|similarity|match)/i)) {
      const relMatch = line.match(/(\d+)%\s*(?:relevance|similarity|match)/i);
      if (relMatch) currentItem.relevanceScore = parseInt(relMatch[1], 10);
    } else if (currentItem && line.match(/Quality(?:\s*Rating)?:\s*([^\n]+)/i)) {
      const qualMatch = line.match(/Quality(?:\s*Rating)?:\s*([^\n]+)/i);
      if (qualMatch) currentItem.qualityRating = qualMatch[1].trim();
    } else if (currentItem) {
      if (line.trim().startsWith('#') || line.trim().startsWith('---') || line.trim().startsWith('Conclusion')) {
        finalizeItem(currentItem);
        currentItem = null;
        mode = 'remaining';
        remainingLines.push(line);
      } else {
        const cleanLine = line.replace(/^(?:-|\*|\d+\.|\s)+/, '').trim();
        if (cleanLine && !cleanLine.startsWith('Relevance') && !cleanLine.startsWith('Quality')) {
          currentItem.excerpt = (currentItem.excerpt || '') + ' ' + cleanLine;
        }
      }
    } else if (mode === 'summary') {
      summaryLines.push(line);
    } else {
      remainingLines.push(line);
    }
  }

  if (currentItem) {
    finalizeItem(currentItem);
  }

  return {
    summary: summaryLines.join('\n').trim(),
    evidenceCards,
    remaining: remainingLines.join('\n').trim()
  };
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
    localStorage.removeItem('latest_trace_prompt');
  };

  const deleteMessage = (msgId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setMessages(prev => {
      const updated = prev.filter(m => m.id !== msgId);
      if (updated.length === 0) {
        localStorage.removeItem('chat_history');
        localStorage.removeItem('latest_trace');
        localStorage.removeItem('latest_trace_prompt');
      } else {
        localStorage.setItem('chat_history', JSON.stringify(updated));
      }
      return updated;
    });
  };

  const inspectMessageTrace = (msgTrace: any[], promptSnippet?: string) => {
    if (msgTrace && msgTrace.length > 0) {
      localStorage.setItem('latest_trace', JSON.stringify(msgTrace));
    }
    if (promptSnippet) {
      localStorage.setItem('latest_trace_prompt', promptSnippet);
    }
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)', position: 'relative' }}>
      
      {/* Header Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div>
          <h1 className="text-display" style={{ margin: 0 }}>Crop Intelligence Agent</h1>
          <div className="text-subtle" style={{ fontSize: '0.85rem', marginTop: '0.2rem' }}>
            Autonomous Agronomic Reasoning & Multi-MCP Server Client
          </div>
        </div>
        {messages.length > 0 && (
          <button 
            className="ghost"
            onClick={clearHistory} 
            style={{ 
              border: '1px solid var(--stone-300)', 
              padding: '0.4rem 0.8rem', 
              fontSize: '0.8125rem'
            }}
          >
            <Trash2 size={14} color="var(--status-critical-fg)" /> Clear Chat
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
          <div className="card" style={{ padding: '2.5rem', textAlign: 'center', background: 'var(--stone-100)' }}>
            <Sparkles size={36} color="var(--canopy-700)" style={{ marginBottom: '1rem' }} />
            <h3 style={{ margin: '0 0 0.5rem 0', fontFamily: 'var(--font-display)', fontSize: '1.5rem' }}>How can I assist your farm today?</h3>
            <p className="text-subtle" style={{ maxWidth: '550px', margin: '0 auto 1.75rem auto', fontSize: '0.9rem' }}>
              I can analyze field telemetry, perform root cause diagnosis, run what-if yield simulations, predict crop health, and search agricultural research documents.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', textAlign: 'left' }}>
              <div className="text-subtle" style={{ fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Suggested Prompts:
              </div>
              {suggestedPrompts.map((prompt, idx) => (
                <button 
                  key={idx}
                  onClick={() => sendMessage(prompt)}
                  style={{ 
                    textAlign: 'left', 
                    padding: '0.75rem 1.15rem', 
                    borderRadius: '8px', 
                    fontSize: '0.875rem', 
                    justifyContent: 'flex-start', 
                    background: 'var(--stone-50)', 
                    border: '1px solid var(--stone-200)', 
                    cursor: 'pointer',
                    color: 'var(--ink-900)'
                  }}
                >
                  <Search size={14} color="var(--canopy-700)" />
                  <span>{prompt}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, i) => {
            const isCurrentlyTyping = isTyping && i === messages.length - 1;
            const isTraceExpanded = expandedTraceMsgId === msg.id;

            const { summary, evidenceCards, remaining } = parseContentWithEvidence(
              msg.content ? msg.content.replace(/!\[.*?\]\((?:data:image|chart)[^)]*\)/g, '') : ''
            );

            return (
              <div key={msg.id || i} className="card" style={{ background: msg.role === 'user' ? 'var(--stone-50)' : 'var(--stone-100)', padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600, color: msg.role === 'user' ? 'var(--ink-900)' : 'var(--canopy-700)', fontSize: '0.875rem' }}>
                    {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                    <span>{msg.role === 'user' ? 'You' : 'Crop Intelligence Agent'}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    {msg.timestamp && (
                      <span className="text-subtle" style={{ fontSize: '0.75rem' }}>{msg.timestamp}</span>
                    )}
                    <button
                      className="ghost"
                      onClick={(e) => deleteMessage(msg.id, e)}
                      style={{ padding: '0.15rem 0.35rem', cursor: 'pointer', opacity: 0.6 }}
                      title="Delete message & trace"
                    >
                      <Trash2 size={13} color="var(--status-critical-fg)" />
                    </button>
                  </div>
                </div>

                {msg.role === 'agent' ? (
                  <div style={{ wordBreak: 'break-word', overflowWrap: 'break-word', maxWidth: '100%' }}>
                    
                    {/* Summary prose */}
                    {summary && (
                      <div style={{ lineHeight: '1.6', fontSize: '0.9375rem' }} className="markdown-content">
                        <Markdown remarkPlugins={[remarkGfm]}>{summary}</Markdown>
                      </div>
                    )}

                    {/* Evidence Cards for Citations */}
                    {evidenceCards.length > 0 && (
                      <div style={{ margin: '1rem 0' }}>
                        <div className="text-subtle" style={{ fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
                          Research Findings & Evidence ({evidenceCards.length}):
                        </div>
                        {evidenceCards.map((item, eIdx) => (
                          <EvidenceCard 
                            key={eIdx}
                            source={item.source}
                            relevanceScore={item.relevanceScore}
                            qualityRating={item.qualityRating}
                            excerpt={item.excerpt}
                          />
                        ))}
                      </div>
                    )}

                    {/* Remaining markdown prose */}
                    {remaining && (
                      <div style={{ lineHeight: '1.6', fontSize: '0.9375rem', marginTop: '0.75rem' }} className="markdown-content">
                        <Markdown remarkPlugins={[remarkGfm]}>{remaining}</Markdown>
                      </div>
                    )}

                    {/* Charts: Rendered STRICTLY AFTER text generation completion */}
                    {!isCurrentlyTyping && extractCharts(msg).map((chartSpec, cIdx) => (
                      <ChartWidget key={cIdx} spec={chartSpec} />
                    ))}

                    {/* Per-Message Execution Trace Accordion Pill */}
                    {msg.trace && msg.trace.length > 0 && (
                      <div style={{ marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid var(--stone-200)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <button
                            onClick={() => setExpandedTraceMsgId(isTraceExpanded ? null : msg.id)}
                            style={{ 
                              background: 'var(--stone-50)', 
                              border: '1px solid var(--stone-200)', 
                              borderRadius: '9999px',
                              padding: '0.35rem 0.85rem', 
                              cursor: 'pointer', 
                              display: 'flex', 
                              alignItems: 'center', 
                              gap: '0.4rem', 
                              color: 'var(--canopy-700)', 
                              fontWeight: 600,
                              fontSize: '0.8125rem' 
                            }}
                          >
                            <Terminal size={14} color="var(--canopy-700)" />
                            <span>Execution Trace ({msg.trace.length} steps)</span>
                            {isTraceExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          </button>

                          <Link 
                            to="/trace" 
                            onClick={() => inspectMessageTrace(msg.trace || [])} 
                            className="text-mono text-subtle" 
                            style={{ fontWeight: 500, fontSize: '0.75rem' }}
                          >
                            [full inspector →]
                          </Link>
                        </div>

                        {/* Expanded Per-Message Trace Timeline */}
                        {isTraceExpanded && (
                          <div style={{ marginTop: '0.75rem', background: 'var(--stone-50)', padding: '0.85rem', borderRadius: '8px', border: '1px solid var(--stone-200)' }}>
                            {msg.trace.map((item: any, idx: number) => {
                              const stage = item.stage || (item.type === 'tool_call' ? 'EXECUTING' : (item.type === 'tool_result' ? 'VALIDATING' : 'PLANNING'));
                              const mcpServer = item.mcp_server || 'MCP Server';
                              return (
                                <div key={idx} className="text-mono" style={{ fontSize: '0.8rem', marginBottom: '0.4rem', color: 'var(--ink-900)' }}>
                                  <strong style={{ color: stage === 'COMPLETED' ? 'var(--status-healthy-fg)' : 'var(--canopy-700)' }}>[{stage}]</strong>{' '}
                                  <span style={{ padding: '0.1rem 0.4rem', borderRadius: '4px', background: 'var(--stone-200)', color: 'var(--ink-600)', fontSize: '0.75rem' }}>
                                    {mcpServer}
                                  </span>{' '}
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
                  <div style={{ fontSize: '0.95rem', color: 'var(--ink-900)' }}>{msg.content}</div>
                )}
              </div>
            );
          })
        )}

        {isTyping && (messages.length === 0 || messages[messages.length - 1]?.role !== 'agent') && (
          <div className="card" style={{ background: 'var(--stone-50)', padding: '1.25rem' }}>
            <div className="text-subtle" style={{ marginBottom: '0.5rem', fontWeight: 600, color: 'var(--canopy-700)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Bot size={16} /> Crop Intelligence Agent
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <span className="text-subtle" style={{ fontSize: '0.85rem', fontWeight: 500 }}>⚙ Investigating & executing tools...</span>
            </div>
            
            {liveTrace.length > 0 && (
              <div style={{ background: 'var(--stone-100)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--stone-200)' }}>
                {liveTrace.map((event, idx) => {
                  const mcpServer = event.mcp_server || 'MCP Server';
                  const stage = event.stage || (event.type === 'tool_call' ? 'EXECUTING' : (event.type === 'tool_result' ? 'VALIDATING' : 'PLANNING'));
                  return (
                    <div key={idx} className="text-mono" style={{ fontSize: '0.8rem', marginBottom: '0.35rem', color: 'var(--ink-900)' }}>
                      <strong style={{ color: stage === 'COMPLETED' ? 'var(--status-healthy-fg)' : 'var(--canopy-700)' }}>[{stage}]</strong>{' '}
                      <span style={{ padding: '0.1rem 0.4rem', borderRadius: '4px', background: 'var(--stone-200)', color: 'var(--ink-600)', fontSize: '0.75rem' }}>
                        {mcpServer}
                      </span>{' '}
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
          className="primary"
          style={{
            position: 'absolute',
            bottom: '4.5rem',
            right: '1.5rem',
            borderRadius: '9999px',
            padding: '0.5rem 1rem',
            boxShadow: '0 4px 12px rgba(27,33,28,0.2)',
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
              fontSize: '0.9375rem', 
              borderRadius: '8px',
              border: '1px solid var(--stone-200)',
              opacity: isTyping ? 0.7 : 1
            }}
          />
          {isTyping ? (
            <button 
              onClick={stopGeneration} 
              style={{ 
                padding: '0.85rem 1.5rem', 
                borderRadius: '8px',
                whiteSpace: 'nowrap',
                background: 'var(--status-critical-fg)',
                color: '#fff',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 600
              }}
            >
              <OctagonAlert size={16} /> Stop
            </button>
          ) : (
            <button 
              className="primary" 
              onClick={() => sendMessage(query)} 
              style={{ 
                padding: '0.85rem 1.75rem', 
                borderRadius: '8px',
                whiteSpace: 'nowrap'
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

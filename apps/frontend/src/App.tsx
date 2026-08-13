import { useState } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Leaf, MessageSquare, Sprout, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import Dashboard from './screens/Dashboard';
import FieldList from './screens/FieldList';
import FieldExplorer from './screens/FieldExplorer';
import AgentChat from './screens/AgentChat';
import ExecutionTrace from './screens/ExecutionTrace';

function Sidebar() {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('sidebar_collapsed') === 'true';
  });

  const toggleCollapse = () => {
    setCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('sidebar_collapsed', String(next));
      return next;
    });
  };

  const navItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/fields', label: 'Field Explorer', icon: Leaf },
    { path: '/agent', label: 'Agent', icon: MessageSquare },
  ];

  return (
    <nav className={`left-rail ${collapsed ? 'collapsed' : ''}`}>
      {/* Top Brand Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'flex-start', gap: '0.6rem', marginBottom: '0.5rem' }}>
        <Sprout size={22} color="var(--canopy-700)" strokeWidth={2.2} />
        {!collapsed && (
          <span style={{ fontWeight: 600, fontSize: '1.15rem', color: 'var(--canopy-700)', whiteSpace: 'nowrap', overflow: 'hidden' }}>
            Crop Intelligence
          </span>
        )}
      </div>

      {/* Nav Items */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {navItems.map((item) => {
          const isActive = location.pathname === item.path || 
            (item.path === '/fields' && location.pathname.startsWith('/field'));
          return (
            <Link 
              key={item.path} 
              to={item.path}
              title={collapsed ? item.label : undefined}
              style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: collapsed ? 'center' : 'flex-start',
                gap: collapsed ? 0 : '0.75rem',
                color: isActive ? 'var(--canopy-700)' : 'var(--ink-600)',
                fontWeight: isActive ? 600 : 500,
                fontSize: '0.9rem',
                textDecoration: 'none',
                padding: '0.6rem 0.85rem',
                borderRadius: '8px',
                background: isActive ? 'rgba(44, 74, 56, 0.08)' : 'transparent',
                transition: 'background 0.15s ease, color 0.15s ease'
              }}
            >
              <item.icon size={18} strokeWidth={isActive ? 2.2 : 1.75} />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </div>

      {/* Bottom Collapse/Expand Button */}
      <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--stone-200)' }}>
        <button
          className="ghost"
          onClick={toggleCollapse}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          style={{ 
            width: '100%', 
            justifyContent: collapsed ? 'center' : 'flex-start',
            padding: '0.6rem 0.85rem', 
            borderRadius: '8px',
            color: 'var(--ink-600)',
            fontWeight: 500,
            fontSize: '0.875rem'
          }}
        >
          {collapsed ? (
            <PanelLeftOpen size={18} color="var(--ink-600)" />
          ) : (
            <>
              <PanelLeftClose size={18} color="var(--ink-600)" />
              <span>Collapse sidebar</span>
            </>
          )}
        </button>
      </div>
    </nav>
  );
}

function App() {
  return (
    <BrowserRouter>
      <div className="app-container">
        <Sidebar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/fields" element={<FieldList />} />
            <Route path="/field/:id" element={<FieldExplorer />} />
            <Route path="/agent" element={<AgentChat />} />
            <Route path="/trace" element={<ExecutionTrace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;

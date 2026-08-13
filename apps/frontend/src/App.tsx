import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Leaf, MessageSquare, Activity } from 'lucide-react';
import Dashboard from './screens/Dashboard';
import FieldList from './screens/FieldList';
import FieldExplorer from './screens/FieldExplorer';
import AgentChat from './screens/AgentChat';
import ExecutionTrace from './screens/ExecutionTrace';

function Sidebar() {
  const location = useLocation();
  
  const navItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/fields', label: 'Field Explorer', icon: Leaf },
    { path: '/agent', label: 'Agent', icon: MessageSquare },
    { path: '/trace', label: 'Execution Trace', icon: Activity },
  ];

  return (
    <nav className="left-rail">
      <div style={{ fontWeight: 600, fontSize: '1.2rem', fontFamily: 'var(--font-display)', marginBottom: '1rem', color: 'var(--moss)' }}>
        🌱 Crop Intelligence
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {navItems.map((item) => {
          const isActive = location.pathname === item.path || 
            (item.path === '/fields' && location.pathname.startsWith('/field'));
          return (
            <Link 
              key={item.path} 
              to={item.path}
              style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '0.75rem',
                color: isActive ? 'var(--moss)' : 'var(--ink)',
                fontWeight: isActive ? 600 : 400,
                textDecoration: 'none',
                padding: '0.5rem 0.75rem',
                borderRadius: '6px',
                background: isActive ? 'rgba(59, 93, 70, 0.1)' : 'transparent',
                transition: 'background 0.2s ease, color 0.2s ease'
              }}
            >
              <item.icon size={18} strokeWidth={isActive ? 2 : 1.5} />
              <span>{item.label}</span>
            </Link>
          );
        })}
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

import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Sidebar } from '../components/navigation/Sidebar';
import { Topbar } from '../components/navigation/Topbar';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const ROUTE_TITLES = [
  { prefix: '/dashboard', title: 'Dashboard' },
  { prefix: '/destinations', title: 'Winter Destination Discovery' },
  { prefix: '/trips/create', title: 'Plan a New Winter Trip' },
  { prefix: '/trips', title: 'Trip Workspace' },
  { prefix: '/groups', title: 'Group Trip Planning' },
  { prefix: '/simulations', title: 'What-If Weather Simulations' },
  { prefix: '/profile', title: 'User Profile' },
  { prefix: '/preferences', title: 'Travel Preferences' },
];

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const { pathname } = useLocation();
  const { logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const matched = ROUTE_TITLES.find((r) => pathname.startsWith(r.prefix));

  const handleConfirmLogout = async () => {
    await logout();
    setLogoutConfirmOpen(false);
    showToast('Signed out of MUSAFIR.', 'info');
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <Sidebar
        open={sidebarOpen}
        collapsed={sidebarCollapsed}
        onClose={() => setSidebarOpen(false)}
        onLogoutClick={() => setLogoutConfirmOpen(true)}
      />

      <div className="app-main-wrap" style={sidebarCollapsed ? { marginLeft: 0, width: '100%' } : undefined}>
        <div style={{ padding: '12px 24px 0', display: 'flex', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '7px 14px',
              borderRadius: 10,
              border: '1px solid var(--glass-border, rgba(15, 23, 42, 0.12))',
              background: 'var(--glass-bg, rgba(255, 255, 255, 0.85))',
              color: 'var(--color-heading, #0f172a)',
              fontSize: '0.84rem',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(15, 23, 42, 0.06)',
              transition: 'transform 0.15s ease, box-shadow 0.15s ease',
            }}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            <span>{sidebarCollapsed ? 'Menu' : 'Close Menu'}</span>
          </button>
        </div>
        <Topbar
          title={matched?.title || 'MUSAFIR'}
          onOpenMenu={() => setSidebarOpen(true)}
        />
        <main className="app-content">
          <Outlet />
        </main>
      </div>

      <ConfirmDialog
        open={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={handleConfirmLogout}
        title="Sign Out"
        message="Are you sure you want to sign out of your MUSAFIR session?"
        confirmLabel="Sign Out"
      />
    </div>
  );
}

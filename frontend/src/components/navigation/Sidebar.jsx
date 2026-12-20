import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  Luggage,
  PlusCircle,
  Users,
  Sparkles,
  FileText,
  UserCircle,
  SlidersHorizontal,
  Snowflake,
  LogOut,
  X,
  Home,
  CreditCard,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { MusafirLogo } from '../common/MusafirLogo';
import './navigation.css';

const NAV_SECTIONS = [
  {
    label: 'Explore & Plan',
    items: [
      { to: '/', label: 'Home Showcase', icon: Home },
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/destinations', label: 'Destinations', icon: Compass },
      { to: '/trips', label: 'My Trips', icon: Luggage },
      { to: '/trips/create', label: 'Create Trip', icon: PlusCircle },
      { to: '/packages/generator', label: 'AI Package Generator', icon: FileText },
      { to: '/bookings', label: 'Bookings & Pay', icon: CreditCard },
    ],
  },
  {
    label: 'Smart Operations',
    items: [
      { to: '/groups', label: 'Group Trips', icon: Users },
      { to: '/simulations', label: 'What-If Weather', icon: Sparkles },
  { to: '/intelligence', label: 'Route & Intelligence', icon: Compass },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/profile', label: 'Profile', icon: UserCircle },
      { to: '/preferences', label: 'Preferences', icon: SlidersHorizontal },
    ],
  },
];

export function Sidebar({ open, collapsed = false, onClose, onLogoutClick }) {
  const { profile } = useAuth();
  const initials = (profile?.full_name || 'WT')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <div
        className={`wt-sidebar-backdrop ${open ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`wt-sidebar ${open ? 'open' : ''}`}
        aria-label="Primary Sidebar"
        style={{
          transition: 'width 0.25s ease, min-width 0.25s ease, opacity 0.2s ease',
          ...(collapsed
            ? { width: 0, minWidth: 0, overflow: 'hidden', borderRight: 'none', padding: 0, opacity: 0 }
            : null),
        }}
      >
        <div className="wt-brand">
          <Link to="/dashboard" className="wt-brand-link" onClick={onClose}>
            <MusafirLogo size={38} subtitle="AI Travel Planner" />
          </Link>
          <button
            type="button"
            className="wt-mobile-menu-btn"
            style={{ background: 'rgba(255,255,255,0.1)', borderColor: 'transparent', color: '#fff' }}
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="wt-nav-scroll">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label}>
              <div className="wt-nav-group-label">{section.label}</div>
              <div className="wt-nav-list">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/trips' || item.to === '/'}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `wt-nav-link ${isActive ? 'active' : ''}`
                      }
                    >
                      <Icon size={18} />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
          <div style={{ padding: '10px 12px 4px' }}>
            <button
              type="button"
              onClick={onLogoutClick}
              style={{
                width: '100%',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 12,
                border: '1px solid rgba(248, 113, 113, 0.35)',
                background: 'rgba(239, 68, 68, 0.14)',
                color: '#fca5a5',
                fontSize: '0.88rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <LogOut size={17} />
              <span>Log Out</span>
            </button>
          </div>
        </nav>

        <div className="wt-sidebar-footer">
          <Link to="/profile" className="wt-user-chip" onClick={onClose}>
            <div className="wt-avatar">{initials}</div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  color: '#fff',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {profile?.full_name || 'Traveller'}
              </div>
              <div
                style={{
                  fontSize: '0.73rem',
                  color: '#93b5d6',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {profile?.preferred_currency || 'INR'} · {profile?.country || 'IN'}
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={onLogoutClick}
            className="wt-nav-link"
            style={{
              background: 'transparent',
              border: 'none',
              width: '100%',
              cursor: 'pointer',
              color: '#fca5a5',
            }}
          >
            <LogOut size={17} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}

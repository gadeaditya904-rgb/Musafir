import {
  Menu,
  Database,
  Plus,
  RotateCcw,
  Bell,
  UserCircle,
  SlidersHorizontal,
  Heart,
  Home,
  CloudSnow,
  Sparkles,
  Sun,
  Moon,
  Image as ImageIcon,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../common/Button';
import { OriginMenu, MagneticButton } from '../animations';
import PillNav from '../reactbits/PillNav';
import { USE_MOCK_DATA } from '../../services/api/apiClient';
import { resetMockDb } from '../../data/mock/mockStore';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { useFavourites } from '../../context/FavouritesContext';
import { useDynamicBackground } from '../../context/DynamicBackgroundContext';
import './navigation.css';

export function Topbar({ onOpenMenu, title }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { profile } = useAuth();
  const { favourites } = useFavourites();
  const { sceneId, setSceneId, themeMode, toggleThemeMode, presets } =
    useDynamicBackground();

  const handleResetDemo = () => {
    resetMockDb();
    showToast('Mock dataset reset to initial seed state. Reloading view...', 'info');
    setTimeout(() => window.location.reload(), 500);
  };

  const activePreset = presets.find((p) => p.id === sceneId) || presets[0];

  return (
    <header className="wt-topbar">
      <div className="wt-topbar-left">
        <button
          type="button"
          className="wt-mobile-menu-btn"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div
          style={{
            fontWeight: 700,
            fontSize: '0.96rem',
            color: 'var(--color-heading)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {title || 'MUSAFIR Workspace'}
        </div>
      </div>

      <div className="wt-topbar-right">
        <PillNav
          theme={themeMode === 'aurora' ? 'dark' : 'light'}
          layout="joined"
          size="sm"
          surface="glass"
          itemStyle="pill"
          hoverEffect="fill"
          indicator="pill"
          collapse="never"
          highlightColor={themeMode === 'aurora' ? '#38bdf8' : '#0f172a'}
          defaultActiveIndex={4}
          ariaLabel="Topbar actions"
          items={[
            {
              label: activePreset.label,
              icon: <ImageIcon size={14} />,
            },
            {
              label: themeMode === 'aurora' ? 'Aurora' : 'Glacier',
              icon: themeMode === 'aurora' ? <Sun size={14} /> : <Moon size={14} />,
            },
            {
              label: 'Alerts',
              icon: <Bell size={14} />,
              ariaLabel: 'Notifications',
            },
            {
              label: profile?.full_name?.split(' ')[0] || 'Account',
              icon: <UserCircle size={14} />,
            },
            {
              label: 'Start Planning',
              icon: <Plus size={14} />,
            },
          ]}
          onItemClick={(item) => {
            if (item.label === 'Mock Mode') {
              handleResetDemo();
            } else if (item.label === activePreset.label) {
              const idx = presets.findIndex((p) => p.id === sceneId);
              const next = presets[(idx + 1) % presets.length];
              if (next) setSceneId(next.id);
            } else if (item.label === 'Aurora' || item.label === 'Glacier') {
              toggleThemeMode();
            } else if (item.label === 'Alerts') {
              navigate('/trips/trip_01JFK7Z2A8B9C0D1E2F3G4H5J6/weather');
            } else if (item.label === (profile?.full_name?.split(' ')[0] || 'Account')) {
              navigate('/profile');
            } else if (item.label === 'Start Planning') {
              navigate('/trips/create');
            }
          }}
        />
      </div>
    </header>
  );
}

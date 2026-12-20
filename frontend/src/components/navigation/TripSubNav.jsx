import { useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Info,
  CalendarRange,
  ListChecks,
  CloudSnow,
  Wallet,
  Backpack,
} from 'lucide-react';
import { useDynamicBackground } from '../../context/DynamicBackgroundContext';
import { tripService } from '../../services/trips/tripService';
import './navigation.css';

export function TripSubNav({ tripId }) {
  const { pathname } = useLocation();
  const { setTabMood, setSceneId } = useDynamicBackground();

  useEffect(() => {
    if (pathname.endsWith('/itinerary')) setTabMood('itinerary');
    else if (pathname.endsWith('/activities')) setTabMood('activities');
    else if (pathname.endsWith('/weather')) setTabMood('weather');
    else if (pathname.endsWith('/budget')) setTabMood('budget');
    else if (pathname.endsWith('/packing')) setTabMood('packing');
    else setTabMood('overview');

    return () => setTabMood('default');
  }, [pathname, setTabMood]);

  useEffect(() => {
    if (!tripId) return;
    tripService.getTrip(tripId).then((t) => {
      if (t?.destination_id) setSceneId(t.destination_id);
    });
  }, [tripId, setSceneId]);

  const tabs = [
    { to: `/trips/${tripId}`, label: 'Overview', icon: Info, end: true },
    { to: `/trips/${tripId}/itinerary`, label: 'Itinerary', icon: CalendarRange },
    { to: `/trips/${tripId}/activities`, label: 'Activities', icon: ListChecks },
    { to: `/trips/${tripId}/weather`, label: 'Weather & Updates', icon: CloudSnow },
    { to: `/trips/${tripId}/budget`, label: 'Budget', icon: Wallet },
    { to: `/trips/${tripId}/packing`, label: 'Packing', icon: Backpack },
  ];

  return (
    <nav className="wt-subnav" aria-label="Trip sections">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              `wt-subnav-link ${isActive ? 'active' : ''}`
            }
          >
            <Icon size={16} />
            <span>{tab.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

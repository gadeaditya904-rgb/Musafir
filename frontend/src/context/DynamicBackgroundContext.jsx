import { createContext, useContext, useEffect, useState } from 'react';
import { getDestinationMedia } from '../data/presentation/destinationMedia';

const DynamicBackgroundContext = createContext(null);

const PRESET_SCENES = [
  { id: 'dst_in_manali', label: 'Manali Peaks' },
  { id: 'dst_in_jaipur', label: 'Jaipur Pink City' },
  { id: 'dst_in_srinagar', label: 'Kashmir Dal Lake' },
  { id: 'dst_in_gulmarg', label: 'Gulmarg Slopes' },
  { id: 'dst_in_varanasi', label: 'Varanasi Ghats' },
  { id: 'dst_in_goa', label: 'Goa Coast' },
  { id: 'dst_in_munnar', label: 'Munnar Tea Hills' },
  { id: 'dst_in_gangtok', label: 'Gangtok Glacial' },
  { id: 'dst_ch_zermatt', label: 'Swiss Alps' },
  { id: 'dst_fr_paris', label: 'Paris Nights' },
  { id: 'dst_jp_tokyo', label: 'Tokyo Skyline' },
  { id: 'dst_no_tromso', label: 'Tromsø Aurora' },
];

export function DynamicBackgroundProvider({ children }) {
  const [sceneId, setSceneId] = useState('dst_in_manali');
  const [tabMood, setTabMood] = useState('default'); // default | overview | itinerary | weather | budget | packing
  const [themeMode, setThemeMode] = useState(() => {
    try {
      return localStorage.getItem('wintertrip_theme_mode') || 'aurora';
    } catch {
      return 'aurora';
    }
  });

  const activeMedia = getDestinationMedia(sceneId);
  const cityTheme = activeMedia.cityTheme || {};

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeMode);
    if (cityTheme.accentHex) {
      document.documentElement.style.setProperty('--city-accent', cityTheme.accentHex);
    }
    try {
      localStorage.setItem('wintertrip_theme_mode', themeMode);
    } catch {
      // Ignore storage error
    }
  }, [themeMode, cityTheme.accentHex]);

  const toggleThemeMode = () => {
    setThemeMode((prev) => (prev === 'aurora' ? 'glacier' : 'aurora'));
  };

  return (
    <DynamicBackgroundContext.Provider
      value={{
        sceneId,
        setSceneId,
        tabMood,
        setTabMood,
        cityTheme,
        themeMode,
        setThemeMode,
        toggleThemeMode,
        presets: PRESET_SCENES,
      }}
    >
      {children}
    </DynamicBackgroundContext.Provider>
  );
}

export function useDynamicBackground() {
  const ctx = useContext(DynamicBackgroundContext);
  if (!ctx) {
    throw new Error('useDynamicBackground must be used inside DynamicBackgroundProvider');
  }
  return ctx;
}

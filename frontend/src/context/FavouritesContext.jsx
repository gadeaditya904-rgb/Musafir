import { createContext, useCallback, useContext, useState } from 'react';

const FAV_KEY = 'wintertrip_ai_favourite_destinations_v1';
const RECENT_KEY = 'wintertrip_ai_recent_destinations_v1';

const FavouritesContext = createContext(null);

function readArray(key, fallback = []) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : fallback;
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function FavouritesProvider({ children }) {
  const [favourites, setFavourites] = useState(() =>
    readArray(FAV_KEY, ['dst_in_manali', 'dst_in_srinagar', 'dst_ch_zermatt'])
  );
  const [recentlyViewed, setRecentlyViewed] = useState(() =>
    readArray(RECENT_KEY, ['dst_in_manali', 'dst_in_jaipur'])
  );

  const toggleFavourite = useCallback((destinationId) => {
    setFavourites((prev) => {
      const exists = prev.includes(destinationId);
      const next = exists
        ? prev.filter((id) => id !== destinationId)
        : [destinationId, ...prev];
      try {
        localStorage.setItem(FAV_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  }, []);

  const isFavourite = useCallback(
    (destinationId) => favourites.includes(destinationId),
    [favourites]
  );

  const recordViewed = useCallback((destinationId) => {
    if (!destinationId) return;
    setRecentlyViewed((prev) => {
      const next = [destinationId, ...prev.filter((id) => id !== destinationId)].slice(0, 6);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  }, []);

  return (
    <FavouritesContext.Provider
      value={{
        favourites,
        recentlyViewed,
        toggleFavourite,
        isFavourite,
        recordViewed,
      }}
    >
      {children}
    </FavouritesContext.Provider>
  );
}

export function useFavourites() {
  const ctx = useContext(FavouritesContext);
  if (!ctx) {
    throw new Error('useFavourites must be used inside FavouritesProvider');
  }
  return ctx;
}

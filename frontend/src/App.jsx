import { lazy, Suspense } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { FavouritesProvider } from './context/FavouritesContext';
import { DynamicBackgroundProvider } from './context/DynamicBackgroundContext';
import { AmbientBackground } from './components/common/AmbientBackground';
import { CompassPreloader } from './components/animations/CompassPreloader';
import { ToastContainer } from './components/common/ToastContainer';
import { AppRoutes } from './routes/AppRoutes';

const WinterTripChatbot = lazy(() =>
  import('./components/common/WinterTripChatbot').then((m) => ({ default: m.WinterTripChatbot || m.default }))
);
const QuickStartGuide = lazy(() =>
  import('./components/common/QuickStartGuide').then((m) => ({ default: m.QuickStartGuide || m.default }))
);

export function App() {
  return (
    <BrowserRouter>
      <DynamicBackgroundProvider>
        <CompassPreloader />
        <AmbientBackground />
        <ToastProvider>
          <AuthProvider>
            <FavouritesProvider>
              <AppRoutes />
              <Suspense fallback={null}>
                <WinterTripChatbot />
                <QuickStartGuide />
              </Suspense>
              <ToastContainer />
            </FavouritesProvider>
          </AuthProvider>
        </ToastProvider>
      </DynamicBackgroundProvider>
    </BrowserRouter>
  );
}

export default App;

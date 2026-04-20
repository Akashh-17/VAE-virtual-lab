import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import Navbar from './components/Navbar';
import Aim from './pages/Aim';
import Theory from './pages/Theory';
import Simulation from './pages/Simulation';
import Analysis from './pages/Analysis';
import Quiz from './pages/Quiz';
import { BetaProvider } from './context/BetaContext';

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/"           element={<Navigate to="/aim" replace />} />
        <Route path="/aim"        element={<Aim />} />
        <Route path="/theory"     element={<Theory />} />
        <Route path="/simulation" element={<Simulation />} />
        <Route path="/analysis"   element={<Analysis />} />
        <Route path="/quiz"       element={<Quiz />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <BetaProvider>
      <BrowserRouter>
        <div className="h-screen w-screen flex flex-col overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)]">
          <Navbar />
          <div className="flex-1 overflow-y-auto no-scrollbar relative">
            <AnimatedRoutes />
          </div>
        </div>
      </BrowserRouter>
    </BetaProvider>
  );
}

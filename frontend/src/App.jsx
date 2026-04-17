import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Aim from './pages/Aim';
import Theory from './pages/Theory';
import Simulation from './pages/Simulation';
import Analysis from './pages/Analysis';
import Quiz from './pages/Quiz';
import { BetaProvider } from './context/BetaContext';

export default function App() {
  return (
    <BetaProvider>
      <BrowserRouter>
        <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-50 text-slate-900">
          <Navbar />
          <div className="flex-1 overflow-hidden">
            <Routes>
              <Route path="/"           element={<Navigate to="/aim" replace />} />
              <Route path="/aim"        element={<Aim />} />
              <Route path="/theory"     element={<Theory />} />
              <Route path="/simulation" element={<Simulation />} />
              <Route path="/analysis"   element={<Analysis />} />
              <Route path="/quiz"       element={<Quiz />} />
            </Routes>
          </div>
        </div>
      </BrowserRouter>
    </BetaProvider>
  );
}

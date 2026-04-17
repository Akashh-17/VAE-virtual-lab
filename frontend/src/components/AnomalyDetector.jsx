import { useState, useRef, useEffect, useCallback } from 'react';
import { renderImageTile } from './LatentSpaceExplorer';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';

const Gauge = ({ value, max, colorClass, borderClass, label }) => {
  const norm = Math.max(0, Math.min(100, (value / max) * 100));
  const strokeColor = colorClass.replace('text-', '');
  return (
    <div className="flex flex-col items-center">
      <div className="relative w-24 h-24">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90 transform">
          <circle cx="50" cy="50" r="40" fill="none" stroke="#27272a" strokeWidth="8" />
          <circle cx="50" cy="50" r="40" fill="none"
            className={strokeColor.includes('emerald') ? 'stroke-emerald-500' : 'stroke-red-500'}
            strokeWidth="8" strokeLinecap="round"
            strokeDasharray={`${norm * 2.51} 251`}
            style={{ transition: 'stroke-dasharray 0.5s ease' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-lg font-black mono leading-none ${colorClass}`}>{value.toFixed(1)}</span>
          <span className="text-[8px] font-bold text-zinc-500 uppercase mt-1">Loss</span>
        </div>
      </div>
      <div className="text-[10px] font-bold text-zinc-400 mt-2 text-center max-w-[80px] leading-tight uppercase tracking-widest">{label}</div>
    </div>
  );
};

export default function AnomalyDetector() {
  const canvasRef = useRef(null);
  const reconRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const THRESHOLD = 120; // Example threshold for anomaly dataset

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  const draw = useCallback((e) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1, canvas.width / 15), 0, Math.PI * 2);
    ctx.fill();
  }, [isDrawing]);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setResult(null);
    if (reconRef.current) {
      reconRef.current.getContext('2d').clearRect(0,0,reconRef.current.width, reconRef.current.height);
    }
  };

  const loadPreset = (digit) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'white';
    ctx.font = `bold ${canvas.height * 0.8}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(digit, canvas.width/2, canvas.height/2 + canvas.height*0.05);
  };

  const detectAnomaly = async () => {
    const canvas = canvasRef.current;
    // Downsample directly here to 28x28 grayscale to pass to API
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = 28; tempCanvas.height = 28;
    const tempCtx = tempCanvas.getContext('2d');
    tempCtx.drawImage(canvas, 0, 0, 28, 28);
    
    // Extract grayscale values [0,1]
    const imgData = tempCtx.getImageData(0,0,28,28).data;
    const inputGrid = [];
    for(let i=0; i<28*28; i++) {
      inputGrid.push(imgData[i*4] / 255.0);
    }

    setLoading(true);
    try {
      const res = await api.detectAnomaly(inputGrid);
      setResult(res);
      if (res.recon) renderImageTile(reconRef.current, res.recon, 6);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col p-6 overflow-y-auto custom-scrollbar bg-zinc-950">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
          <span className="text-red-400">🚨</span> Anomaly Detection
        </h2>
        <p className="text-sm text-zinc-400 leading-relaxed max-w-2xl">
          The VAE is trained on digits 0-4. Draw digits 5-9 or random scribbles to see how the model struggles to reconstruct out-of-distribution data, resulting in a high reconstruction loss.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 max-w-4xl">
        <div className="glass-card p-6 border border-zinc-800">
          <div className="flex justify-between items-end mb-4 border-b border-zinc-800 pb-2">
            <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Input Canvas</div>
            <div className="flex gap-2">
              <button onClick={() => loadPreset('0')} className="px-2 py-0.5 btn-secondary text-[10px]">Normal (0)</button>
              <button onClick={() => loadPreset('8')} className="px-2 py-0.5 text-[10px] bg-red-900/50 text-red-300 border border-red-800 rounded">Anomaly (8)</button>
            </div>
          </div>
          
          <div className="flex justify-center mb-6">
            <canvas ref={canvasRef}
              width={168} height={168}
              onMouseDown={(e) => { setIsDrawing(true); draw(e); }}
              onMouseUp={() => setIsDrawing(false)}
              onMouseOut={() => setIsDrawing(false)}
              onMouseMove={draw}
              style={{ cursor: 'crosshair', borderRadius: 8, border: '2px solid #27272a', boxShadow: '0 0 20px rgba(0,0,0,0.5)' }}
            />
          </div>
          
          <div className="flex gap-3">
            <button onClick={clearCanvas} className="flex-1 btn-ghost border border-zinc-800 text-xs">Clear</button>
            <button onClick={detectAnomaly} disabled={loading} className="flex-[2] btn-primary text-xs shadow-lg shadow-blue-500/20">
              {loading ? 'Analyzing...' : 'Detect Anomaly →'}
            </button>
          </div>
        </div>

        <div className="glass-card p-6 border border-zinc-800 relative">
          <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-4 border-b border-zinc-800 pb-2">
            Model Response
          </div>
          
          <div className="flex justify-center mb-6">
            <div className="relative">
              <canvas ref={reconRef} width={168} height={168}
                style={{ imageRendering: 'pixelated', background: '#09090b', borderRadius: 8, border: '1px solid #27272a', boxShadow: 'inset 0 0 20px rgba(0,0,0,0.8)' }} 
              />
              {!result && !loading && (
                <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-zinc-600 uppercase tracking-widest">
                  Awaiting Input
                </div>
              )}
            </div>
          </div>

          <AnimatePresence>
            {result && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex justify-around bg-zinc-900/50 p-4 rounded-xl border border-zinc-800">
                <Gauge 
                  value={result.recon_loss} 
                  max={250} 
                  colorClass={result.is_anomaly ? 'text-red-500' : 'text-emerald-500'} 
                  borderClass={result.is_anomaly ? 'border-red-500/30' : 'border-emerald-500/30'} 
                  label="Recon Loss" 
                />
                <div className="w-[1px] h-16 bg-zinc-800 my-auto" />
                <div className="flex flex-col items-center justify-center px-4">
                  <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">Detection</div>
                  {result.is_anomaly ? (
                    <div className="px-4 py-2 bg-red-500/10 border border-red-500/20 rounded-lg text-red-500 font-black text-sm uppercase tracking-wide flex items-center gap-2 animate-pulse">
                      <span>⚠️</span> Anomaly
                    </div>
                  ) : (
                    <div className="px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-500 font-black text-sm uppercase tracking-wide flex items-center gap-2">
                      <span>✓</span> Normal
                    </div>
                  )}
                  <div className="text-[9px] text-zinc-500 mt-2 mono">Threshold: {THRESHOLD}</div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

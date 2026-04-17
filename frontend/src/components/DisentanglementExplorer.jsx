import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { renderImageTile } from './LatentSpaceExplorer';
import api from '../services/api';

const FilmStrip = ({ dimIndex, val, frames }) => {
  const canvasRefs = useRef([]);
  useEffect(() => {
    frames.forEach((f, i) => {
      if (canvasRefs.current[i] && f) renderImageTile(canvasRefs.current[i], f, 1.5);
    });
  }, [frames]);
  
  return (
    <div className="flex gap-1 overflow-x-auto custom-scrollbar pb-1 px-1 mt-2 mx-[-8px]">
      {frames.map((f, i) => {
        const v = -3 + i * (6 / 8);
        const active = Math.abs(v - val) < 0.4;
        return (
          <div key={i} className="flex-shrink-0 relative group">
            <canvas ref={el => canvasRefs.current[i] = el}
              style={{
                width: 32, height: 32, imageRendering: 'pixelated', display: 'block',
                background: '#09090b', borderRadius: 4, transition: 'all 0.2s',
                border: active ? '2px solid #3b82f6' : '1px solid #27272a',
                opacity: active ? 1 : 0.6
              }}
            />
            {active && (
              <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_5px_#3b82f6]" />
            )}
          </div>
        );
      })}
    </div>
  );
};

export default function DisentanglementExplorer() {
  const [vector, setVector] = useState([0, 0, 0, 0]);
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [strips, setStrips] = useState({});
  const canvasRef = useRef(null);

  const performDecode = useCallback(async (z) => {
    setLoading(true);
    try {
      const res = await api.decode(z, 'shapes');
      if (res?.image) setImage(res.image);
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { performDecode(vector); }, [vector, performDecode]);

  useEffect(() => {
    if (image && canvasRef.current) renderImageTile(canvasRef.current, image, 6);
  }, [image]);

  useEffect(() => {
    let active = true;
    const fetchStrips = async () => {
      const results = {};
      for (let dim = 0; dim < 4; dim++) {
        const frames = [];
        for (let i = 0; i <= 8; i++) {
          const v = -3 + i * (6 / 8);
          const z = [0, 0, 0, 0];
          z[dim] = v;
          try {
            const res = await api.decode(z, 'shapes');
            if (res?.image) frames.push(res.image);
          } catch {}
        }
        results[dim] = frames;
      }
      if (active) setStrips(results);
    };
    fetchStrips();
    return () => { active = false; };
  }, []);

  const reset = () => setVector([0, 0, 0, 0]);

  return (
    <div className="h-full flex flex-col p-6 overflow-y-auto custom-scrollbar bg-zinc-950">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
          <span className="text-emerald-400">🧬</span> Latent Disentanglement
        </h2>
        <p className="text-sm text-zinc-400 leading-relaxed max-w-2xl">
          Observe how a β-VAE trained on the Shapes dataset learns independent, interpretable factors of variation. Each slider controls a single latent dimension.
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        {/* Output */}
        <div className="w-full md:w-64 flex flex-col items-center">
          <div className="glass-card p-6 w-full flex flex-col items-center border border-zinc-800 relative">
            <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-4 w-full text-center pb-2 border-b border-zinc-800">
              Generated Shape
            </div>
            <div className="relative group">
              <canvas ref={canvasRef}
                style={{ imageRendering: 'pixelated', width: 168, height: 168, display: 'block', borderRadius: 8, background: '#09090b', boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}
              />
              <AnimatePresence>
                {loading && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-black/60 backdrop-blur-sm rounded-lg flex items-center justify-center">
                    <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            
            <button onClick={reset} disabled={loading}
              className="mt-6 w-full py-2 btn-secondary text-xs">
              Reset Vector [0,0,0,0]
            </button>
          </div>
        </div>

        {/* Sliders */}
        <div className="flex-1 space-y-4">
          {[
            { label: 'Dim 0 (Scale / Size)', color: 'text-blue-400',  accent: 'accent-blue-500',  bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
            { label: 'Dim 1 (X Position)',   color: 'text-emerald-400', accent: 'accent-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
            { label: 'Dim 2 (Y Position)',   color: 'text-purple-400',  accent: 'accent-purple-500',  bg: 'bg-purple-500/10', border: 'border-purple-500/20' },
            { label: 'Dim 3 (Shape Type)',   color: 'text-rose-400',    accent: 'accent-rose-500',    bg: 'bg-rose-500/10', border: 'border-rose-500/20' },
          ].map((dim, i) => (
            <div key={i} className={`glass-card p-5 border border-zinc-800 hover:border-zinc-700 transition-colors ${dim.bg}`}>
              <div className="flex justify-between items-end mb-4">
                <label className={`text-sm font-bold ${dim.color} flex items-center gap-2`}>
                  <div className={`w-2 h-2 rounded-full ${dim.accent.replace('accent', 'bg')}`} />
                  {dim.label}
                </label>
                <div className="mono text-xs font-bold text-zinc-300 w-12 text-right bg-zinc-900 px-2 py-1 rounded shadow-inner">
                  {vector[i].toFixed(2)}
                </div>
              </div>
              <input type="range" min="-3" max="3" step="0.1"
                value={vector[i]}
                onChange={e => {
                  const v = [...vector];
                  v[i] = parseFloat(e.target.value);
                  setVector(v);
                }}
                className={`w-full ${dim.accent} mb-2 appearance-none h-1.5 rounded-full bg-zinc-800 outline-none`}
              />
              
              {/* Latent Traversal Preview */}
              {strips[i] ? (
                <FilmStrip dimIndex={i} val={vector[i]} frames={strips[i]} />
              ) : (
                <div className="h-[46px] mt-2 flex items-center justify-center text-[10px] text-zinc-600 font-bold bg-zinc-950/50 rounded border border-zinc-800">
                  Loading traversal...
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

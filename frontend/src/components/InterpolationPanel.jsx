import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { renderImageTile } from './LatentSpaceExplorer';
import api from '../services/api';

export default function InterpolationPanel({ dataset = 'mnist' }) {
  const [pointA, setPointA]     = useState(null);
  const [pointB, setPointB]     = useState(null);
  const [steps, setSteps]       = useState(10);
  const [frames, setFrames]     = useState([]);
  const [animIdx, setAnimIdx]   = useState(0);
  const [playing, setPlaying]   = useState(false);
  const [loading, setLoading]   = useState(false);
  const canvasRefs = useRef([]);
  const mainRef    = useRef(null);
  const animRef    = useRef(null);

  const PRESETS = {
    mnist:   [{ a: [-2, 1], b: [2, -1], label: '4 → 9' }, { a: [-1, 2], b: [1, -2], label: '0 → 1' }],
    fashion: [{ a: [-2, 0], b: [2, 0], label: 'Horizontal sweep' }],
    shapes:  [{ a: [-2,-2,0,0], b: [2,2,0,0], label: 'Shape morph' }],
    anomaly: [{ a: [-1, 1], b: [1, -1], label: 'Normal → Edge' }],
  };

  const interpolate = useCallback(async (zA, zB, n) => {
    setLoading(true);
    setFrames([]);
    const results = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const z = zA.map((a, j) => a + t * ((zB[j] ?? 0) - a));
      try {
        const res = await api.decode(z, dataset);
        if (res?.image) results.push({ image: res.image, t, z });
      } catch {}
    }
    setFrames(results);
    setLoading(false);
    setAnimIdx(0);
    setPlaying(true);
  }, [dataset]);

  useEffect(() => {
    if (!playing || frames.length < 2) return;
    let dir = 1;
    let idx = animIdx;
    animRef.current = setInterval(() => {
      idx += dir;
      if (idx >= frames.length - 1) { dir = -1; idx = frames.length - 1; }
      if (idx <= 0) { dir = 1; idx = 0; }
      setAnimIdx(idx);
    }, 120);
    return () => clearInterval(animRef.current);
  }, [playing, frames.length, animIdx]);

  useEffect(() => {
    if (mainRef.current && frames[animIdx]?.image) {
      renderImageTile(mainRef.current, frames[animIdx].image, 5);
    }
  }, [animIdx, frames]);

  useEffect(() => {
    frames.forEach((f, i) => {
      if (canvasRefs.current[i] && f.image) renderImageTile(canvasRefs.current[i], f.image, 1);
    });
  }, [frames]);

  const usePreset = (preset) => {
    setPointA(preset.a);
    setPointB(preset.b);
    interpolate(preset.a, preset.b, steps);
  };

  const presets = PRESETS[dataset] || PRESETS.mnist;

  return (
    <div className="h-full flex flex-col p-6 gap-6 overflow-y-auto custom-scrollbar bg-zinc-950">
      <div>
        <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
          <span className="text-blue-400">🎬</span> Latent Interpolation Studio
        </h2>
        <p className="text-sm text-zinc-400 leading-relaxed max-w-2xl">
          Morph smoothly between two points in latent space. This visualizes the continuous nature of the VAE representation.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-6">
          {/* Presets */}
          <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800">
            <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3">Quick Presets</div>
            <div className="flex flex-wrap gap-2">
              {presets.map((p, i) => (
                <button key={i} onClick={() => usePreset(p)} className="btn-secondary text-xs px-3 py-1.5 h-auto">
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Custom coords */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
              <div className="text-xs font-bold text-blue-400 mb-3 flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500" /> Start Point (A)
              </div>
              <div className="flex gap-2">
                {(pointA || [0, 0]).map((v, i) => (
                  <input key={i} type="number" step="0.5" value={v}
                    onChange={e => {
                      const next = [...(pointA || [0, 0])];
                      next[i] = parseFloat(e.target.value) || 0;
                      setPointA(next);
                    }}
                    className="w-full rounded bg-zinc-950 border border-zinc-800 px-2 py-1.5 text-xs mono font-bold text-zinc-200 outline-none focus:border-blue-500 transition-colors"
                  />
                ))}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/20">
              <div className="text-xs font-bold text-cyan-400 mb-3 flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-500" /> End Point (B)
              </div>
              <div className="flex gap-2">
                {(pointB || [0, 0]).map((v, i) => (
                  <input key={i} type="number" step="0.5" value={v}
                    onChange={e => {
                      const next = [...(pointB || [0, 0])];
                      next[i] = parseFloat(e.target.value) || 0;
                      setPointB(next);
                    }}
                    className="w-full rounded bg-zinc-950 border border-zinc-800 px-2 py-1.5 text-xs mono font-bold text-zinc-200 outline-none focus:border-cyan-500 transition-colors"
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-4 bg-zinc-900 border border-zinc-800 p-4 rounded-xl">
            <div className="flex items-center gap-3 flex-1">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest w-16">Steps</span>
              <input type="range" min="5" max="20" value={steps} onChange={e => setSteps(parseInt(e.target.value))} className="flex-1 accent-zinc-500" />
              <span className="mono text-xs text-zinc-300 font-bold w-6 bg-zinc-950 px-1 py-0.5 rounded text-center border border-zinc-800">{steps}</span>
            </div>
            <button onClick={() => pointA && pointB && interpolate(pointA, pointB, steps)}
              disabled={!pointA || !pointB || loading}
              className="btn-primary text-xs px-6 py-2 shadow-lg shadow-blue-500/20">
              {loading ? 'Computing...' : 'Interpolate →'}
            </button>
          </div>
        </div>

        {/* Animation Area */}
        <div className="glass-card p-6 border border-zinc-800 flex flex-col justify-center h-full min-h-[300px]">
          {frames.length === 0 && !loading ? (
            <div className="text-center text-zinc-500 text-sm font-medium border-2 border-dashed border-zinc-800 rounded-xl p-12">
              Select points and click Interpolate to begin
            </div>
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 flex flex-col items-center w-full">
              <div className="flex items-center gap-8 justify-center w-full">
                <div className="relative p-2 bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl">
                  <canvas ref={mainRef}
                    style={{
                      imageRendering: 'pixelated', width: 140, height: 140, display: 'block',
                      background: '#000', borderRadius: 6
                    }}
                  />
                  <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-blue-500 text-white text-[10px] mono font-bold px-2 py-0.5 rounded-full shadow border border-blue-400">
                    t = {frames[animIdx]?.t?.toFixed(2)}
                  </div>
                </div>
                
                <div className="flex flex-col gap-3">
                  <div className="text-xs text-zinc-400 leading-relaxed max-w-[140px]">
                    Watching the VAE decode a smooth path through continuous latent space.
                  </div>
                  <button onClick={() => setPlaying(p => !p)}
                    className="btn px-4 py-2 text-xs bg-zinc-800 text-zinc-100 hover:bg-zinc-700 border border-zinc-700 shadow-sm self-start">
                    {playing ? '⏸ Pause' : '▶️ Play'}
                  </button>
                </div>
              </div>

              {/* Filmstrip */}
              <div className="w-full p-3 rounded-xl bg-zinc-900 border border-zinc-800">
                <div className="flex gap-1.5 overflow-x-auto pb-2 custom-scrollbar justify-center">
                  {frames.map((f, i) => (
                    <div key={i} className="flex-shrink-0 cursor-pointer relative group" onClick={() => { setAnimIdx(i); setPlaying(false); }}>
                      <canvas ref={el => canvasRefs.current[i] = el}
                        style={{
                          imageRendering: 'pixelated', width: 32, height: 32, display: 'block',
                          borderRadius: 4, background: '#000', transition: 'all 0.2s',
                          border: i === animIdx ? '2px solid #3b82f6' : '1px solid #27272a',
                          opacity: i === animIdx ? 1 : 0.5
                        }}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex justify-between text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1 px-1">
                  <span className="text-blue-400">A</span>
                  <span className="text-zinc-600">Interpolation Path</span>
                  <span className="text-cyan-400">B</span>
                </div>
              </div>

              {/* Progress */}
              <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
                <motion.div className="h-full bg-gradient-to-r from-blue-500 to-cyan-500"
                  animate={{ width: `${(animIdx / Math.max(frames.length - 1, 1)) * 100}%` }}
                  transition={{ duration: 0.1 }}
                />
              </div>
            </motion.div>
          )}

          {loading && (
            <div className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm rounded-xl border border-zinc-800 flex flex-col items-center justify-center text-blue-400 font-medium z-10">
              <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-3" />
              Decoding {steps + 1} latent positions...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

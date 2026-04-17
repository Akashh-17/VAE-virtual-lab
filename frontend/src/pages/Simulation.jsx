import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import LatentSpaceExplorer from '../components/LatentSpaceExplorer';
import ReconstructionPanel from '../components/ReconstructionPanel';
import LossPanel from '../components/LossPanel';
import api from '../services/api';
import { LoadingSpinner, ErrorCard, renderPixels } from '../components/shared';
import { useBeta } from '../context/BetaContext';

// ── Hover decode thumbnail ────────────────────────────────────────────────────
function HoverThumbnail({ pixels, screenX, screenY, z0, z1 }) {
  if (!pixels) return null;
  const ref = useCallback(canvas => {
    if (canvas && pixels) renderPixels(canvas, pixels, 3);
  }, [pixels]);
  return (
    <div
      className="fixed z-50 pointer-events-none bg-white border border-blue-200 rounded-lg shadow-xl p-1.5"
      style={{ left: screenX + 14, top: screenY - 40 }}
    >
      <canvas ref={ref} style={{ imageRendering: 'pixelated', display: 'block', width: 56, height: 56 }} />
      <div className="text-[9px] mono text-center mt-1 text-slate-500">
        z=[{z0?.toFixed(1)},{z1?.toFixed(1)}]
      </div>
    </div>
  );
}

const BETA_DESCRIPTIONS = {
  "0.1": "Sharp reconstructions, tangled latent space",
  "1.0": "Standard VAE — balanced reconstruction and structure",
  "4.0": "More structured latent space, slightly blurry images"
};

const BETA_INFO = {
  "0.1": "Low regularization. Encoder maps similar inputs to very different z values. Sharp reconstructions but the latent space has no meaningful structure.",
  "1.0": "Standard VAE. Good balance between reconstruction quality and latent space organization. Digit clusters are visible.",
  "4.0": "Higher regularization forces the encoder to be more 'honest'. Clusters are tighter and more separated. Images are slightly blurrier.",
};

export default function Simulation() {
  const { beta, setBeta } = useBeta();
  const [toastMsg, setToastMsg]   = useState("");

  const [status, setStatus]       = useState('loading');  // 'loading'|'error'|'ready'
  const [error, setError]         = useState(null);
  const [history, setHistory]     = useState([]);
  const [scatter, setScatter]     = useState([]);
  const [samples, setSamples]     = useState([]);

  const [currentEpoch, setCurrentEpoch] = useState(0);
  const [playing, setPlaying]     = useState(false);
  const [speed, setSpeed]         = useState(1);

  const [selectedSample, setSelectedSample] = useState(null);
  const [sampleIdx, setSampleIdx] = useState(0);

  // Hover-to-decode state
  const [hoverPixels, setHoverPixels] = useState(null);
  const [hoverPos, setHoverPos]       = useState({ x: 0, y: 0 });
  const [hoverZ, setHoverZ]           = useState([0, 0]);

  const intervalRef = useRef(null);
  const decodeAbortRef = useRef(null);

  // ── Initial & Beta-change data load ────────────────────────────────────────
  const fetchData = useCallback(async (currentBeta) => {
    setStatus('loading');
    setPlaying(false);
    setCurrentEpoch(0);
    setHoverPixels(null);
    try {
      const [hist, scat, samps] = await Promise.all([
        api.trainingHistory(currentBeta),
        api.scatter(currentBeta),
        api.samples(200, currentBeta),
      ]);
      setHistory(hist);
      setScatter(scat);
      setSamples(samps);
      
      // Preserve selection index if possible
      setSampleIdx(prev => {
        if (samps.length > prev) {
           setSelectedSample(samps[prev]); return prev;
        } else {
           setSelectedSample(samps[0] || null); return 0;
        }
      });
      setCurrentEpoch(hist.length > 0 ? hist.length - 1 : 0);
      setStatus('ready');
    } catch (e) {
      setError(e.message);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    fetchData(beta);
    // Show toast unless it's initial mount
    // Easy way to show toast is just string state
    setToastMsg(`Switched to β=${beta} — latent space reloaded`);
    const timer = setTimeout(() => setToastMsg(""), 3000);
    return () => clearTimeout(timer);
  }, [beta, fetchData]);

  // ── Playback engine ────────────────────────────────────────────────────────
  useEffect(() => {
    clearInterval(intervalRef.current);
    if (!playing || !history.length) return;
    const ms = 400 / speed;
    intervalRef.current = setInterval(() => {
      setCurrentEpoch(prev => {
        if (prev >= history.length - 1) {
          setPlaying(false);
          clearInterval(intervalRef.current);
          return history.length - 1;
        }
        return prev + 1;
      });
    }, ms);
    return () => clearInterval(intervalRef.current);
  }, [playing, history.length, speed]);

  // ── Display points: use history snapshot during replay, else final scatter ─
  const displayPoints = currentEpoch < history.length - 1 && history[currentEpoch]?.points?.length
    ? history[currentEpoch].points
    : scatter;

  const currentEpochData = history[currentEpoch] ?? {};

  // ── Click a dot ────────────────────────────────────────────────────────────
  const handlePointClick = useCallback((pt) => {
    const found = samples.find(s => s.index === pt.index);
    if (found) {
      setSelectedSample(found);
      setSampleIdx(samples.indexOf(found));
    } else {
      // Fallback: find by closest label
      const fallback = samples.find(s => s.label === pt.label);
      if (fallback) { setSelectedSample(fallback); setSampleIdx(samples.indexOf(fallback)); }
    }
  }, [samples]);

  // ── Hover decode ───────────────────────────────────────────────────────────
  const handleHoverDecode = useCallback((lx, ly, cx, cy) => {
    setHoverPos({ x: cx, y: cy });
    setHoverZ([lx, ly]);
    clearTimeout(decodeAbortRef.current);
    decodeAbortRef.current = setTimeout(async () => {
      try {
        const res = await api.decode(lx, ly, beta);
        if (res?.image) setHoverPixels(res.image);
      } catch {}
    }, 0);
  }, [beta]);

  // ── Sample navigation ──────────────────────────────────────────────────────
  const goSample = useCallback((delta) => {
    setSampleIdx(prev => {
      const next = Math.max(0, Math.min(samples.length - 1, prev + delta));
      setSelectedSample(samples[next]);
      return next;
    });
  }, [samples]);

  if (status === 'loading') return <div className="h-full flex items-center justify-center"><LoadingSpinner text={`Loading β=${beta} simulation data...`} /></div>;
  if (status === 'error')   return <div className="h-full flex items-center justify-center"><ErrorCard message={error} onRetry={() => fetchData(beta)} /></div>;

  return (
    <div className="h-full flex flex-col bg-slate-50 overflow-hidden relative">
      
      {/* Toast */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div initial={{ y: -50, opacity: 0 }} animate={{ y: 20, opacity: 1 }} exit={{ y: -50, opacity: 0 }}
             className="absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-blue-600 text-white px-4 py-2 rounded-full shadow-lg font-bold text-sm tracking-wide">
             {toastMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Control Bar ─────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 bg-white border-b border-slate-200 flex flex-col justify-center px-4 py-3 gap-2 shadow-sm relative z-30">
        <div className="flex items-center gap-4">
          {/* Play/Pause */}
          <button
            onClick={() => {
              if (currentEpoch >= history.length - 1) setCurrentEpoch(0);
              setPlaying(p => !p);
            }}
            className={`btn-primary flex items-center gap-2 px-4 py-2 ${playing ? 'bg-slate-700 hover:bg-slate-800' : ''}`}
          >
            {playing ? '⏸ Pause' : '▶ Play'}
          </button>

          {/* Reset */}
          <button
            onClick={() => { setPlaying(false); setCurrentEpoch(0); }}
            className="btn-secondary px-3 py-2"
            title="Reset to epoch 1"
          >
            ↺
          </button>

          {/* Speed */}
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            Speed:
            {[0.5, 1, 2, 4].map(s => (
              <button
                key={s}
                onClick={() => setSpeed(s)}
                className={`px-2 py-1 rounded font-bold mono transition-all border ${
                  speed === s
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {s}×
              </button>
            ))}
          </div>

          <div className="w-px h-6 bg-slate-200 mx-2" />

          {/* BETA PICKER */}
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-slate-500">β =</span>
            <div className="flex gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
              {["0.1", "1.0", "4.0"].map(b => (
                <button key={b} onClick={() => setBeta(b)} disabled={playing}
                  className={`px-3 py-1 text-xs font-bold rounded transition-all ${
                    beta === b 
                      ? 'bg-blue-600 text-white shadow-sm' 
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 disabled:opacity-50'
                  }`}>
                  {b}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-400 font-medium ml-2 hidden sm:block">
              {BETA_DESCRIPTIONS[beta]}
            </span>
          </div>

          {/* Epoch counter */}
          <div className="ml-auto flex items-center gap-2">
            {playing && (
              <motion.div
                animate={{ opacity: [1, 0.4, 1] }}
                transition={{ duration: 0.8, repeat: Infinity }}
                className="w-2 h-2 rounded-full bg-green-500"
              />
            )}
            <span className="text-sm font-bold text-slate-700 mono">
              Epoch: {(currentEpochData.epoch ?? currentEpoch + 1)} / {history.length}
            </span>
            <span className="text-xs text-slate-400 font-medium hidden sm:block">
              Loss: {currentEpochData.total_loss?.toFixed(1) ?? '—'}
            </span>
          </div>
        </div>
      </div>

      {/* ── Main 3-panel row ─────────────────────────────────────────────── */}
      <div className="flex-1 flex gap-0 overflow-hidden min-h-0">

        {/* Left panel — VAE Architecture (280px) */}
        <div className="w-[280px] flex-shrink-0 border-r border-slate-200 bg-white flex flex-col overflow-hidden">
          <div className="panel-header">VAE Architecture</div>
          <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-3">
            {/* Mini architecture diagram */}
            <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
              <div className="flex flex-col gap-1.5 text-xs font-semibold text-center">
                {[
                  { label: 'Input x  (784D)', color: '#EFF6FF', text: '#2563EB', border: '#BFDBFE' },
                  { label: '↓' },
                  { label: 'Encoder  (Conv→Dense)', color: '#F5F3FF', text: '#7C3AED', border: '#DDD6FE' },
                  { label: '↓' },
                  { label: `μ, σ  (2D) | β=${beta}`, color: '#ECFDF5', text: '#059669', border: '#A7F3D0' },
                  { label: '↓  z = μ + ε·σ' },
                  { label: 'Decoder  (Dense→Conv)', color: '#F5F3FF', text: '#7C3AED', border: '#DDD6FE' },
                  { label: '↓' },
                  { label: 'Output x̂  (784D)', color: '#EFF6FF', text: '#2563EB', border: '#BFDBFE' },
                ].map((item, i) => item.label.startsWith('↓') ? (
                  <div key={i} className="text-slate-400 text-[10px] text-center py-0.5">{item.label}</div>
                ) : (
                  <div key={i} className="px-2 py-1.5 rounded border text-[10px]"
                    style={{ background: item.color, color: item.text, borderColor: item.border }}>
                    {item.label}
                  </div>
                ))}
              </div>
            </div>

            {/* Info card: What Beta Does */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-4">
              <div className="text-xs font-bold text-blue-900">Current β = {beta}</div>
              
              <div className="flex gap-2 justify-center my-3 relative">
                 {/* Reconstructed sample preview */}
                 <div className="bg-white p-1 rounded shadow-sm border border-blue-100 flex flex-col items-center">
                    <div className="text-[9px] text-blue-500 font-bold mb-1 uppercase tracking-wider">Recon</div>
                    {samples[0]?.reconstructed 
                      ? <canvas ref={c => c && renderPixels(c, samples[0].reconstructed, 2)} className="block mx-auto rounded" style={{width: 56, height: 56}}/>
                      : <div className="w-[56px] h-[56px] bg-slate-100 rounded" />
                    }
                 </div>
                 {/* Tiny scatter preview */}
                 <div className="bg-white p-1 rounded shadow-sm border border-blue-100 flex flex-col items-center">
                    <div className="text-[9px] text-blue-500 font-bold mb-1 uppercase tracking-wider">Latent</div>
                    <div className="relative w-[56px] h-[56px] rounded overflow-hidden bg-slate-50 border border-slate-100">
                      {scatter.slice(0, 100).map(pt => (
                        <div key={pt.index} className="absolute w-1 h-1 rounded-full bg-blue-500 opacity-40 mix-blend-multiply"
                          style={{
                            left: `${Math.max(0, Math.min(100, (pt.x + 4) / 8 * 100))}%`,
                            top: `${Math.max(0, Math.min(100, (pt.y + 4) / 8 * 100))}%`
                          }} />
                      ))}
                    </div>
                 </div>
              </div>

              <p className="text-[10px] text-blue-800 leading-relaxed font-medium">
                {BETA_INFO[beta]}
              </p>
            </div>

            {/* Epoch stats */}
            <div className="space-y-1.5 mt-4">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Epoch Stats</div>
              {[
                { label: 'Total Loss', val: currentEpochData.total_loss?.toFixed(2) ?? '—' },
                { label: 'Recon Loss', val: currentEpochData.recon_loss?.toFixed(2) ?? '—', color: 'text-green-600' },
                { label: 'KL Loss',   val: currentEpochData.kl_loss?.toFixed(3) ?? '—', color: 'text-violet-600' },
              ].map(({ label, val, color }) => (
                <div key={label} className="flex items-center justify-between text-xs px-2 py-1.5 bg-slate-50 rounded border border-slate-100">
                  <span className="text-slate-500 font-medium">{label}</span>
                  <span className={`mono font-bold ${color ?? 'text-slate-700'}`}>{val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Center panel — Latent Space (flex-1) */}
        <div className="flex-1 flex flex-col overflow-hidden relative">
          <div className="panel-header bg-white border-b border-slate-200">
            <span>Latent Space (2D)</span>
            <span className="text-[10px] text-slate-400">{displayPoints.length} points · click dot to inspect · hover to decode</span>
          </div>
          <div className="flex-1 relative overflow-hidden"
            onMouseLeave={() => setHoverPixels(null)}>
            <LatentSpaceExplorer
              points={displayPoints}
              selectedIndex={selectedSample?.index}
              onPointClick={handlePointClick}
              onHoverDecode={(lx, ly, cx, cy, w, h) => {
                // Convert canvas-relative to screen coords
                const canvasEl = document.querySelector('.flex-1.relative canvas');
                if (!canvasEl) return;
                const rect = canvasEl.getBoundingClientRect();
                handleHoverDecode(lx, ly, rect.left + cx, rect.top + cy);
              }}
            />
          </div>

          {/* Hover thumbnail */}
          {hoverPixels && (
            <HoverThumbnail
              pixels={hoverPixels}
              screenX={hoverPos.x}
              screenY={hoverPos.y}
              z0={hoverZ[0]}
              z1={hoverZ[1]}
            />
          )}

        </div>

        {/* Right panel — Sample Viewer (300px) */}
        <div className="w-[300px] flex-shrink-0 border-l border-slate-200 bg-white overflow-hidden">
          <ReconstructionPanel
            sample={selectedSample}
            onPrev={selectedSample ? () => goSample(-1) : null}
            onNext={selectedSample ? () => goSample(1)  : null}
            sampleIndex={sampleIdx}
            totalSamples={samples.length}
          />
        </div>
      </div>

      {/* ── Bottom panel — Loss curve (180px) ──────────────────────────── */}
      <div className="flex-shrink-0 h-[180px] border-t border-slate-200 bg-white">
        <LossPanel
          history={history}
          currentEpoch={currentEpoch}
          onEpochChange={setCurrentEpoch}
        />
      </div>
    </div>
  );
}

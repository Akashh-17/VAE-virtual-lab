const fs = require('fs');
const simulationJsx = `import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import LatentSpaceExplorer from '../components/LatentSpaceExplorer';
import { SimulationRightPanel } from '../components/SimulationRightPanel';
import { TryItYourselfPanel } from '../components/TryItYourselfPanel';
import LossPanel from '../components/LossPanel';
import api from '../services/api';
import { LoadingSpinner, ErrorCard, renderPixels } from '../components/shared';
import { useBeta } from '../context/BetaContext';
import { pageVariants } from '../animations/variants';

function HoverThumbnail({ pixels, screenX, screenY, z0, z1 }) {
  if (!pixels) return null;
  const ref = useCallback(canvas => {
    if (canvas && pixels) renderPixels(canvas, pixels, 3);
  }, [pixels]);
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      className="fixed z-50 pointer-events-none bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-lg shadow-[0_0_20px_rgba(0,212,255,0.1)] p-2"
      style={{ left: screenX + 14, top: screenY - 40 }}
    >
      <canvas ref={ref} style={{ imageRendering: 'pixelated', display: 'block', width: 56, height: 56 }} className="rounded ring-1 ring-white/10" />
      <div className="font-['JetBrains_Mono'] text-[10px] text-center mt-2 text-[var(--accent-cyan)] tracking-wider">
        z=[{z0?.toFixed(1)},{z1?.toFixed(1)}]
      </div>
    </motion.div>
  );
}

const BETA_INFO = {
  '0.1': 'Low regularization. Encoder maps similar inputs to very different z values. Sharp reconstructions but latent space has no meaningful structure.',
  '1.0': 'Standard VAE. Good balance between reconstruction quality and latent space organization. Digit clusters visible.',
  '4.0': 'Higher regularization forces encoder to be more honest. Clusters tighter and separated. Images slightly blurrier.',
};

const BETAS = ['0.1', '1.0', '4.0'];

export default function Simulation() {
  const { beta, setBeta } = useBeta();
  const [toastMsg, setToastMsg]   = useState('');

  const [status, setStatus]       = useState('loading');
  const [error, setError]         = useState(null);
  const [history, setHistory]     = useState([]);
  const [scatter, setScatter]     = useState([]);
  const [samples, setSamples]     = useState([]);

  const [currentEpoch, setCurrentEpoch] = useState(0);
  const [playing, setPlaying]     = useState(false);
  const [speed, setSpeed]         = useState(1);

  const [selectedSample, setSelectedSample] = useState(null);
  const [sampleIdx, setSampleIdx] = useState(0);

  const [generatedPoint, setGeneratedPoint] = useState(null);

  const [hoverPixels, setHoverPixels] = useState(null);
  const [hoverPos, setHoverPos]       = useState({ x: 0, y: 0 });
  const [hoverZ, setHoverZ]           = useState([0, 0]);

  const intervalRef = useRef(null);
  const decodeAbortRef = useRef(null);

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
    setToastMsg('SIM LATENT SPACE RELOADED [β=' + beta + ']');
    const timer = setTimeout(() => setToastMsg(''), 3000);
    return () => clearTimeout(timer);
  }, [beta, fetchData]);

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

  const displayPoints = currentEpoch < history.length - 1 && history[currentEpoch]?.points?.length
    ? history[currentEpoch].points
    : scatter;

  const currentEpochData = history[currentEpoch] ?? {};

  const handlePointClick = useCallback((pt) => {
    const found = samples.find(s => s.index === pt.index);
    if (found) {
      setSelectedSample(found);
      setSampleIdx(samples.indexOf(found));
    } else {
      const fallback = samples.find(s => s.label === pt.label);
      if (fallback) { setSelectedSample(fallback); setSampleIdx(samples.indexOf(fallback)); }
    }
  }, [samples]);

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

  const goSample = useCallback((delta) => {
    setSampleIdx(prev => {
      const next = Math.max(0, Math.min(samples.length - 1, prev + delta));
      setSelectedSample(samples[next]);
      return next;
    });
  }, [samples]);

  if (status === 'loading') return <div className="h-[calc(100vh-60px)] flex items-center justify-center bg-[var(--bg-primary)]"><LoadingSpinner text={'BOOTING β=' + beta + ' SIMULATION CORE...'} /></div>;
  if (status === 'error')   return <div className="h-[calc(100vh-60px)] flex items-center justify-center bg-[var(--bg-primary)]"><ErrorCard message={error} onRetry={() => fetchData(beta)} /></div>;

  return (
    <motion.div 
      variants={pageVariants}
      initial="initial" animate="animate" exit="exit"
      className="h-[calc(100vh-60px)] flex flex-col bg-[var(--bg-primary)] overflow-hidden relative text-white"
    >
      
      <AnimatePresence>
        {toastMsg && (
          <motion.div initial={{ y: -50, opacity: 0 }} animate={{ y: 20, opacity: 1 }} exit={{ y: -50, opacity: 0, transition: {duration: 0.2} }}
             className="absolute top-0 left-1/2 -translate-x-1/2 z-[100] bg-[rgba(0,212,255,0.1)] border border-[var(--accent-cyan)] text-[var(--accent-cyan)] px-6 py-2 rounded-b-lg shadow-[0_4px_20px_rgba(0,212,255,0.2)] font-['JetBrains_Mono'] text-xs font-bold tracking-widest uppercase">
             {toastMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Control Bar (64px) ── */}
      <div className="h-[64px] flex-shrink-0 bg-[var(--bg-secondary)] border-b border-[var(--border-subtle)] flex items-center justify-between px-6 z-30 shadow-[0_4px_15px_rgba(0,0,0,0.5)]">
        
        {/* Left: Playback Controls */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => {
              if (currentEpoch >= history.length - 1) setCurrentEpoch(0);
              setPlaying(p => !p);
            }}
            className={`px-6 py-2 rounded font-['Inter'] font-semibold text-[13px] uppercase tracking-wider flex items-center justify-center gap-2 transition-all duration-300 w-[120px] ${
              playing 
                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/50 hover:bg-rose-500/30 hover:border-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.3)]' 
                : 'bg-gradient-to-r from-[var(--accent-cyan)] to-[var(--accent-violet)] text-white hover:opacity-90 shadow-[0_0_15px_rgba(0,212,255,0.3)]'
            }`}
          >
            {playing ? (
              <><span className="w-2.5 h-2.5 bg-rose-400 rounded-sm shadow-[0_0_8px_rgba(244,63,94,1)] mr-1" /> RUNNING</>
            ) : (
              <><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M5 3l14 9-14 9V3z"/></svg> START</>
            )}
          </button>

          <button
            onClick={() => { setPlaying(false); setCurrentEpoch(0); }}
            className="flex items-center justify-center w-9 h-9 rounded bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 text-slate-400 hover:text-white transition-all"
            title="Reset to epoch 1"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
          </button>

          <div className="w-px h-6 bg-[var(--border-subtle)] mx-2" />

          <div className="flex items-center gap-2 font-['JetBrains_Mono'] text-xs text-[var(--text-dim)]">
            <span>SPEED</span>
            <div className="flex gap-1">
              {[0.5, 1, 2, 4].map(s => (
                <button
                  key={s}
                  onClick={() => setSpeed(s)}
                  className={`px-2 py-1 rounded transition-all border ${
                    speed === s
                      ? 'bg-[rgba(0,212,255,0.1)] text-[var(--accent-cyan)] border-[var(--accent-cyan)] shadow-[0_0_8px_rgba(0,212,255,0.2)]'
                      : 'bg-transparent text-slate-500 border-transparent hover:bg-white/5 hover:text-slate-300'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Middle: Epoch Counter */}
        <div className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center">
          <motion.div 
            key={currentEpoch}
            initial={{ opacity: 1, textShadow: '0 0 10px rgba(0,212,255,0.8)' }}
            animate={{ textShadow: '0 0 2px rgba(0,212,255,0.2)' }}
            transition={{ duration: 0.5 }}
            className="font-['JetBrains_Mono'] text-base text-[var(--accent-cyan)] font-bold px-4 py-1.5 bg-black/40 rounded-md border border-[rgba(0,212,255,0.1)] shadow-inner"
          >
            EPOCH: {(currentEpoch + 1).toString().padStart(3, '0')} <span className="text-[var(--text-dim)] font-normal">/ {history.length}</span>
          </motion.div>
        </div>

        {/* Right: Beta Selector & Loss pills */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 p-1 rounded-md bg-[#0C121A] border border-[var(--border-subtle)]">
            <span className="font-['Space_Grotesk'] text-[13px] font-bold text-[var(--text-secondary)] pl-2 pr-1">β =</span>
            {BETAS.map(b => (
              <button
                key={b}
                onClick={() => setBeta(b)}
                className={`px-2.5 py-1 text-xs font-['JetBrains_Mono'] font-bold rounded transition-all ${
                  beta === b
                    ? 'bg-[var(--accent-violet)] text-white shadow-[0_0_10px_rgba(139,92,246,0.4)]'
                    : 'text-[var(--text-dim)] hover:text-white hover:bg-white/5'
                }`}
              >
                {b}
              </button>
            ))}
          </div>

          <div className="w-px h-6 bg-[var(--border-subtle)] mx-1" />

          <div className="flex gap-4 text-[9px] font-['JetBrains_Mono'] uppercase tracking-widest text-[var(--text-dim)]">
             <div className="flex flex-col items-end">
                <span>Total</span>
                <span className="text-[var(--accent-cyan)] font-bold text-xs">{currentEpochData.total_loss?.toFixed(1) ?? '—'}</span>
             </div>
             <div className="flex flex-col items-end">
                <span>Recon</span>
                <span className="text-[var(--accent-green)] font-bold text-xs">{currentEpochData.recon_loss?.toFixed(1) ?? '—'}</span>
             </div>
             <div className="flex flex-col items-end">
                <span>KL</span>
                <span className="text-[var(--accent-violet)] font-bold text-xs">{currentEpochData.kl_loss?.toFixed(2) ?? '—'}</span>
             </div>
          </div>
        </div>
      </div>

      {/* ── Main 3-panel row (Grid) ── */}
      <div className="flex-1 flex gap-0 overflow-hidden min-h-[400px]">

        {/* Left panel — VAE Architecture (280px) */}
        <div className="w-[280px] flex-shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex flex-col overflow-hidden">
          <div className="h-10 px-4 flex flex-shrink-0 items-center border-b border-[var(--border-subtle)] font-['Space_Grotesk'] text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-[0.1em]">
            System Architecture
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-5">
            
            {/* Architecture Node Diagram */}
            <div className="bg-[#0C121A] rounded-lg p-3 py-4 border border-[var(--border-subtle)] shadow-inner">
              <div className="flex flex-col gap-2 text-[10px] font-['JetBrains_Mono'] font-semibold text-center">
                {[
                  { label: 'Input x (784D)',     color: 'rgba(0,212,255,0.1)', text: 'var(--accent-cyan)',   border: 'rgba(0,212,255,0.3)' },
                  { label: '↓' },
                  { label: 'Encoder (Dense)',    color: 'rgba(139,92,246,0.1)', text: 'var(--accent-violet)', border: 'rgba(139,92,246,0.3)' },
                  { label: '↓' },
                  { label: `μ, σ (2D) | β=${beta}`, color: 'rgba(52,211,153,0.1)', text: 'var(--accent-green)',  border: 'rgba(52,211,153,0.3)' },
                  { label: '↓ z = μ + ε·σ' },
                  { label: 'Decoder (Dense)',    color: 'rgba(139,92,246,0.1)', text: 'var(--accent-violet)', border: 'rgba(139,92,246,0.3)' },
                  { label: '↓' },
                  { label: 'Output x̂ (784D)',    color: 'rgba(0,212,255,0.1)', text: 'var(--accent-cyan)',   border: 'rgba(0,212,255,0.3)' },
                ].map((item, i) => item.label.startsWith('↓') ? (
                  <div key={i} className="text-[var(--text-dim)] py-0.5 opacity-50">{item.label}</div>
                ) : (
                  <div key={i} className="px-2 py-2 rounded border"
                    style={{ background: item.color, color: \`var(\${item.text})\`, borderColor: item.border }}>
                    {item.label}
                  </div>
                ))}
              </div>
            </div>

            {/* State & Metrics block */}
            <div className="bg-[rgba(0,212,255,0.03)] border border-[rgba(0,212,255,0.15)] rounded-lg p-4">
              <div className="flex gap-4 justify-center mb-4 text-[9px] font-['JetBrains_Mono'] text-[var(--text-secondary)]">
                 <div className="flex flex-col items-center gap-1.5">
                    <span className="uppercase opacity-70 tracking-widest">Recon</span>
                    <div className="p-1 rounded bg-[#0A0F16] border border-white/5 shadow-inner">
                      {samples[0]?.reconstructed 
                        ? <canvas ref={c => { if(c) renderPixels(c, samples[0].reconstructed, 2) }} className="block rounded ring-1 ring-white/10" style={{width: 48, height: 48}}/>
                        : <div className="w-[48px] h-[48px] bg-white/5 rounded" />
                      }
                    </div>
                 </div>
                 <div className="flex flex-col items-center gap-1.5">
                    <span className="uppercase opacity-70 tracking-widest">Latent</span>
                    <div className="relative w-[50px] h-[50px] rounded overflow-hidden bg-[#0A0F16] border border-white/5 shadow-inner p-1 ring-1 ring-white/10">
                      {scatter.slice(0, 100).map(pt => (
                        <div key={pt.index} className="absolute w-[2px] h-[2px] rounded-full bg-[var(--accent-cyan)] opacity-70 mix-blend-screen"
                          style={{
                            left: `${Math.max(0, Math.min(100, (pt.x + 4) / 8 * 100))}%`,
                            top: `${Math.max(0, Math.min(100, (pt.y + 4) / 8 * 100))}%`
                          }} />
                      ))}
                    </div>
                 </div>
              </div>

              <div className="text-[10px] font-['Space_Grotesk'] font-bold text-[var(--accent-cyan)] uppercase tracking-wider mb-1.5 mt-2">Model Params: β = {beta}</div>
              <p className="text-[11px] text-[var(--text-dim)] leading-relaxed font-['Inter']">
                {BETA_INFO[beta]}
              </p>
            </div>
          </div>
        </div>

        {/* Center panel — Latent Space (flex-1) */}
        <div className="flex-1 flex flex-col bg-[var(--bg-primary)] relative">
          <div className="absolute top-4 left-4 z-10 font-['JetBrains_Mono'] pointer-events-none">
            <h2 className="text-[13px] text-white font-bold tracking-widest uppercase flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[var(--accent-cyan)] shadow-[0_0_8px_rgba(0,212,255,0.8)] animate-pulse" />
              Latent Space Projection
            </h2>
            <div className="text-[10px] text-[var(--text-dim)] mt-1 ml-4 uppercase tracking-widest">
              {displayPoints.length} Vectors 
            </div>
          </div>

          <div className="flex-1 relative overflow-hidden" onMouseLeave={() => setHoverPixels(null)}>
            <LatentSpaceExplorer
              points={displayPoints}
              selectedIndex={selectedSample?.index}
              generatedPoint={generatedPoint}
              onPointClick={handlePointClick}
              onHoverDecode={(lx, ly, cx, cy, w, h) => {
                const canvasEl = document.querySelector('.flex-1.relative canvas');
                if (!canvasEl) return;
                const rect = canvasEl.getBoundingClientRect();
                handleHoverDecode(lx, ly, rect.left + cx, rect.top + cy);
              }}
            />
          </div>

          <AnimatePresence>
            {hoverPixels && (
              <HoverThumbnail
                pixels={hoverPixels}
                screenX={hoverPos.x}
                screenY={hoverPos.y}
                z0={hoverZ[0]}
                z1={hoverZ[1]}
              />
            )}
          </AnimatePresence>
        </div>

        {/* Right panel — Sample Viewer (300px) */}
        <div className="w-[300px] flex-shrink-0 border-l border-[var(--border-subtle)] bg-[var(--bg-secondary)] overflow-hidden">
          <SimulationRightPanel
            scatter={displayPoints}
            samples={samples}
            selectedSample={selectedSample}
            sampleIdx={sampleIdx}
            goSample={goSample}
            onGeneratedImagePosition={(z) => setGeneratedPoint(z)}
          />
        </div>
      </div>

      {/* ── Bottom panel — Loss curve (200px) ── */}
      <div className="flex-shrink-0 h-[200px] border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] relative">
        <LossPanel
          history={history}
          currentEpoch={currentEpoch}
          onEpochChange={setCurrentEpoch}
        />
      </div>

      <div className="fixed bottom-[216px] right-[316px] z-50 pointer-events-none flex justify-end">
        <div className="pointer-events-auto">
           <TryItYourselfPanel scatterData={scatter} />
        </div>
      </div>
    </motion.div>
  );
}
`;
fs.writeFileSync('c:\\Users\\aakas\\vl\\frontend\\src\\pages\\Simulation.jsx', simulationJsx, 'utf-8');
import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import { LoadingSpinner, ErrorCard, renderPixels, DIGIT_COLORS } from '../components/shared';
import { useBeta } from '../context/BetaContext';

// ── Shared pixel canvas ───────────────────────────────────────────────────────
function PixelCanvas({ pixels, scale = 3, className = '' }) {
  const ref = useCallback(canvas => {
    if (canvas && pixels) renderPixels(canvas, pixels, scale);
  }, [pixels, scale]);
  if (!pixels) return <div className="bg-[var(--bg-secondary)] rounded" style={{ width: 28 * scale, height: 28 * scale }} />;
  return <canvas ref={ref} className={`block ${className}`}
    style={{ imageRendering: 'pixelated', width: 28 * scale, height: 28 * scale }} />;
}

// ── Error heatmap ─────────────────────────────────────────────────────────────
function HeatmapCanvas({ errorMap, scale = 4 }) {
  const ref = useCallback(canvas => {
    if (!canvas || !errorMap) return;
    const size = 28 * scale;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    for (let row = 0; row < 28; row++) {
      for (let col = 0; col < 28; col++) {
        const v = errorMap[row]?.[col] ?? 0;
        // Hot colorscale: low=blue, mid=yellow, high=red
        const r = Math.min(255, Math.round(v * 510));
        const g = Math.min(255, Math.round((0.5 - Math.abs(v - 0.5)) * 510));
        const b = Math.max(0, Math.round((0.5 - v) * 510));
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(col * scale, row * scale, scale, scale);
      }
    }
  }, [errorMap, scale]);
  return <canvas ref={ref} className="block rounded"
    style={{ imageRendering: 'pixelated', width: 28 * scale, height: 28 * scale }} />;
}

// ── Draw pad for anomaly detection ────────────────────────────────────────────
function DrawPad({ onResult, beta }) {
  const canvasRef = useRef(null);
  const drawing   = useRef(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult]   = useState(null);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 168, 168); }
  }, []);

  const draw = (e) => {
    if (!drawing.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x, y, canvas.width / 12, 0, Math.PI * 2);
    ctx.fill();
  };

  const clear = () => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 168, 168); }
    setResult(null);
  };

  const detect = async () => {
    const tmp = document.createElement('canvas');
    tmp.width = tmp.height = 28;
    const ctx = tmp.getContext('2d');
    ctx.drawImage(canvasRef.current, 0, 0, 28, 28);
    const data = ctx.getImageData(0, 0, 28, 28).data;
    const image = [];
    for (let r = 0; r < 28; r++) {
      const row = [];
      for (let c = 0; c < 28; c++) {
        row.push(data[(r * 28 + c) * 4] / 255);
      }
      image.push(row);
    }
    setLoading(true);
    try {
      const res = await api.encode(image, beta);
      setResult(res);
      onResult?.(res);
    } catch (e) {
      setResult({ error: e.message });
    } finally {
      setLoading(false);
    }
  };

  const isAnomaly = result?.is_anomaly;

  return (
    <div className="card p-4">
      <div className="text-xs font-bold text-[var(--text-primary)] mb-3 flex items-center gap-2">
        ✏️ Draw a digit — click Detect
      </div>
      <div className="flex gap-4 items-start flex-wrap">
        <div>
          <canvas
            ref={canvasRef}
            width={168} height={168}
            onMouseDown={e => { drawing.current = true; draw(e); }}
            onMouseMove={draw}
            onMouseUp={() => { drawing.current = false; }}
            onMouseLeave={() => { drawing.current = false; }}
            className="rounded-lg border-2 border-[var(--border-subtle)] cursor-crosshair"
            style={{ background: '#000', display: 'block' }}
          />
          <div className="flex gap-2 mt-2">
            <button onClick={clear} className="btn-secondary text-xs flex-1 py-1.5">Clear</button>
            <button onClick={detect} disabled={loading} className="btn-primary text-xs flex-1 py-1.5">
              {loading ? 'Detecting...' : 'Detect →'}
            </button>
          </div>
        </div>

        {result && !result.error && (
          <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="flex flex-col gap-3">
            <div className={`px-4 py-2 rounded-lg font-bold text-sm text-center ${isAnomaly ? 'bg-rose-500/10 border border-rose-500/30 text-rose-400' : 'bg-[var(--accent-green)]/10 border border-[var(--accent-green)]/30 text-[var(--accent-green)]'}`}>
              {isAnomaly ? '⚠ ANOMALY' : '✓ NORMAL'}
            </div>
            <div className="text-xs space-y-1.5">
              {[
                { label: 'Recon Loss', val: result.recon_loss?.toFixed(1), color: isAnomaly ? 'text-rose-400' : 'text-[var(--accent-green)]' },
                { label: 'KL Loss',   val: result.kl_loss?.toFixed(2), color: 'text-[var(--accent-violet)]' },
                { label: 'Score',     val: result.anomaly_score?.toFixed(1), color: isAnomaly ? 'text-rose-400' : 'text-[var(--text-primary)]' },
                { label: 'μ',         val: result.mu ? `[${result.mu[0]?.toFixed(2)}, ${result.mu[1]?.toFixed(2)}]` : '—', color: 'text-[var(--accent-cyan)]' },
              ].map(({ label, val, color }) => (
                <div key={label} className="flex gap-3 justify-between">
                  <span className="text-[var(--text-secondary)]">{label}:</span>
                  <span className={`mono font-bold ${color}`}>{val}</span>
                </div>
              ))}
            </div>
            {result.reconstructed && (
              <div>
                <div className="text-[10px] text-[var(--text-dim)] mb-1">Reconstruction</div>
                <PixelCanvas pixels={result.reconstructed} scale={3} className="rounded" />
              </div>
            )}
          </motion.div>
        )}
        {result?.error && (
          <p className="text-xs text-rose-500">{result.error}</p>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TAB 1: Reconstruction Quality
// ─────────────────────────────────────────────────────────────────────────────
function ReconstructionTab({ beta }) {
  const [status, setStatus] = useState('loading');
  const [data, setData]     = useState([]);
  const [error, setError]   = useState(null);
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    setStatus('loading');
    api.samples(20, beta)
      .then(d => { setData(d); setStatus('ready'); })
      .catch(e => { setError(e.message); setStatus('error'); });
  }, [beta]);

  if (status === 'loading') return <LoadingSpinner text={`Loading samples (β=${beta})...`} />;
  if (status === 'error')   return <ErrorCard message={error} onRetry={() => { setStatus('loading'); api.samples(20, beta).then(d => { setData(d); setStatus('ready'); }).catch(e => { setError(e.message); setStatus('error'); }); }} />;

  const avgRecon = (data.reduce((s, x) => s + (x.recon_loss ?? 0), 0) / data.length).toFixed(1);
  const avgKL    = (data.reduce((s, x) => s + (x.kl_loss ?? 0), 0)    / data.length).toFixed(2);

  return (
    <div className="space-y-4">
      {/* Metrics summary */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Avg Recon Loss', val: avgRecon, color: 'text-[var(--accent-green)]' },
          { label: 'Avg KL Loss',   val: avgKL,    color: 'text-[var(--accent-violet)]' },
          { label: 'Samples shown', val: data.length, color: 'text-[var(--accent-cyan)]' },
        ].map(({ label, val, color }) => (
          <div key={label} className="card p-3 text-center">
            <div className={`text-xl font-black mono ${color}`}>{val}</div>
            <div className="text-[10px] text-[var(--text-dim)] uppercase tracking-widest mt-1">{label}</div>
          </div>
        ))}
      </div>

      {/* Grid of pairs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {data.map((s, i) => (
          <motion.div
            key={s.index}
            whileHover={{ scale: 1.02 }}
            onClick={() => setExpanded(expanded === i ? null : i)}
            className="card p-2 cursor-pointer hover:shadow-md transition-shadow"
          >
            <div className="flex gap-1.5 justify-center mb-1.5">
              <PixelCanvas pixels={s.original}      scale={2} className="rounded" />
              <PixelCanvas pixels={s.reconstructed} scale={2} className="rounded border-l-2 border-blue-500/30" />
            </div>
            <div className="text-[9px] text-[var(--text-dim)] text-center mono">
              Digit {s.label} · L={s.recon_loss?.toFixed(0)}
            </div>
            {expanded === i && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                className="mt-2 text-[9px] space-y-0.5 text-[var(--text-secondary)] border-t border-[var(--border-subtle)] pt-2">
                <div>Recon: <span className="text-[var(--accent-green)] font-bold mono">{s.recon_loss?.toFixed(2)}</span></div>
                <div>KL: <span className="text-[var(--accent-violet)] font-bold mono">{s.kl_loss?.toFixed(3)}</span></div>
                <div>μ: <span className="font-mono text-[var(--accent-cyan)]">[{s.mu?.[0]?.toFixed(2)},{s.mu?.[1]?.toFixed(2)}]</span></div>
              </motion.div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TAB 2: Latent Atlas
// ─────────────────────────────────────────────────────────────────────────────
function LatentAtlasTab({ beta }) {
  const [status, setStatus] = useState('loading');
  const [grid, setGrid]     = useState([]);
  const [error, setError]   = useState(null);
  const [hovered, setHovered] = useState(null);
  const [zoom, setZoom]     = useState(false);

  useEffect(() => {
    setStatus('loading');
    api.grid(beta)
      .then(d => { setGrid(d); setStatus('ready'); })
      .catch(e => { setError(e.message); setStatus('error'); });
  }, [beta]);

  if (status === 'loading') return <LoadingSpinner text={`Loading latent atlas (β=${beta})...`} />;
  if (status === 'error')   return <ErrorCard message={error} />;

  // grid has {z0, z1, image} — arranged 20×20
  const n     = 20;
  const rows  = [];
  for (let r = n - 1; r >= 0; r--) {
    rows.push(grid.slice(r * n, r * n + n));
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[var(--text-secondary)]">
          20×20 grid of decoded images across the latent space (z₀,z₁ ∈ [−3, 3])
        </p>
        <button onClick={() => setZoom(z => !z)} className="btn-secondary text-xs px-3 py-1.5">
          {zoom ? '🔍 Normal' : '🔎 Zoom'}
        </button>
      </div>

      <div className="relative overflow-auto" style={{ maxHeight: '480px' }}>
        <div
          className="grid border border-[var(--border-subtle)] rounded overflow-hidden transition-transform origin-top-left"
          style={{
            gridTemplateColumns: `repeat(${n}, 1fr)`,
            gap: 1,
            background: '#E2E8F0',
            transform: zoom ? 'scale(1.5)' : 'scale(1)',
            transformOrigin: 'top left',
            width: zoom ? '150%' : '100%',
          }}
        >
          {rows.flatMap((row, ri) =>
            row.map((cell, ci) => (
              <div
                key={`${ri}-${ci}`}
                onMouseEnter={() => setHovered(cell)}
                onMouseLeave={() => setHovered(null)}
                className="relative cursor-pointer"
              >
                <PixelCanvas pixels={cell.image} scale={1} />
              </div>
            ))
          )}
        </div>
      </div>

      {hovered && (
        <div className="card p-3 text-xs text-[var(--text-secondary)] flex items-center gap-3">
          <PixelCanvas pixels={hovered.image} scale={4} className="rounded shadow" />
          <div>
            <div className="font-bold text-[var(--text-primary)]">Decoded from z = [{hovered.z0?.toFixed(2)}, {hovered.z1?.toFixed(2)}]</div>
            <div className="text-[var(--text-dim)] mt-1">This is what the VAE decoder generates from this latent coordinate</div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TAB 3: Anomaly Detection
// ─────────────────────────────────────────────────────────────────────────────
function AnomalyTab({ beta }) {
  const [status, setStatus]   = useState('loading');
  const [samples, setSamples] = useState([]);
  const [error, setError]     = useState(null);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    setStatus('loading');
    api.anomalySamples(20, beta)
      .then(d => { setSamples(d); setStatus('ready'); if (d.length) setSelected(d[0]); })
      .catch(e => { setError(e.message); setStatus('error'); });
  }, [beta]);

  if (status === 'loading') return <LoadingSpinner text={`Loading anomaly samples (β=${beta})...`} />;
  if (status === 'error')   return <ErrorCard message={error} />;

  const anomalyScores = samples.map(s => s.anomaly_score);
  const maxScore = Math.max(...anomalyScores, 1);

  return (
    <div className="space-y-4">
      <div className="flex gap-4 flex-wrap">

        {/* Left: gallery */}
        <div className="flex-shrink-0 w-full sm:w-auto">
          <div className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest mb-2">
            Sample Gallery
          </div>
          <div className="grid grid-cols-5 gap-1.5" style={{ maxWidth: 280 }}>
            {samples.map((s, i) => (
              <button
                key={i}
                onClick={() => setSelected(s)}
                className={`p-0.5 rounded border-2 transition-all ${
                  selected?.index === s.index
                    ? 'border-blue-500 shadow-md'
                    : s.is_anomaly
                      ? 'border-red-300 hover:border-red-400'
                      : 'border-green-300 hover:border-green-400'
                }`}
              >
                <PixelCanvas pixels={s.original} scale={1} className="rounded" />
              </button>
            ))}
          </div>
          <div className="flex gap-3 mt-2 text-[10px] text-[var(--text-secondary)]">
            <span className="flex items-center gap-1"><span className="w-2 h-2 bg-green-400 rounded-full inline-block"/>Normal</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 bg-red-400 rounded-full inline-block"/>Anomaly</span>
          </div>
        </div>

        {/* Right: detail */}
        {selected && (
          <motion.div key={selected.index} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="flex-1 space-y-3">

            {/* 3 images */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Original',       img: <PixelCanvas pixels={selected.original}      scale={4} className="rounded" /> },
                { label: 'Reconstructed',  img: <PixelCanvas pixels={selected.reconstructed} scale={4} className="rounded" /> },
                { label: 'Error Heatmap',  img: <HeatmapCanvas errorMap={selected.error_map} scale={4} /> },
              ].map(({ label, img }) => (
                <div key={label} className="card p-2 text-center">
                  <div className="flex justify-center mb-2">{img}</div>
                  <div className="text-[10px] text-[var(--text-dim)] uppercase tracking-widest">{label}</div>
                </div>
              ))}
            </div>

            {/* Verdict badge */}
            <div className={`rounded-lg p-3 font-bold text-center text-sm ${
              selected.is_anomaly
                ? 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
                : 'bg-[var(--accent-green)]/10 border border-[var(--accent-green)]/30 text-[var(--accent-green)]'
            }`}>
              {selected.is_anomaly ? '⚠ ANOMALY DETECTED' : '✓ NORMAL (in-distribution)'}
              <div className="text-xs font-normal mt-0.5 opacity-70">Digit: {selected.label}</div>
            </div>

            {/* Score gauge */}
            <div className="card p-3">
              <div className="text-xs font-bold text-[var(--text-secondary)] mb-2">Anomaly Score</div>
              <div className="relative h-4 bg-[var(--bg-secondary)] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${selected.is_anomaly ? 'bg-rose-500/100' : 'bg-[var(--accent-green)]/100'}`}
                  style={{ width: `${Math.min(100, (selected.anomaly_score / maxScore) * 100)}%` }}
                />
              </div>
              <div className="text-xs mono font-bold mt-1.5 text-[var(--text-primary)]">
                {selected.anomaly_score?.toFixed(1)}
              </div>
            </div>

            {/* Comparison table */}
            <div className="card overflow-hidden text-xs">
              <table className="w-full">
                <thead className="bg-[var(--bg-primary)] border-b border-[var(--border-subtle)]">
                  <tr>
                    {['Metric', 'This Sample', 'Status'].map(h => (
                      <th key={h} className="text-left px-3 py-2 text-[10px] font-bold text-[var(--text-dim)] uppercase tracking-widest">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    { metric: 'Recon Loss', val: selected.recon_loss?.toFixed(1), high: selected.recon_loss > 100 },
                    { metric: 'KL Loss',   val: selected.kl_loss?.toFixed(2),    high: selected.kl_loss > 10 },
                    { metric: 'Score',     val: selected.anomaly_score?.toFixed(1), high: selected.is_anomaly },
                  ].map(({ metric, val, high }) => (
                    <tr key={metric} className="border-b border-[var(--border-subtle)]">
                      <td className="px-3 py-2 text-[var(--text-secondary)]">{metric}</td>
                      <td className={`px-3 py-2 mono font-bold ${high ? 'text-rose-400' : 'text-[var(--accent-green)]'}`}>{val}</td>
                      <td className="px-3 py-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${high ? 'bg-rose-500/10 text-rose-400' : 'bg-[var(--accent-green)]/10 text-[var(--accent-green)]'}`}>
                          {high ? 'HIGH' : 'OK'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </div>

      {/* Draw pad */}
      <DrawPad beta={beta} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TAB 4: Latent Interpolation
// ─────────────────────────────────────────────────────────────────────────────
function InterpolationTab({ beta }) {
  const [status, setStatus]   = useState('loading');
  const [gallery, setGallery] = useState([]);
  const [error, setError]     = useState(null);
  const [ptA, setPtA]         = useState(null);
  const [ptB, setPtB]         = useState(null);
  const [frames, setFrames]   = useState([]);
  const [animIdx, setAnimIdx] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [loading, setLoading] = useState(false);
  const animTimer = useRef(null);

  useEffect(() => {
    setStatus('loading');
    setPtA(null);
    setPtB(null);
    setFrames([]);
    api.samples(16, beta)
      .then(d => { setGallery(d); setStatus('ready'); })
      .catch(e => { setError(e.message); setStatus('error'); });
  }, [beta]);

  // Animation loop
  useEffect(() => {
    clearInterval(animTimer.current);
    if (!animating || frames.length < 2) return;
    let dir = 1, idx = animIdx;
    animTimer.current = setInterval(() => {
      idx += dir;
      if (idx >= frames.length - 1) dir = -1;
      if (idx <= 0) dir = 1;
      setAnimIdx(idx);
    }, 120);
    return () => clearInterval(animTimer.current);
  }, [animating, frames.length]);

  const interpolate = async () => {
    if (!ptA || !ptB) return;
    setLoading(true); setFrames([]); setAnimIdx(0);
    const results = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const z0 = ptA.mu[0] + t * (ptB.mu[0] - ptA.mu[0]);
      const z1 = ptA.mu[1] + t * (ptB.mu[1] - ptA.mu[1]);
      try {
        const res = await api.decode(z0, z1, beta);
        if (res?.image) results.push({ image: res.image, t, z0, z1 });
      } catch {}
    }
    setFrames(results); setLoading(false); setAnimating(true);
  };

  if (status === 'loading') return <LoadingSpinner text={`Loading samples (β=${beta})...`} />;
  if (status === 'error')   return <ErrorCard message={error} />;

  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--text-secondary)]">
        Select two samples (A and B), then click Interpolate to morph between them in latent space.
      </p>

      {/* Sample gallery for A/B selection */}
      <div className="grid grid-cols-2 gap-4">
        {['A', 'B'].map((label, li) => {
          const selected = li === 0 ? ptA : ptB;
          const setSelected = li === 0 ? setPtA : setPtB;
          return (
            <div key={label} className="card p-3">
              <div className={`text-xs font-bold mb-2 ${li === 0 ? 'text-[var(--accent-cyan)]' : 'text-[var(--accent-violet)]'}`}>
                Point {label} {selected ? `— Digit ${selected.label}` : '(click a sample)'}
              </div>
              <div className="flex flex-wrap gap-1">
                {gallery.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => setSelected(s)}
                    className={`border-2 rounded transition-all ${
                      selected?.index === s.index
                        ? li === 0 ? 'border-blue-500' : 'border-[var(--accent-violet)]'
                        : 'border-[var(--border-subtle)] hover:border-slate-400'
                    }`}
                  >
                    <PixelCanvas pixels={s.original} scale={2} className="block rounded" />
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Interpolate button */}
      <div className="flex items-center gap-3">
        <button
          onClick={interpolate}
          disabled={!ptA || !ptB || loading}
          className="btn-primary px-6 py-2"
        >
          {loading ? 'Computing...' : 'Interpolate →'}
        </button>
        {frames.length > 0 && (
          <button onClick={() => setAnimating(a => !a)} className="btn-secondary px-4 py-2">
            {animating ? '⏸ Pause' : '▶ Animate'}
          </button>
        )}
      </div>

      {/* Filmstrip */}
      {frames.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
          {/* Main preview */}
          <div className="flex items-center justify-center gap-4">
            <div className="card p-2 border-blue-500/30">
              <PixelCanvas pixels={ptA?.original} scale={3} />
              <div className="text-[10px] text-center mt-1 text-[var(--accent-cyan)] font-bold">A</div>
            </div>
            <div className="card p-2 shadow-lg border-[var(--accent-cyan)]">
              <PixelCanvas pixels={frames[animIdx]?.image} scale={4} />
              <div className="text-[10px] text-center mt-1 mono text-[var(--text-secondary)]">t = {frames[animIdx]?.t?.toFixed(1)}</div>
            </div>
            <div className="card p-2 border-[var(--accent-violet)]/30">
              <PixelCanvas pixels={ptB?.original} scale={3} />
              <div className="text-[10px] text-center mt-1 text-[var(--accent-violet)] font-bold">B</div>
            </div>
          </div>

          {/* Filmstrip */}
          <div className="card p-2">
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar justify-center">
              {frames.map((f, i) => (
                <button key={i} onClick={() => { setAnimIdx(i); setAnimating(false); }}
                  className={`flex-shrink-0 border-2 rounded transition-all ${i === animIdx ? 'border-blue-500' : 'border-transparent hover:border-[var(--border-subtle)]'}`}>
                  <PixelCanvas pixels={f.image} scale={2} className="block rounded" />
                </button>
              ))}
            </div>
            <div className="flex justify-between text-[10px] text-[var(--text-dim)] mt-1 px-1 font-medium">
              <span className="text-[var(--accent-cyan)]">A</span>
              <span>Interpolation Path (10 steps)</span>
              <span className="text-[var(--accent-violet)]">B</span>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Analysis page
// ─────────────────────────────────────────────────────────────────────────────
const TABS = [
  { id: 'recon',   label: 'Reconstruction Quality' },
  { id: 'atlas',   label: 'Latent Atlas' },
  { id: 'anomaly', label: 'Anomaly Detection' },
  { id: 'interp',  label: 'Latent Interpolation' },
];

export default function Analysis() {
  const [tab, setTab] = useState('recon');
  const { beta } = useBeta();

  return (
    <div className="h-full flex flex-col bg-[var(--bg-primary)]">
      
      {/* Beta Banner */}
      <div className="flex-shrink-0 bg-[var(--accent-cyan)] text-black text-white text-center py-1 text-xs font-bold font-mono shadow-inner border-b border-blue-500">
        Currently analyzing β={beta} model
      </div>

      {/* Tab bar */}
      <div className="flex-shrink-0 bg-[var(--bg-secondary)] border-b border-[var(--border-subtle)] px-6 overflow-x-auto no-scrollbar">
        <div className="flex gap-0">
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`tab-btn whitespace-nowrap ${tab === t.id ? 'active' : ''}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="max-w-5xl mx-auto px-6 py-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <h2 className="text-lg font-bold text-[var(--text-primary)] mb-5">
                {TABS.find(t2 => t2.id === tab)?.label}
              </h2>
              {tab === 'recon'   && <ReconstructionTab beta={beta} />}
              {tab === 'atlas'   && <LatentAtlasTab beta={beta} />}
              {tab === 'anomaly' && <AnomalyTab beta={beta} />}
              {tab === 'interp'  && <InterpolationTab beta={beta} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

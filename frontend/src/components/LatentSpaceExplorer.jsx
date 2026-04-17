import { useEffect, useRef, useCallback } from 'react';
import { DIGIT_COLORS } from './shared';

// Canvas-based 2D scatter plot for the latent space
// Points: [{ x, y, label, index }]  OR  [{ mu:[x,y], label }]  (both handled)
export default function LatentSpaceExplorer({ points, selectedIndex, onPointClick, onHoverDecode }) {
  const canvasRef    = useRef(null);
  const containerRef = useRef(null);
  const decodeTimer  = useRef(null);

  // Convert latent coords → canvas pixels
  const toCanvas = useCallback((lx, ly, w, h, padding = 20) => {
    // Latent range -4..4 mapped to canvas
    const range = 4;
    const cx = padding + ((lx + range) / (2 * range)) * (w - 2 * padding);
    const cy = padding + ((range - ly) / (2 * range)) * (h - 2 * padding);
    return [cx, cy];
  }, []);

  // Convert canvas pixels → latent coords  
  const toLatent = useCallback((cx, cy, w, h, padding = 20) => {
    const range = 4;
    const lx = ((cx - padding) / (w - 2 * padding)) * (2 * range) - range;
    const ly = range - ((cy - padding) / (h - 2 * padding)) * (2 * range);
    return [lx, ly];
  }, []);

  // Draw scatter
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !points || points.length === 0) return;
    const ctx  = canvas.getContext('2d');
    const { width: w, height: h } = canvas.getBoundingClientRect();
    canvas.width  = w;
    canvas.height = h;

    // Background
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, w, h);

    // Grid lines
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    const [ox, oy] = toCanvas(0, 0, w, h);
    ctx.beginPath(); ctx.moveTo(ox, 0); ctx.lineTo(ox, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(w, oy); ctx.stroke();

    // Normalise point format
    const pts = points.map(p => ({
      x:     p.x ?? (p.mu ? p.mu[0] : 0),
      y:     p.y ?? (p.mu ? p.mu[1] : 0),
      label: p.label ?? 0,
      index: p.index ?? 0,
    }));

    // Draw dots
    for (const pt of pts) {
      const [cx, cy] = toCanvas(pt.x, pt.y, w, h);
      const isSelected = pt.index === selectedIndex;
      const r = isSelected ? 6 : 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = DIGIT_COLORS[pt.label % 10];
      ctx.globalAlpha = isSelected ? 1 : 0.75;
      ctx.fill();
      if (isSelected) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }, [points, selectedIndex, toCanvas]);

  // Click handler
  const handleClick = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas || !points?.length) return;
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const [lx, ly] = toLatent(cx, cy, rect.width, rect.height);

    // Find nearest point within threshold
    const pts = points.map(p => ({
      x: p.x ?? (p.mu ? p.mu[0] : 0),
      y: p.y ?? (p.mu ? p.mu[1] : 0),
      label: p.label ?? 0,
      index: p.index ?? 0,
    }));

    let nearest = null, minDist = Infinity;
    for (const pt of pts) {
      const d = Math.hypot(pt.x - lx, pt.y - ly);
      if (d < minDist) { minDist = d; nearest = pt; }
    }

    if (nearest && minDist < 0.4) {
      onPointClick?.(nearest);
    } else {
      // Click empty space → decode this latent point
      onHoverDecode?.(lx, ly, cx, cy, rect.width, rect.height);
    }
  }, [points, toLatent, onPointClick, onHoverDecode]);

  // Hover decode (debounced 100ms)
  const handleMouseMove = useCallback((e) => {
    if (!onHoverDecode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const [lx, ly] = toLatent(cx, cy, rect.width, rect.height);

    clearTimeout(decodeTimer.current);
    decodeTimer.current = setTimeout(() => {
      onHoverDecode(lx, ly, cx, cy, rect.width, rect.height);
    }, 100);
  }, [onHoverDecode, toLatent]);

  return (
    <div className="h-full flex flex-col" ref={containerRef}>
      <canvas
        ref={canvasRef}
        className="flex-1 w-full cursor-crosshair"
        onClick={handleClick}
        onMouseMove={handleMouseMove}
      />

      {/* Legend */}
      <div className="flex-shrink-0 px-3 pb-2 pt-1 border-t border-slate-100 bg-white">
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          {DIGIT_COLORS.map((color, i) => (
            <div key={i} className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full" style={{ background: color }} />
              <span className="text-[10px] text-slate-500 font-medium">{i}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

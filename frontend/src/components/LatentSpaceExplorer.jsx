import { useEffect, useRef, useCallback } from 'react';
import { DIGIT_COLORS } from './shared';

export default function LatentSpaceExplorer({ points, selectedIndex, generatedPoint, onPointClick, onHoverDecode }) {
  const canvasRef    = useRef(null);
  const containerRef = useRef(null);
  const decodeTimer  = useRef(null);

  const toCanvas = useCallback((lx, ly, w, h, padding = 40) => {
    const range = 4;
    const cx = padding + ((lx + range) / (2 * range)) * (w - 2 * padding);
    const cy = padding + ((range - ly) / (2 * range)) * (h - 2 * padding);
    return [cx, cy];
  }, []);

  const toLatent = useCallback((cx, cy, w, h, padding = 40) => {
    const range = 4;
    const lx = ((cx - padding) / (w - 2 * padding)) * (2 * range) - range;
    const ly = range - ((cy - padding) / (h - 2 * padding)) * (2 * range);
    return [lx, ly];
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !points || points.length === 0) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const { width: w, height: h } = rect;
    canvas.width = w * window.devicePixelRatio;
    canvas.height = h * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    // Background
    ctx.fillStyle = '#0A0F16'; 
    ctx.fillRect(0, 0, w, h);

    // Grid lines (cyberpunk style)
    ctx.strokeStyle = 'rgba(0, 212, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let i = -4; i <= 4; i++) {
        const [cx, cy] = toCanvas(i, i, w, h);
        ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = 'rgba(0, 212, 255, 0.2)';
    ctx.lineWidth = 1.5;
    const [ox, oy] = toCanvas(0, 0, w, h);
    ctx.beginPath(); ctx.moveTo(ox, 0); ctx.lineTo(ox, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(w, oy); ctx.stroke();

    // Map pts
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
      const r = isSelected ? 5 : 2;
      
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = DIGIT_COLORS[pt.label % 10];
      
      // Cyberpunk glow for selected
      if (isSelected) {
        ctx.shadowBlur = 15;
        ctx.shadowColor = ctx.fillStyle;
        ctx.globalAlpha = 1;
      } else {
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 0.6;
      }
      
      ctx.globalCompositeOperation = 'screen';
      ctx.fill();

      if (isSelected) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        
        ctx.beginPath();
        ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
        ctx.strokeStyle = ctx.fillStyle;
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    
    // Draw generated point marker
    if (generatedPoint) {
      const [gx, gy] = toCanvas(generatedPoint[0], generatedPoint[1], w, h);
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 20;
      ctx.shadowColor = '#8B5CF6';
      
      const spikes = 5;
      const outerRadius = 8;
      const innerRadius = 3;
      let rot = Math.PI / 2 * 3;
      let x = gx;
      let y = gy;
      let step = Math.PI / spikes;

      ctx.beginPath();
      ctx.moveTo(gx, gy - outerRadius);
      for(let i = 0; i < spikes; i++) {
        x = gx + Math.cos(rot) * outerRadius;
        y = gy + Math.sin(rot) * outerRadius;
        ctx.lineTo(x, y);
        rot += step;

        x = gx + Math.cos(rot) * innerRadius;
        y = gy + Math.sin(rot) * innerRadius;
        ctx.lineTo(x, y);
        rot += step;
      }
      ctx.lineTo(gx, gy - outerRadius);
      ctx.closePath();
      
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#8B5CF6';
      ctx.stroke();
      
      ctx.shadowBlur = 0;
    }
  }, [points, selectedIndex, generatedPoint, toCanvas]);

  const handleClick = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas || !points?.length) return;
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const [lx, ly] = toLatent(cx, cy, rect.width, rect.height);
    
    let minDist = Infinity;
    let closestPt = null;
    for (const pt of points) {
      const x = pt.x ?? (pt.mu ? pt.mu[0] : 0);
      const y = pt.y ?? (pt.mu ? pt.mu[1] : 0);
      const dist = Math.hypot(x - lx, y - ly);
      if (dist < minDist) {
        minDist = dist;
        closestPt = pt;
      }
    }
    
    if (closestPt && minDist < 0.5) {
      onPointClick?.(closestPt);
    }
  }, [points, onPointClick, toLatent]);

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
    }, 150);
  }, [onHoverDecode, toLatent]);

  const handleMouseLeave = useCallback(() => {
    clearTimeout(decodeTimer.current);
  }, []);

  return (
    <div className="w-full h-full relative" ref={containerRef}>
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: '100%', display: 'block', cursor: 'crosshair' }}
        onClick={handleClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      />
    </div>
  );
}
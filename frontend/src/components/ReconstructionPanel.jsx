import { useEffect, useRef } from 'react';
import { renderPixels } from './shared';
// Renders a 28x28 pixel array to canvas
function PixelCanvas({ pixels, scale = 4 }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && pixels) renderPixels(ref.current, pixels, scale);
  }, [pixels, scale]);
  return (
    <canvas
      ref={ref}
      className="block w-full h-full object-contain"
      style={{ imageRendering: 'pixelated', width: 28 * scale, height: 28 * scale }}
    />
  );
}
export default function ReconstructionPanel({ sample, onPrev, onNext, sampleIndex, totalSamples }) {
  if (!sample) {
    return (
      <div className="h-full flex flex-col bg-[var(--bg-secondary)] relative">
        {/* Empty State */}
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-[rgba(0,212,255,0.05)] border border-[var(--accent-cyan)] flex items-center justify-center opacity-70 animate-pulse shadow-[0_0_20px_rgba(0,212,255,0.2)]">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="m12 8-4 4 4 4"/><path d="M16 12H9"/></svg>
          </div>
          <div>
            <h4 className="text-[12px] font-['Space_Grotesk'] font-bold text-white uppercase tracking-widest leading-relaxed">System Awaiting<br/>Coordinates</h4>
            <p className="text-[10px] font-['Inter'] text-[var(--text-dim)] mt-2 mx-auto max-w-[200px]">Click any plotted dot on the latent grid to engage the reconstruction visualizer.</p>
          </div>
        </div>
      </div>
    );
  }
  const mu      = sample.mu      ?? [sample.x ?? 0, sample.y ?? 0];
  const logVar  = sample.log_var ?? [null, null];
  const sigma   = logVar[0] != null
    ? [Math.exp(0.5 * logVar[0]).toFixed(3), Math.exp(0.5 * logVar[1]).toFixed(3)]
    : ['—', '—'];
  return (
    <div className="h-full flex flex-col bg-[var(--bg-secondary)] p-4 relative">
      
      {/* Target File Info */}
      <div className="flex items-center justify-between bg-[#0A0F16] border border-white/5 rounded pl-3 pr-2 py-1.5 mb-5 shadow-inner">
        <div className="flex gap-2 items-center">
          <span className="w-2 h-2 rounded-full bg-[var(--accent-cyan)] shadow-[0_0_8px_rgba(0,212,255,0.8)] animate-pulse" />
          <span className="font-['Space_Grotesk'] font-bold text-white text-[11px] uppercase tracking-widest">Target ID: #{String(sample.index).padStart(4, '0')}</span>
        </div>
        <div className="font-['JetBrains_Mono'] text-[9px] text-[var(--text-dim)] uppercase">
          {sampleIndex + 1}/{totalSamples}
        </div>
      </div>
      {/* Compare Layout */}
      <div className="flex space-x-3 mb-5 flex-1 max-h-[160px] min-h-[120px]">
        {/* Left: Input */}
        <div className="flex-1 flex flex-col min-w-[70px]">
          <div className="text-[9px] font-['JetBrains_Mono'] text-[var(--text-dim)] font-semibold uppercase tracking-[0.15em] mb-2 text-center">
            Input (x)
          </div>
          <div className="flex-1 bg-[#0A0F16] border border-white/10 rounded flex items-center justify-center p-1 shadow-[inset_0_0_10px_rgba(0,0,0,0.5)]">
            {sample.original ? (
               <PixelCanvas pixels={sample.original} scale={3} />
            ) : (
               <div className="text-[8px] text-[var(--text-dim)] uppercase tracking-wider">No Data</div>
            )}
          </div>
        </div>
        {/* Right: Output */}
        <div className="flex-1 flex flex-col min-w-[70px]">
          <div className="text-[9px] font-['JetBrains_Mono'] text-[var(--accent-cyan)] font-semibold uppercase tracking-[0.15em] mb-2 text-center">
            Output (x̂)
          </div>
          <div className="flex-1 bg-[rgba(0,212,255,0.05)] border border-[rgba(0,212,255,0.3)] rounded flex items-center justify-center p-1 shadow-[0_0_15px_rgba(0,212,255,0.1)] ring-1 ring-[rgba(0,212,255,0.2)]">
            {sample.reconstructed ? (
               <PixelCanvas pixels={sample.reconstructed} scale={3} />
            ) : (
               <div className="text-[8px] text-[var(--text-dim)] uppercase tracking-wider">No Data</div>
            )}
          </div>
        </div>
      </div>
      {/* Arrow / Z space */}
      <div className="flex flex-col items-center justify-center mb-5 relative">
        <div className="absolute top-1/2 left-0 w-full h-px bg-[var(--border-subtle)] -translate-y-1/2 z-0" />
        <div className="relative z-10 px-3 py-2 bg-[#0C121A] border border-[var(--border-subtle)] rounded shadow-[0_0_10px_rgba(0,0,0,0.8)] font-['JetBrains_Mono'] text-[9px] text-white flex flex-col gap-1 items-center min-w-[140px]">
          <div className="flex justify-between w-full">
            <span className="text-[var(--text-dim)]">μ:</span>
            <span className="text-[var(--accent-green)] font-bold">[{mu[0]?.toFixed ? mu[0].toFixed(2) : mu[0]}, {mu[1]?.toFixed ? mu[1].toFixed(2) : mu[1]}]</span>
          </div>
          <div className="flex justify-between w-full">
            <span className="text-[var(--text-dim)]">σ:</span>
            <span className="text-[var(--accent-violet)] font-bold">[{sigma[0]}, {sigma[1]}]</span>
          </div>
        </div>
      </div>
      {/* Stats Table */}
      <div className="bg-[#0A0F16] border border-white/5 rounded shadow-inner p-3 flex flex-col gap-2.5">
         {[
            { label: 'Recon Loss', val: sample.recon_loss?.toFixed(2), color: 'text-[var(--accent-cyan)]', desc:'Pixel error' },
            { label: 'KL Loss',    val: sample.kl_loss?.toFixed(2),    color: 'text-[var(--accent-violet)]', desc:'Regularization' },
            { label: 'Truth Label',val: sample.label ?? '—',           color: 'text-white bg-white/10 px-1.5 py-0.5 rounded', desc:'Class' },
          ].map(({ label, val, color, desc }) => (
            <div key={label} className="flex justify-between items-center text-[10px] font-['JetBrains_Mono']">
              <span className="text-[var(--text-dim)]">{label} <span className="opacity-40 ml-1">[{desc}]</span></span>
              <span className={`font-bold ${color}`}>{val}</span>
            </div>
          ))}
      </div>
      
      {/* Navigation */}
      <div className="mt-auto pt-4 flex gap-2 w-full">
        <button 
          onClick={onPrev} disabled={!onPrev}
          className="flex-1 bg-[rgba(255,255,255,0.03)] hover:bg-[rgba(255,255,255,0.08)] border border-white/10 rounded py-2 text-[10px] font-['Space_Grotesk'] font-bold text-[var(--text-dim)] hover:text-white uppercase tracking-widest disabled:opacity-30 disabled:cursor-not-allowed transition-all"
        >
          Previous
        </button>
        <button 
          onClick={onNext} disabled={!onNext}
          className="flex-1 bg-[rgba(0,212,255,0.1)] hover:bg-[rgba(0,212,255,0.2)] border border-[var(--accent-cyan)] rounded py-2 text-[10px] font-['Space_Grotesk'] font-bold text-[var(--accent-cyan)] hover:text-white uppercase tracking-widest disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-[0_0_10px_rgba(0,212,255,0.1)]"
        >
          Next
        </button>
      </div>
    </div>
  );
}
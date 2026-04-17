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
      className="block"
      style={{ imageRendering: 'pixelated', width: 28 * scale, height: 28 * scale }}
    />
  );
}

export default function ReconstructionPanel({ sample, onPrev, onNext, sampleIndex, totalSamples }) {
  if (!sample) {
    return (
      <div className="h-full flex flex-col">
        <div className="panel-header">
          <span>Sample Viewer</span>
        </div>
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="text-center text-slate-400">
            <div className="text-3xl mb-2">👆</div>
            <p className="text-xs font-medium">Click a dot in<br />the latent space</p>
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
    <div className="h-full flex flex-col bg-white">
      <div className="panel-header">
        <span>Sample Viewer</span>
        {totalSamples > 0 && (
          <span className="mono text-[10px]">{sampleIndex + 1}/{totalSamples}</span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-3">
        {/* Original */}
        <div className="mb-3">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
            Original Input (x)
          </div>
          <div className="flex justify-center">
            <div className="border border-slate-200 rounded overflow-hidden shadow-sm">
              {sample.original
                ? <PixelCanvas pixels={sample.original} scale={4} />
                : <div className="w-[112px] h-[112px] bg-slate-100 flex items-center justify-center text-xs text-slate-400">No image</div>
              }
            </div>
          </div>
        </div>

        {/* Arrow */}
        <div className="flex flex-col items-center my-2 gap-0.5">
          <div className="w-px h-4 bg-slate-200" />
          <div className="card px-2 py-1 text-[10px] mono text-center text-slate-600">
            μ = [{mu[0]?.toFixed ? mu[0].toFixed(3) : mu[0]}, {mu[1]?.toFixed ? mu[1].toFixed(3) : mu[1]}]<br/>
            σ = [{sigma[0]}, {sigma[1]}]
          </div>
          <div className="w-px h-4 bg-slate-200" />
        </div>

        {/* Reconstructed */}
        <div className="mb-3">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
            Reconstructed (x̂)
          </div>
          <div className="flex justify-center">
            <div className="border border-blue-200 rounded overflow-hidden shadow-sm">
              {sample.reconstructed
                ? <PixelCanvas pixels={sample.reconstructed} scale={4} />
                : <div className="w-[112px] h-[112px] bg-slate-100 flex items-center justify-center text-xs text-slate-400">No image</div>
              }
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="card p-3 text-xs space-y-1.5">
          {[
            { label: 'Recon Loss', val: sample.recon_loss?.toFixed(2), color: 'text-green-600' },
            { label: 'KL Loss',    val: sample.kl_loss?.toFixed(2),    color: 'text-violet-600' },
            { label: 'Label',      val: sample.label ?? '—',           color: 'text-blue-600' },
          ].map(({ label, val, color }) => (
            <div key={label} className="flex justify-between items-center">
              <span className="text-slate-500 font-medium">{label}</span>
              <span className={`mono font-bold ${color}`}>{val ?? '—'}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Prev / Next */}
      {(onPrev || onNext) && (
        <div className="flex-shrink-0 flex gap-2 p-3 border-t border-slate-100">
          <button onClick={onPrev} disabled={!onPrev} className="btn-secondary flex-1 text-xs py-1.5">
            ← Prev
          </button>
          <button onClick={onNext} disabled={!onNext} className="btn-secondary flex-1 text-xs py-1.5">
            Next →
          </button>
        </div>
      )}
    </div>
  );
}

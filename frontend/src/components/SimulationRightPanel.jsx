import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import ReconstructionPanel from './ReconstructionPanel';
import api from '../services/api';
import { useBeta } from '../context/BetaContext';
import { renderImageToCanvas } from '../utils/imagePreprocessing';

export function SimulationRightPanel({ 
  scatter, 
  samples, 
  selectedSample, 
  sampleIdx, 
  goSample, 
  onGeneratedImagePosition 
}) {
  const [activeTab, setActiveTab] = useState('viewer');
  
  return (
    <div className="h-full flex flex-col bg-[var(--bg-secondary)] relative">
      {/* Tab Header */}
      <div className="flex h-10 border-b border-[var(--border-subtle)] bg-[#0C121A] flex-shrink-0 relative z-10">
        <button 
          onClick={() => setActiveTab('viewer')}
          className={`flex-1 text-[10px] font-['Space_Grotesk'] font-bold tracking-[0.1em] uppercase transition-all duration-300 relative ${
            activeTab === 'viewer' 
              ? 'text-[var(--accent-cyan)] bg-[rgba(0,212,255,0.05)]' 
              : 'text-[var(--text-dim)] hover:text-white hover:bg-white/5'
          }`}
        >
          Sample Viewer
          {activeTab === 'viewer' && (
            <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--accent-cyan)] shadow-[0_0_8px_rgba(0,212,255,0.8)]" />
          )}
        </button>
        <button 
          onClick={() => setActiveTab('generate')}
          className={`flex-1 text-[10px] font-['Space_Grotesk'] font-bold tracking-[0.1em] uppercase transition-all duration-300 relative ${
            activeTab === 'generate' 
              ? 'text-[var(--accent-violet)] bg-[rgba(139,92,246,0.05)]' 
              : 'text-[var(--text-dim)] hover:text-white hover:bg-white/5'
          }`}
        >
          Generate New
          {activeTab === 'generate' && (
            <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--accent-violet)] shadow-[0_0_8px_rgba(139,92,246,0.8)]" />
          )}
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto custom-scrollbar relative">
        {activeTab === 'viewer' ? (
          <ReconstructionPanel
            sample={selectedSample}
            onPrev={selectedSample ? () => goSample(-1) : null}
            onNext={selectedSample ? () => goSample(1)  : null}
            sampleIndex={sampleIdx}
            totalSamples={samples.length}
          />
        ) : (
          <GenerateNewTab 
            scatter={scatter} 
            onGeneratedImagePosition={onGeneratedImagePosition} 
          />
        )}
      </div>
    </div>
  );
}

function GenerateNewTab({ scatter, onGeneratedImagePosition }) {
  const { beta } = useBeta();
  const [status, setStatus] = useState('idle'); // idle, loading, success, error
  const [zCoords, setZCoords] = useState([0, 0]);
  const [generatedLabel, setGeneratedLabel] = useState(null);
  
  const canvasRef = useRef(null);

  // Compute cluster centers
  const clusterCenters = useMemo(() => {
    if (!scatter || !scatter.length) return {};
    const clusters = {};
    for (let label = 0; label <= 9; label++) {
      const points = scatter.filter(p => p.label === label);
      if (!points.length) continue;
      const meanX = points.reduce((s, p) => s + p.x, 0) / points.length;
      const meanY = points.reduce((s, p) => s + p.y, 0) / points.length;
      clusters[label] = { x: meanX, y: meanY };
    }
    return clusters;
  }, [scatter]);

  const generate = async (z0, z1, labelMsg=null) => {
    setStatus('loading');
    setZCoords([z0, z1]);
    setGeneratedLabel(labelMsg);
    onGeneratedImagePosition([z0, z1]);
    
    try {
      const res = await api.decode(z0, z1, beta);
      if (res.image && canvasRef.current) {
        renderImageToCanvas(canvasRef.current, res.image, 4); // 28x4=112px
      }
      setStatus('success');
    } catch (e) {
      console.error(e);
      setStatus('error');
    }
  };

  const handleGenerateRandom = () => {
    const z0 = Math.random() * 5 - 2.5;
    const z1 = Math.random() * 5 - 2.5;
    generate(z0, z1, null);
  };

  const handleGenerateDigit = (digit) => {
    const center = clusterCenters[digit];
    if (!center) return;
    // Add small noise around center
    const z0 = center.x + (Math.random() * 0.6 - 0.3);
    const z1 = center.y + (Math.random() * 0.6 - 0.3);
    generate(z0, z1, `Generated from digit ${digit} region`);
  };

  return (
    <div className="p-5 flex flex-col gap-6">
      
      {/* Header */}
      <div className="text-center">
        <h3 className="font-['Space_Grotesk'] text-[13px] font-bold text-white uppercase tracking-wider">Decoder Terminal</h3>
        <p className="text-[10px] text-[var(--text-dim)] font-['Inter'] mt-1">z ~ N(0,I) → Decoder → x̂</p>
      </div>

      {/* Generated Image Display */}
      <div className="flex flex-col items-center">
        <div className="w-[120px] h-[120px] bg-[#0A0F16] rounded-md border border-[var(--border-subtle)] shadow-[inset_0_0_20px_rgba(0,0,0,0.8)] relative flex items-center justify-center p-1 ring-1 ring-[rgba(255,255,255,0.05)]">
          {status === 'idle' && (
            <div className="text-[10px] font-['JetBrains_Mono'] text-[var(--text-dim)] text-center px-4 leading-relaxed">
              AWAITING<br/>Z-VECTOR
            </div>
          )}
          {status === 'loading' && (
            <div className="absolute inset-0 bg-[#0A0F16]/80 backdrop-blur-sm flex flex-col gap-2 items-center justify-center z-10">
              <span className="w-5 h-5 border-2 border-[var(--accent-violet)] border-t-transparent rounded-full animate-spin shadow-[0_0_10px_rgba(139,92,246,0.5)]"></span>
              <span className="text-[8px] font-['JetBrains_Mono'] text-[var(--accent-violet)] tracking-widest animate-pulse">DECODING</span>
            </div>
          )}
          {status === 'error' && (
            <div className="absolute inset-0 bg-rose-500/10 flex flex-col items-center justify-center z-10 text-rose-400 p-2 text-center border border-rose-500/30 rounded">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mb-1"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              <span className="text-[9px] font-bold">DECODE ERROR</span>
            </div>
          )}
          
          <canvas 
            ref={canvasRef} 
            className="w-full h-full rounded block" 
            style={{ 
              display: (status === 'idle' || status === 'error') ? 'none' : 'block',
              imageRendering: 'pixelated'
            }} 
          />
        </div>

        {/* Vector Information */}
        <div className="mt-4 w-full bg-[rgba(139,92,246,0.05)] border border-[rgba(139,92,246,0.2)] rounded p-2.5 text-center min-h-[50px] flex flex-col justify-center transition-all">
          {status !== 'idle' ? (
            <>
              <div className="text-[11px] font-['JetBrains_Mono'] text-[var(--accent-violet)] font-semibold tracking-wider">
                z = [{zCoords[0].toFixed(2)}, {zCoords[1].toFixed(2)}]
              </div>
              {generatedLabel && (
                <div className="text-[9px] text-[var(--text-dim)] font-['Inter'] mt-1 opacity-80">
                  {generatedLabel}
                </div>
              )}
            </>
          ) : (
            <div className="text-[10px] font-['Space_Grotesk'] text-[var(--text-dim)] uppercase tracking-wider">No vector selected</div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-4 w-full">
        <button 
          onClick={handleGenerateRandom}
          className="w-full h-[40px] flex items-center justify-center gap-2 bg-[rgba(139,92,246,0.1)] border border-[var(--accent-violet)] text-[var(--accent-violet)] rounded text-[11px] font-['Space_Grotesk'] font-bold uppercase tracking-wider hover:bg-[var(--accent-violet)] hover:text-white transition-all shadow-[0_0_10px_rgba(139,92,246,0.1)] hover:shadow-[0_0_15px_rgba(139,92,246,0.4)]"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
          Generate Random
        </button>

        <div className="w-full h-px bg-[var(--border-subtle)]" />

        <div>
          <div className="text-[10px] font-['Space_Grotesk'] font-bold text-[var(--text-dim)] uppercase tracking-widest mb-3 text-center">
            Target Digits
          </div>
          <div className="grid grid-cols-5 gap-2">
            {[0,1,2,3,4,5,6,7,8,9].map(digit => {
              const hasCenter = !!clusterCenters[digit];
              return (
                <button
                  key={digit}
                  disabled={!hasCenter}
                  onClick={() => handleGenerateDigit(digit)}
                  className={`aspect-square rounded flex items-center justify-center text-[12px] font-['JetBrains_Mono'] font-bold transition-all relative group
                    ${hasCenter 
                      ? 'bg-[#0A0F16] border border-white/10 text-[var(--text-secondary)] hover:text-white hover:border-[var(--accent-violet)] hover:bg-[rgba(139,92,246,0.1)] hover:shadow-[inset_0_0_10px_rgba(139,92,246,0.2)] cursor-pointer' 
                      : 'bg-transparent border border-transparent text-white/5 cursor-not-allowed'
                    }
                  `}
                >
                  {digit}
                  {hasCenter && (
                    <div className="absolute inset-0 border border-[var(--accent-violet)] rounded opacity-0 group-hover:opacity-100 group-hover:scale-110 transition-all duration-300" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
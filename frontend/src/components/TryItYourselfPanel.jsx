import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import { useBeta } from '../context/BetaContext';
import { preprocessImageTo28x28, renderImageToCanvas } from '../utils/imagePreprocessing';

export function TryItYourselfPanel({ scatterData }) {
  const { beta } = useBeta();
  const [expanded, setExpanded] = useState(() => {
    return localStorage.getItem('openTryItYourself') === 'true';
  });

  const [inputMode, setInputMode] = useState('upload');
  const [inputArray, setInputArray] = useState(null);
  const [previewSrc, setPreviewSrc] = useState(null);
  
  const fileInputRef = useRef(null);
  const drawCanvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);

  const [status, setStatus] = useState('idle');
  const [errorMsg, setErrorMsg] = useState(null);
  const [result, setResult] = useState(null);

  const processedCanvasRef = useRef(null);
  const reconCanvasRef = useRef(null);
  const miniScatterCanvasRef = useRef(null);

  const handleFileDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer ? e.dataTransfer.files[0] : e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      setPreviewSrc(event.target.result);
      const img = new Image();
      img.onload = () => {
        const floatArray = preprocessImageTo28x28(img);
        setInputArray(floatArray);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const initializeDrawCanvas = useCallback(() => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0A0F16';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  useEffect(() => {
    if (expanded && inputMode === 'draw') {
      initializeDrawCanvas();
    }
  }, [expanded, inputMode, initializeDrawCanvas]);

  const handleDrawStart = (e) => {
    setIsDrawing(true);
    draw(e);
  };

  const handleDrawEnd = () => {
    setIsDrawing(false);
    updateFromDrawing();
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const canvas = drawCanvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.shadowColor = 'white';
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;
  };

  const updateFromDrawing = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const floatArray = preprocessImageTo28x28(canvas);
    setInputArray(floatArray);
  };

  const clearDrawing = () => {
    initializeDrawCanvas();
    setInputArray(null);
  };

  const handleRunVAE = async () => {
    if (!inputArray) return;
    setStatus('loading');
    setErrorMsg(null);

    try {
      const response = await api.encode(inputArray, beta);
      setResult(response);
      setStatus('success');
    } catch (err) {
      console.error(err);
      setStatus('error');
      setErrorMsg("Failed to encode image: " + err.message);
    }
  };

  useEffect(() => {
    if (status === 'success' && result) {
      if (processedCanvasRef.current && inputArray) {
        renderImageToCanvas(processedCanvasRef.current, inputArray, 3);
      }
      if (reconCanvasRef.current && result.reconstructed) {
        renderImageToCanvas(reconCanvasRef.current, result.reconstructed, 3);
      }
      if (miniScatterCanvasRef.current && scatterData) {
        const scatterCtx = miniScatterCanvasRef.current.getContext('2d');
        const cW = miniScatterCanvasRef.current.width;
        const cH = miniScatterCanvasRef.current.height;
        
        scatterCtx.clearRect(0, 0, cW, cH);
        
        const colors = [
          '#00D4FF', '#F59E0B', '#10B981', '#EF4444', '#8B5CF6', 
          '#14B8A6', '#EC4899', '#64748B', '#EAB308', '#0EA5E9'
        ];

        scatterData.forEach(pt => {
           const sx = ((pt.x + 4) / 8) * cW;
           const sy = ((pt.y + 4) / 8) * cH;
           
           scatterCtx.fillStyle = colors[pt.label % 10];
           scatterCtx.globalAlpha = 0.5;
           scatterCtx.beginPath();
           scatterCtx.arc(sx, sy, 1.5, 0, 2*Math.PI);
           scatterCtx.fill();
        });

        const [zx, zy] = result.z;
        const tsx = ((zx + 4) / 8) * cW;
        const tsy = ((zy + 4) / 8) * cH;
        scatterCtx.globalAlpha = 1;
        scatterCtx.fillStyle = 'white';
        scatterCtx.shadowColor = '#00D4FF';
        scatterCtx.shadowBlur = 10;
        scatterCtx.beginPath();
        scatterCtx.arc(tsx, tsy, 4, 0, 2*Math.PI);
        scatterCtx.fill();
        scatterCtx.strokeStyle = '#00D4FF';
        scatterCtx.lineWidth = 2;
        scatterCtx.stroke();
      }
    }
  }, [status, result, inputArray, scatterData]);

  const getLatentInsight = () => {
    if (!result || !result.z || !scatterData) return null;
    const [zx, zy] = result.z;
    const clusters = {};
    for (let label = 0; label <= 9; label++) {
      const points = scatterData.filter(p => p.label === label);
      if(!points.length) continue;
      const meanX = points.reduce((s, p) => s + p.x, 0) / points.length;
      const meanY = points.reduce((s, p) => s + p.y, 0) / points.length;
      clusters[label] = { x: meanX, y: meanY };
    }
    let closestDigit = -1;
    let minDistance = Infinity;
    for (let label = 0; label <= 9; label++) {
      if(!clusters[label]) continue;
      const c = clusters[label];
      const dist = Math.hypot(c.x - zx, c.y - zy);
      if (dist < minDistance) {
        minDistance = dist;
        closestDigit = label;
      }
    }

    if (minDistance > 2.5) {
      return `Vector landed in unexplored territory (anomaly score high). Reconstruction may exhibit unexpected artifacts or blend multiple clusters.`;
    } else {
      return `Vector projection is most proximate to digit manifold [${closestDigit}].`;
    }
  };

  return (
    <div id="try-it-yourself" className="pointer-events-auto bg-[var(--bg-secondary)] border-l border-t border-[var(--border-subtle)] shadow-[0_-10px_40px_rgba(0,0,0,0.8)] rounded-tl-xl w-[900px] max-w-[100vw] text-white">
      
      <button 
        onClick={() => {
          setExpanded(!expanded);
          if(!expanded) { localStorage.setItem('openTryItYourself', 'true'); }
          else { localStorage.removeItem('openTryItYourself'); }
        }}
        className="w-full py-3 text-center text-[var(--accent-cyan)] bg-[#0A0F16] hover:bg-[rgba(0,212,255,0.05)] transition-colors font-['Space_Grotesk'] font-bold text-[12px] uppercase tracking-[0.2em] flex items-center justify-center gap-3 border-b border-white/5 rounded-tl-xl relative shadow-inner overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[var(--accent-cyan)] to-transparent opacity-50" />
        {expanded ? "▼ DEACTIVATE MANUAL OVERRIDE" : "▶ ACTIVATE MANUAL UPLOAD SUBSYSTEM"}
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden bg-[var(--bg-primary)]"
          >
            <div className="p-6 flex gap-6">
              
              {/* STEP 1: Input */}
              <div className="flex-1 flex flex-col bg-[#0A0F16] rounded-lg border border-[var(--border-subtle)] shadow-inner">
                <div className="bg-[rgba(0,212,255,0.05)] border-b border-white/5 py-2 px-4 font-['Space_Grotesk'] font-bold text-white text-[11px] uppercase tracking-widest flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-[var(--accent-cyan)] rounded-full animate-pulse shadow-[0_0_8px_rgba(0,212,255,0.8)]"/>
                  1. Input Layer
                </div>
                
                <div className="flex border-b border-white/5">
                  <button onClick={() => setInputMode('upload')} className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-wider transition-all ${inputMode==='upload' ? 'bg-[rgba(0,212,255,0.1)] text-[var(--accent-cyan)] border-b border-[var(--accent-cyan)]' : 'text-[var(--text-dim)] hover:text-white hover:bg-white/5'}`}>Upload Image</button>
                  <button onClick={() => setInputMode('draw')} className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-wider transition-all ${inputMode==='draw' ? 'bg-[rgba(0,212,255,0.1)] text-[var(--accent-cyan)] border-b border-[var(--accent-cyan)]' : 'text-[var(--text-dim)] hover:text-white hover:bg-white/5'}`}>Draw Canvas</button>
                </div>

                <div className="p-4 flex-1 flex flex-col items-center justify-center bg-transparent">
                  {inputMode === 'upload' ? (
                    <div 
                      className="w-full h-32 border border-dashed border-white/20 bg-white/5 rounded shadow-inner flex flex-col items-center justify-center cursor-pointer hover:bg-white/10 transition-colors relative overflow-hidden group"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={handleFileDrop}
                      onClick={() => fileInputRef.current.click()}
                    >
                      <input type="file" ref={fileInputRef} className="hidden" accept="image/png,image/jpeg,image/jpg" onChange={handleFileDrop} />
                      
                      {previewSrc ? (
                        <img src={previewSrc} alt="Preview" className="h-full object-contain filter grayscale invert" />
                      ) : (
                        <div className="text-[10px] font-['Space_Grotesk'] text-[var(--text-dim)] text-center uppercase tracking-widest group-hover:text-white transition-colors">
                          <svg className="w-6 h-6 mx-auto mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path></svg>
                          Drag & Drop or Click<br/>to load target
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3">
                      <div className="p-1 rounded bg-white/5 border border-white/10 shadow-inner">
                         <canvas 
                           ref={drawCanvasRef} 
                           width="112" height="112" 
                           onMouseDown={handleDrawStart}
                           onMouseMove={draw}
                           onMouseUp={handleDrawEnd}
                           onMouseOut={handleDrawEnd}
                           className="bg-[#0A0F16] rounded cursor-crosshair touch-none"
                         />
                      </div>
                      <button onClick={clearDrawing} className="text-[9px] font-['JetBrains_Mono'] border border-rose-500/30 hover:border-rose-500 hover:bg-rose-500/20 text-rose-400 px-3 py-1 rounded uppercase tracking-wider transition-all">
                        Flush Buffer
                      </button>
                    </div>
                  )}
                  {inputArray && <div className="mt-3 text-[9px] font-['JetBrains_Mono'] text-[var(--accent-green)]">✓ 28x28 Float32 buffered</div>}
                </div>
              </div>

              {/* Action Button Connector */}
              <div className="flex items-center justify-center flex-shrink-0">
                <button
                  disabled={!inputArray || status === 'loading'}
                  onClick={handleRunVAE}
                  className={`relative overflow-hidden px-8 py-3 rounded-lg font-['Space_Grotesk'] font-bold uppercase tracking-widest text-[10px] transition-all flex items-center justify-center gap-2 group
                    ${(!inputArray || status === 'loading') ? 'bg-white/5 text-white/20 border border-white/10 cursor-not-allowed' : 'bg-[rgba(139,92,246,0.1)] text-[var(--accent-violet)] border border-[var(--accent-violet)] hover:bg-[var(--accent-violet)] hover:text-white shadow-[0_0_15px_rgba(139,92,246,0.3)] hover:shadow-[0_0_25px_rgba(139,92,246,0.6)]'}`}
                >
                  {status === 'loading' ? (
                     <><span className="w-3 h-3 border border-[var(--accent-violet)] border-t-transparent rounded-full animate-spin"></span> Processing</>
                  ) : (
                    <>Run Inference <span className="group-hover:translate-x-1 transition-transform">→</span></>
                  )}
                </button>
              </div>

              {/* STEP 2: Processing & Output */}
              <div className="flex-1 flex flex-col bg-[#0A0F16] rounded-lg border border-[var(--border-subtle)] shadow-inner">
                <div className="bg-[rgba(139,92,246,0.05)] border-b border-white/5 py-2 px-4 font-['Space_Grotesk'] font-bold text-white text-[11px] uppercase tracking-widest flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-[var(--accent-violet)] rounded-full animate-pulse shadow-[0_0_8px_rgba(139,92,246,0.8)]"/>
                  2. Analysis Matrix
                </div>
                
                <div className="p-4 flex-1 flex flex-col justify-center relative">
                  {status === 'idle' && (
                     <div className="text-center font-['JetBrains_Mono'] text-[9px] text-[var(--text-dim)] uppercase tracking-wider">Awaiting Execution...</div>
                  )}

                  {status === 'loading' && (
                     <div className="flex flex-col items-center justify-center text-[var(--accent-violet)] gap-2">
                        <div className="w-8 h-8 border-2 border-current border-t-transparent rounded-full animate-spin mb-1"></div>
                        <div className="font-['JetBrains_Mono'] text-[9px] animate-pulse">Computing Latent Projections</div>
                     </div>
                  )}

                  {status === 'error' && (
                     <div className="text-rose-400 text-center font-['JetBrains_Mono'] text-[9px] px-4">
                        [ERROR] {errorMsg}
                        <button onClick={handleRunVAE} className="mt-2 block mx-auto underline text-white">RETRY</button>
                     </div>
                  )}

                  {status === 'success' && result && (
                    <motion.div initial={{opacity:0, scale:0.95}} animate={{opacity:1, scale:1}} className="flex justify-between items-center gap-6 h-full">
                      
                      {/* VAE Flow visualization */}
                      <div className="flex-1 flex items-center justify-center gap-3 bg-white/5 border border-white/10 rounded-md p-3 h-full shadow-inner">
                         <div className="flex flex-col items-center gap-1.5">
                            <span className="text-[8px] font-['Space_Grotesk'] text-[var(--text-dim)] uppercase">Input</span>
                            <canvas ref={processedCanvasRef} className="rounded ring-1 ring-white/20" style={{width: 56, height: 56}}/>
                         </div>
                         <div className="text-[10px] text-white/30">→</div>
                         <div className="flex flex-col items-center flex-1">
                            <div className="w-full bg-[#0C121A] border border-[var(--border-subtle)] text-[8px] font-['JetBrains_Mono'] py-1 text-center rounded hidden md:block text-[var(--accent-violet)] shadow-[inset_0_0_8px_rgba(139,92,246,0.1)]">ENCODER</div>
                            <div className="flex flex-col w-full my-1.5 gap-1">
                               <div className="flex justify-between text-[8px] font-['JetBrains_Mono'] bg-[#0C121A] px-1.5 py-0.5 rounded border border-[var(--border-subtle)]">
                                  <span className="text-[var(--text-dim)]">μ</span><span className="text-[var(--accent-cyan)]">{result.mu[0].toFixed(1)}, {result.mu[1].toFixed(1)}</span>
                               </div>
                               <div className="flex justify-between text-[8px] font-['JetBrains_Mono'] bg-[#0C121A] px-1.5 py-0.5 rounded border border-[var(--border-subtle)]">
                                  <span className="text-[var(--text-dim)]">z</span><span className="text-[var(--accent-green)]">{result.z[0].toFixed(1)}, {result.z[1].toFixed(1)}</span>
                               </div>
                            </div>
                            <div className="w-full bg-[#0C121A] border border-[var(--border-subtle)] text-[8px] font-['JetBrains_Mono'] py-1 text-center rounded hidden md:block text-[var(--accent-cyan)] shadow-[inset_0_0_8px_rgba(0,212,255,0.1)]">DECODER</div>
                         </div>
                         <div className="text-[10px] text-white/30">→</div>
                         <div className="flex flex-col items-center gap-1.5">
                            <span className="text-[8px] font-['Space_Grotesk'] text-[var(--accent-cyan)] uppercase">Output</span>
                            <canvas ref={reconCanvasRef} className="rounded ring-1 ring-[var(--accent-cyan)] shadow-[0_0_10px_rgba(0,212,255,0.4)]" style={{width: 56, height: 56}}/>
                         </div>
                      </div>

                      {/* Map & Insight */}
                      <div className="w-[200px] flex gap-3 text-left">
                         <div className="w-[60px] h-[60px] rounded bg-[#0C121A] border border-[var(--border-subtle)] relative flex-shrink-0">
                            <canvas ref={miniScatterCanvasRef} width="60" height="60" className="w-full h-full rounded opacity-80" />
                         </div>
                         <div className="flex flex-col justify-center gap-1">
                             <div className="text-[8px] font-['JetBrains_Mono'] text-[var(--text-dim)] uppercase tracking-wider">Latent Mapping</div>
                             <p className="text-[8px] leading-relaxed text-[var(--text-secondary)] font-['Inter']">
                               {getLatentInsight()}
                             </p>
                             <div className="text-[8px] font-['JetBrains_Mono'] font-bold mt-1 uppercase text-[#F43F5E]">
                                Anomaly: {result.anomaly_score.toFixed(1)} 
                             </div>
                         </div>
                      </div>

                    </motion.div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
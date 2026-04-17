import { motion, AnimatePresence } from 'framer-motion';

const NODES = [
  { id: 'input',   label: 'Input',   desc: '(28×28)',      color: 'bg-zinc-800 text-zinc-300' },
  { id: 'encoder', label: 'Encoder', desc: 'Conv2D→FC',    color: 'bg-blue-900 border border-blue-500 text-blue-200' },
  { id: 'params',  label: 'μ, logσ²', desc: 'Params',       color: 'bg-indigo-900 border border-indigo-500 text-indigo-200' },
  { id: 'latent',  label: 'z',       desc: 'Latent',       color: 'bg-cyan-900 border border-cyan-500 text-cyan-200' },
  { id: 'decoder', label: 'Decoder', desc: 'FC→ConvT',     color: 'bg-emerald-900 border border-emerald-500 text-emerald-200' },
  { id: 'output',  label: 'Output',  desc: 'x̂ (28×28)',     color: 'bg-zinc-800 text-zinc-300' },
];

export default function VAEArchitectureDiagram({ sample, activeNode, onNodeClick }) {
  return (
    <div className="h-full flex flex-col glass-card border border-zinc-800 relative overflow-hidden">
      
      {/* Decorative background gradients */}
      <div className="absolute top-[-50%] left-[-10%] w-64 h-64 bg-blue-500/10 blur-[80px] pointer-events-none" />
      <div className="absolute bottom-[-50%] right-[-10%] w-64 h-64 bg-cyan-500/10 blur-[80px] pointer-events-none" />

      <div className="p-3 border-b border-zinc-800 bg-zinc-900/50 z-10">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <span className="text-blue-400">🏗️</span> VAE Architecture
        </h2>
      </div>

      <div className="flex-1 flex flex-col justify-center p-4 z-10 relative bg-zinc-950">
        {/* Architecture Flow */}
        <div className="flex items-center justify-between relative w-full px-2">
          
          {/* Connection Lines (Background) */}
          <div className="absolute top-1/2 left-8 right-8 h-[2px] bg-zinc-800 -z-10 -translate-y-1/2" />
          
          {/* Activated Connection Line Segment */}
          {sample && (
            <motion.div 
              className="absolute top-1/2 left-8 h-[2px] bg-gradient-to-r from-blue-500 via-cyan-500 to-emerald-500 -z-10 -translate-y-1/2"
              initial={{ width: '0%' }}
              animate={{ width: 'calc(100% - 64px)' }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          )}

          {/* Reparameterization Formula Math */}
          <div className="absolute top-2 left-1/2 -translate-x-1/2 text-[9px] font-bold mono text-zinc-500 bg-zinc-950 px-2 tracking-widest hidden md:block">
            z = μ + ε·σ
          </div>

          {NODES.map((node, i) => {
            const isActive = activeNode === node.id;
            const highlight = sample && !isActive;

            return (
              <div key={node.id} className="relative z-10">
                <motion.button
                  onClick={() => onNodeClick && onNodeClick(isActive ? null : node.id)}
                  whileHover={{ scale: 1.05 }}
                  className={`flex flex-col items-center justify-center p-2 rounded-lg transition-all shadow-md group ${node.color} ${
                    isActive ? 'ring-2 ring-white scale-110 shadow-lg shadow-white/10 z-20' : 
                    highlight ? 'saturate-150' : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{ width: 44, height: 44 }}
                >
                  <span className="text-xs font-black leading-none">{node.label}</span>
                  <span className="text-[8px] opacity-70 mt-0.5 leading-none font-medium">{node.desc}</span>
                </motion.button>
              </div>
            );
          })}
        </div>

        {/* Details Panel */}
        <div className="mt-8">
          <AnimatePresence mode="wait">
            {!activeNode ? (
              <motion.div key="empty"
                initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="text-xs text-zinc-500 text-center bg-zinc-900 border border-zinc-800 p-4 rounded-lg border-dashed">
                Click a node to inspect architecture details
              </motion.div>
            ) : (
              <motion.div key={activeNode}
                initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="bg-zinc-900 border border-zinc-700 p-4 rounded-lg shadow-xl relative overflow-hidden"
              >
                {/* Node info content */}
                {activeNode === 'encoder' && (
                  <div>
                    <h4 className="text-xs font-bold text-blue-400 uppercase tracking-widest mb-2 border-b border-zinc-800 pb-1">Encoder Network</h4>
                    <p className="text-xs text-zinc-300 leading-relaxed">Compresses high-dimensional input into latent parameters. Uses convolutional layers to extract features.</p>
                    <div className="mt-3 p-2 bg-zinc-950 rounded border border-zinc-800 text-[10px] font-mono text-zinc-500">Conv2D(32) → ReLU → Conv2D(64) → Flatten → Dense</div>
                  </div>
                )}
                {activeNode === 'params' && (
                  <div>
                    <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-2 border-b border-zinc-800 pb-1">Latent Parameters</h4>
                    <p className="text-xs text-zinc-300 leading-relaxed">The encoder outputs <span className="text-indigo-300 font-bold">μ</span> (mean) and <span className="text-indigo-300 font-bold">log(σ²)</span> (log-variance) defining a Gaussian distribution for each sample.</p>
                  </div>
                )}
                {activeNode === 'latent' && (
                  <div>
                    <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-widest mb-2 border-b border-zinc-800 pb-1">Latent Space (z)</h4>
                    <p className="text-xs text-zinc-300 leading-relaxed">Continuous <span className="text-cyan-300 font-bold text-[10px]">z = μ + ε·σ</span> sampled space. Forces similar inputs to cluster together natively.</p>
                  </div>
                )}
                {activeNode === 'decoder' && (
                  <div>
                    <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-2 border-b border-zinc-800 pb-1">Decoder Network</h4>
                    <p className="text-xs text-zinc-300 leading-relaxed">Reconstructs images from latent samples <span className="text-emerald-300 font-bold text-[10px]">p(x|z)</span>. Learns to generate spatial structure.</p>
                    <div className="mt-3 p-2 bg-zinc-950 rounded border border-zinc-800 text-[10px] font-mono text-zinc-500">Dense → Reshape → ConvTranspose2D → Sigmoid</div>
                  </div>
                )}
                {(activeNode === 'input' || activeNode === 'output') && (
                  <div>
                    <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-widest mb-2 border-b border-zinc-800 pb-1">{activeNode} Data</h4>
                    <p className="text-xs text-zinc-400 leading-relaxed">Normalized image shape: 1 × 28 × 28 pixels (normalized to [0,1]).</p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

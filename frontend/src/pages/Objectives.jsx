import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const OBJECTIVES = [
  {
    id: 1,
    title: 'Understand VAE Architecture',
    desc: 'Learn how encoder, latent space, and decoder work together as a generative model.',
    icon: '🏗️',
    colorClass: 'text-blue-400',
    bgClass: 'bg-blue-500/10',
    borderClass: 'border-blue-500/20',
    details: [
      'Convolutional encoder maps 28×28 images to μ and log(σ²)',
      'Reparameterization trick enables differentiable sampling',
      'Transposed convolutional decoder reconstructs images from latent vectors',
    ]
  },
  {
    id: 2,
    title: 'Explore Latent Space Structure',
    desc: 'Visualize how VAEs learn continuous, structured representations.',
    icon: '🌌',
    colorClass: 'text-cyan-400',
    bgClass: 'bg-cyan-500/10',
    borderClass: 'border-cyan-500/20',
    details: [
      'Points cluster by semantic similarity in 2D latent projections',
      'Click to decode any point — see VAE hallucinated output',
      'Smooth interpolation paths produce coherent morphing',
    ]
  },
  {
    id: 3,
    title: 'Analyze Training Dynamics',
    desc: 'Watch the model learn by replaying training epoch-by-epoch.',
    icon: '📈',
    colorClass: 'text-indigo-400',
    bgClass: 'bg-indigo-500/10',
    borderClass: 'border-indigo-500/20',
    details: [
      'Observe reconstruction loss and KL divergence over time',
      'Watch the latent space evolve from random noise to organized clusters',
      'Understand the role of β in the loss function',
    ]
  },
  {
    id: 4,
    title: 'Investigate Disentanglement',
    desc: 'Use β-VAE to learn independent latent factors of variation.',
    icon: '🧬',
    colorClass: 'text-emerald-400',
    bgClass: 'bg-emerald-500/10',
    borderClass: 'border-emerald-500/20',
    details: [
      'Higher β forces statistically independent latent dimensions',
      'Each slider controls one visual attribute (shape, size, position)',
      'Trade-off: more disentanglement = blurrier reconstructions',
    ]
  },
  {
    id: 5,
    title: 'Apply Anomaly Detection',
    desc: 'Use reconstruction error as a signal for out-of-distribution data.',
    icon: '🚨',
    colorClass: 'text-red-400',
    bgClass: 'bg-red-500/10',
    borderClass: 'border-red-500/20',
    details: [
      'High reconstruction loss indicates unfamiliar input patterns',
      'Draw custom digits to test the anomaly detection boundary',
      'Visualize per-pixel error heatmaps',
    ]
  },
];

export default function Objectives() {
  const [expanded, setExpanded] = useState(null);

  return (
    <div className="h-full overflow-y-auto custom-scrollbar p-6">
      <motion.div
        className="max-w-4xl mx-auto py-12"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        {/* Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-6 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-bold tracking-widest uppercase shadow-[0_0_15px_rgba(99,102,241,0.1)]">
            📋 LEARNING OBJECTIVES
          </div>
          <h1 className="text-4xl md:text-5xl font-black mb-4">
            <span className="gradient-text">What You Will Master</span>
          </h1>
          <p className="text-zinc-400 text-sm max-w-lg mx-auto leading-relaxed">
            Each objective builds on the previous. Complete all five to earn your certificate.
          </p>
        </div>

        {/* Progress */}
        <div className="mb-12 flex items-center gap-6">
          <div className="h-1.5 flex-1 bg-zinc-800 rounded-full overflow-hidden shadow-inner relative">
            <motion.div 
              className="absolute top-0 left-0 bottom-0 bg-blue-500 w-full opacity-30" 
            />
          </div>
          <span className="text-sm text-zinc-500 font-bold mono bg-zinc-900 border border-zinc-800 px-3 py-1 rounded-full">
            0 / {OBJECTIVES.length}
          </span>
        </div>

        {/* Objectives */}
        <div className="space-y-4">
          {OBJECTIVES.map((obj, i) => {
            const isExpanded = expanded === i;
            return (
              <motion.div
                key={obj.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 }}
                className={`glass-card cursor-pointer group transition-all duration-300 ${isExpanded ? 'border-zinc-600' : 'hover:border-zinc-700 hover:-translate-y-0.5'}`}
                onClick={() => setExpanded(isExpanded ? null : i)}
              >
                <div className="p-6">
                  <div className="flex items-center gap-6">
                    <div className={`w-14 h-14 rounded-xl flex items-center justify-center text-2xl flex-shrink-0 ${obj.bgClass} ${obj.borderClass} border`}>
                      {obj.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1.5">
                        <span className={`text-[10px] font-black mono px-2 py-0.5 rounded-full ${obj.bgClass} ${obj.colorClass}`}>
                          {String(obj.id).padStart(2, '0')}
                        </span>
                        <h3 className="text-base font-bold text-zinc-100">{obj.title}</h3>
                      </div>
                      <p className="text-sm text-zinc-400 group-hover:text-zinc-300 transition-colors">{obj.desc}</p>
                    </div>
                    <motion.div
                      animate={{ rotate: isExpanded ? 180 : 0 }}
                      className="text-zinc-500 group-hover:text-zinc-300 w-8 h-8 flex items-center justify-center rounded-full bg-zinc-800/50"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m6 9 6 6 6-6"/>
                      </svg>
                    </motion.div>
                  </div>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0, marginTop: 0 }}
                        animate={{ opacity: 1, height: 'auto', marginTop: 24 }}
                        exit={{ opacity: 0, height: 0, marginTop: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="pt-6 border-t border-zinc-800 pl-20">
                          <ul className="space-y-3">
                            {obj.details.map((d, j) => (
                              <li key={j} className="flex items-start gap-3 text-sm text-zinc-400">
                                <span className={`mt-1 text-xs ${obj.colorClass}`}>▸</span>
                                <span className="leading-relaxed">{d}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}

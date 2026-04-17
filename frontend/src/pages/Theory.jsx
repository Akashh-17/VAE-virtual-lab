import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const TABS = [
  { id: 'basics',      label: 'Autoencoder Basics' },
  { id: 'ae_to_vae',  label: 'From AE to VAE' },
  { id: 'reparam',    label: 'Reparameterization' },
  { id: 'elbo',       label: 'ELBO Loss' },
  { id: 'latent',     label: 'Latent Space' },
  { id: 'apps',       label: 'Applications' },
];

// ── Tab content components ────────────────────────────────────────────────────

function FormulaBox({ label, formula }) {
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 my-4">
      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">{label}</div>
      <div className="mono text-sm font-semibold text-slate-800">{formula}</div>
    </div>
  );
}

function Basics() {
  return (
    <div className="space-y-6">
      <p className="text-slate-600 leading-relaxed">
        An <strong>autoencoder</strong> is a neural network that learns to compress data into a compact
        representation and then reconstruct it. It consists of two parts:
        an <em>encoder</em> that compresses, and a <em>decoder</em> that expands.
      </p>
      {/* Diagram */}
      <div className="card p-6">
        <div className="flex items-center justify-center gap-2 flex-wrap text-sm font-semibold">
          {[
            { label: 'Input x', bg: '#EFF6FF', color: '#2563EB', border: '#BFDBFE' },
            { label: '→', bg: 'transparent', color: '#94A3B8', border: 'transparent' },
            { label: 'Encoder', bg: '#F5F3FF', color: '#7C3AED', border: '#DDD6FE' },
            { label: '→', bg: 'transparent', color: '#94A3B8', border: 'transparent' },
            { label: 'Bottleneck z', bg: '#ECFDF5', color: '#059669', border: '#A7F3D0' },
            { label: '→', bg: 'transparent', color: '#94A3B8', border: 'transparent' },
            { label: 'Decoder', bg: '#F5F3FF', color: '#7C3AED', border: '#DDD6FE' },
            { label: '→', bg: 'transparent', color: '#94A3B8', border: 'transparent' },
            { label: 'Output x̂', bg: '#EFF6FF', color: '#2563EB', border: '#BFDBFE' },
          ].map((n, i) => n.border === 'transparent' ? (
            <span key={i} className="text-slate-300 text-lg">{n.label}</span>
          ) : (
            <span key={i} className="px-3 py-1.5 rounded-lg border text-xs"
              style={{ background: n.bg, color: n.color, borderColor: n.border }}>{n.label}</span>
          ))}
        </div>
        <p className="text-xs text-slate-400 text-center mt-4">
          The bottleneck forces the network to learn an efficient compressed representation
        </p>
      </div>
      <p className="text-slate-600 leading-relaxed">
        During training, the network minimizes the reconstruction error between the input <strong>x</strong> and
        the output <strong>x̂</strong>. The bottleneck forces it to learn only the most important features.
      </p>
    </div>
  );
}

function AeToVae() {
  return (
    <div className="space-y-6">
      <p className="text-slate-600 leading-relaxed">
        The key difference between an AE and a VAE is what the encoder outputs.
        A regular autoencoder encodes to a <strong>single fixed point</strong> in latent space.
        A VAE encodes to a <strong>probability distribution</strong> — mean μ and variance σ.
      </p>
      <div className="grid grid-cols-2 gap-4">
        <div className="card p-4 border-l-4 border-l-slate-300">
          <div className="text-xs font-bold text-slate-500 uppercase mb-3">Regular Autoencoder</div>
          <div className="flex items-center gap-2 text-sm">
            <span className="px-2 py-1 bg-slate-100 rounded text-slate-700 mono">x</span>
            <span className="text-slate-400">→</span>
            <span className="px-2 py-1 bg-slate-100 rounded text-slate-700 mono">Enc</span>
            <span className="text-slate-400">→</span>
            <span className="px-2 py-1 bg-red-100 rounded text-red-700 mono font-bold">z (point)</span>
          </div>
          <p className="text-xs text-slate-400 mt-3 leading-relaxed">
            Produces a single point. Sampling between points may give garbage outputs.
          </p>
        </div>
        <div className="card p-4 border-l-4 border-l-blue-500">
          <div className="text-xs font-bold text-blue-600 uppercase mb-3">Variational Autoencoder</div>
          <div className="flex items-center gap-2 text-sm flex-wrap">
            <span className="px-2 py-1 bg-blue-50 rounded text-blue-700 mono">x</span>
            <span className="text-slate-400">→</span>
            <span className="px-2 py-1 bg-blue-50 rounded text-blue-700 mono">Enc</span>
            <span className="text-slate-400">→</span>
            <span className="px-2 py-1 bg-green-100 rounded text-green-700 mono font-bold">μ, σ</span>
          </div>
          <p className="text-xs text-slate-400 mt-3 leading-relaxed">
            Produces a distribution. The latent space is smooth and interpolatable.
          </p>
        </div>
      </div>
      <FormulaBox label="VAE Posterior" formula="q_φ(z|x) = N(z ; μ_φ(x), σ²_φ(x)·I)" />
      <p className="text-slate-600 leading-relaxed">
        By encoding to a distribution, the VAE creates a <em>continuous</em> latent space where every region
        decodes to a meaningful output, enabling generalization and interpolation.
      </p>
    </div>
  );
}

function Reparam() {
  const [samples, setSamples] = useState(() => newSamples());

  function newSamples() {
    const mu = [0.8, -0.5];
    const sigma = [0.4, 0.6];
    return Array.from({ length: 6 }, () => {
      const eps = [
        parseFloat((Math.random() * 2 - 1).toFixed(3)),
        parseFloat((Math.random() * 2 - 1).toFixed(3)),
      ];
      const z = [
        parseFloat((mu[0] + eps[0] * sigma[0]).toFixed(3)),
        parseFloat((mu[1] + eps[1] * sigma[1]).toFixed(3)),
      ];
      return { eps, z };
    });
  }

  const mu = [0.8, -0.5];
  const sigma = [0.4, 0.6];

  return (
    <div className="space-y-6">
      <p className="text-slate-600 leading-relaxed">
        To train a VAE, we need gradients to flow through the sampling step <strong>z ~ N(μ, σ²)</strong>.
        But sampling is non-differentiable — you can't backpropagate through a random draw.
      </p>
      <p className="text-slate-600 leading-relaxed">
        The <strong>reparameterization trick</strong> solves this by separating randomness from the learnable parameters:
      </p>
      <FormulaBox label="Reparameterization Trick" formula="z = μ + ε · σ,   where ε ~ N(0, 1)" />
      <p className="text-slate-600 leading-relaxed">
        Now ε carries all the randomness, and gradients can flow through μ and σ unobstructed.
      </p>

      {/* Interactive demo */}
      <div className="card p-5 border-blue-100 border">
        <div className="flex items-center justify-between mb-4">
          <div className="text-sm font-bold text-slate-700">Live Sampling Demo</div>
          <button onClick={() => setSamples(newSamples())} className="btn-primary text-xs px-3 py-1.5">
            Sample Again
          </button>
        </div>
        <div className="grid grid-cols-3 gap-3 mb-4 text-xs">
          <div className="bg-violet-50 rounded-lg p-3 border border-violet-100">
            <div className="text-violet-600 font-bold mb-1">μ (learned)</div>
            <div className="mono font-bold">[{mu.join(', ')}]</div>
          </div>
          <div className="bg-green-50 rounded-lg p-3 border border-green-100">
            <div className="text-green-600 font-bold mb-1">σ (learned)</div>
            <div className="mono font-bold">[{sigma.join(', ')}]</div>
          </div>
          <div className="bg-amber-50 rounded-lg p-3 border border-amber-100">
            <div className="text-amber-600 font-bold mb-1">ε ~ N(0,1)</div>
            <div className="mono font-bold text-amber-700">random each time</div>
          </div>
        </div>
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">z = μ + ε · σ</div>
        <div className="grid grid-cols-3 gap-2">
          {samples.map((s, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.04 }}
              className="bg-slate-50 rounded p-2 text-[10px] mono border border-slate-100"
            >
              <div className="text-slate-400">ε = [{s.eps.join(', ')}]</div>
              <div className="text-blue-700 font-bold">z = [{s.z.join(', ')}]</div>
            </motion.div>
          ))}
        </div>
        <p className="text-xs text-slate-400 mt-3">
          Each click samples 6 new ε values. Notice z varies but always clusters near μ.
          Gradients flow through the formula to μ and σ.
        </p>
      </div>
    </div>
  );
}

function Elbo() {
  return (
    <div className="space-y-6">
      <p className="text-slate-600 leading-relaxed">
        VAEs are trained by maximizing the <strong>Evidence Lower Bound (ELBO)</strong>, which decomposes
        into two competing objectives:
      </p>
      <FormulaBox label="ELBO" formula="ELBO = E[log p(x|z)]  -  KL( q(z|x) || p(z) )" />

      <div className="grid grid-cols-1 gap-4">
        <div className="card p-5 border-l-4 border-l-green-500">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center flex-shrink-0 text-green-600 font-bold text-sm">R</div>
            <div>
              <div className="font-bold text-slate-800 text-sm mb-1">Reconstruction Loss</div>
              <p className="text-sm text-slate-500 mb-3">
                "How accurately did we rebuild the image?"
                Measures the difference between the original input and the VAE's output using Binary Cross-Entropy.
              </p>
              <div className="mono text-xs bg-slate-50 rounded p-2 border border-slate-100 text-slate-700">
                L_recon = -Σ [ x·log(x̂) + (1-x)·log(1-x̂) ]
              </div>
            </div>
          </div>
        </div>

        <div className="card p-5 border-l-4 border-l-violet-500">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-violet-50 flex items-center justify-center flex-shrink-0 text-violet-600 font-bold text-sm">K</div>
            <div>
              <div className="font-bold text-slate-800 text-sm mb-1">KL Divergence</div>
              <p className="text-sm text-slate-500 mb-3">
                "How close is our latent distribution to N(0,1)?"
                Regularizes the encoder to prevent it from cheating by mapping each input to a totally unique region.
              </p>
              <div className="mono text-xs bg-slate-50 rounded p-2 border border-slate-100 text-slate-700">
                L_KL = -0.5 · Σ(1 + log σ² - μ² - σ²)
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card p-4 bg-blue-50 border-blue-100">
        <div className="text-sm font-bold text-blue-700 mb-2">Total Loss</div>
        <div className="mono text-sm text-blue-800">L = L_recon  +  β · L_KL</div>
        <p className="text-xs text-slate-500 mt-2">
          β controls the reconstruction–regularization tradeoff. Higher β → better latent structure, blurrier images.
        </p>
      </div>
    </div>
  );
}

function LatentTab() {
  return (
    <div className="space-y-6">
      <p className="text-slate-600 leading-relaxed">
        The <strong>latent space</strong> is the core of a VAE. It is a low-dimensional representation
        where each point decodes to a plausible output. With 2D latent space, we can visualize and navigate it directly.
      </p>
      <div className="grid grid-cols-2 gap-4">
        {[
          { title: 'Continuity', desc: 'Points near each other in latent space decode to similar outputs — no gaps or undefined regions.', icon: '〜' },
          { title: 'Clustering', desc: 'Similar inputs (same digit class) map to nearby latent regions, forming visible clusters.', icon: '◉' },
          { title: 'Interpolation', desc: 'Moving in a straight line between two latent points produces a smooth morphing sequence.', icon: '↔' },
          { title: 'Generation', desc: 'Sampling a random z from N(0,1) and decoding it produces a new, plausible image.', icon: '✦' },
        ].map((item, i) => (
          <div key={i} className="card p-4">
            <div className="text-2xl mb-2">{item.icon}</div>
            <div className="font-bold text-slate-800 text-sm mb-1">{item.title}</div>
            <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>
      <div className="card p-4 bg-slate-50">
        <p className="text-sm text-slate-600 leading-relaxed">
          In the <strong>Simulation</strong> tab, you can watch the latent space self-organize in real time
          as training progresses — digit clusters gradually separate from a random distribution into 10 distinct regions.
        </p>
      </div>
    </div>
  );
}

function Applications() {
  const apps = [
    { title: 'Image Generation', icon: '🎨', color: '#2563EB',
      desc: 'Sample z ~ N(0,1) and decode to create new images that look like training data.' },
    { title: 'Data Compression', icon: '📦', color: '#7C3AED',
      desc: 'Store only the latent code (2D) instead of the full image (784D) — 400× compression.' },
    { title: 'Anomaly Detection', icon: '🚨', color: '#DC2626',
      desc: 'Out-of-distribution inputs reconstruct poorly. High reconstruction error → anomaly.' },
    { title: 'Latent Interpolation', icon: '🎬', color: '#059669',
      desc: 'Smoothly morph between two images by interpolating their latent representations.' },
    { title: 'Drug Discovery', icon: '💊', color: '#D97706',
      desc: 'VAEs over molecular graphs can generate novel drug candidates in continuous space.' },
    { title: 'Data Augmentation', icon: '🔄', color: '#0284C7',
      desc: 'Generate training examples by sampling near known data points in latent space.' },
  ];
  return (
    <div className="grid grid-cols-2 gap-4">
      {apps.map((app, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.06 }}
          className="card p-5 hover:shadow-md transition-shadow"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center text-lg"
              style={{ background: app.color + '18' }}>
              {app.icon}
            </div>
            <span className="font-bold text-slate-800 text-sm">{app.title}</span>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">{app.desc}</p>
        </motion.div>
      ))}
    </div>
  );
}

const TAB_CONTENT = {
  basics:     <Basics />,
  ae_to_vae:  <AeToVae />,
  reparam:    <Reparam />,
  elbo:       <Elbo />,
  latent:     <LatentTab />,
  apps:       <Applications />,
};

export default function Theory() {
  const [active, setActive] = useState('basics');

  return (
    <div className="h-full flex flex-col bg-slate-50">
      {/* Tab bar */}
      <div className="flex-shrink-0 bg-white border-b border-slate-200 px-6 overflow-x-auto no-scrollbar">
        <div className="flex gap-0">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActive(tab.id)}
              className={`tab-btn whitespace-nowrap ${active === tab.id ? 'active' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="max-w-3xl mx-auto px-6 py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <h2 className="text-xl font-bold text-slate-900 mb-6">
                {TABS.find(t => t.id === active)?.label}
              </h2>
              {TAB_CONTENT[active]}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

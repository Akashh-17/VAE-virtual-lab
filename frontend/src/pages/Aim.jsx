import { motion } from 'framer-motion';

// Animated flow: [Image] → [Encoder] → [z] → [Decoder] → [Image]
function AnimatedFlow() {
  const nodes = ['Image', 'Encoder', 'z ~ N(μ,σ)', 'Decoder', 'Image'];
  const colors = ['#2563EB', '#7C3AED', '#059669', '#7C3AED', '#2563EB'];

  return (
    <div className="flex items-center justify-center gap-0 flex-wrap">
      {nodes.map((node, i) => (
        <div key={i} className="flex items-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.15 }}
            className="relative flex flex-col items-center"
          >
            <div
              className="px-3 py-2 rounded-lg text-white font-semibold text-xs shadow-md whitespace-nowrap"
              style={{ background: colors[i] }}
            >
              {node}
            </div>
          </motion.div>

          {i < nodes.length - 1 && (
            <div className="relative w-10 flex items-center justify-center overflow-hidden mx-0.5">
              <div className="h-0.5 w-full bg-slate-200" />
              {/* Animated dot */}
              <motion.div
                className="absolute w-2 h-2 rounded-full bg-blue-500 shadow"
                animate={{ x: [-18, 18] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: 'linear', delay: i * 0.3 }}
                style={{ top: '50%', translateY: '-50%' }}
              />
              <span className="absolute right-0 text-slate-400 text-sm">›</span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default function Aim() {
  const cards = [
    {
      icon: '🧠',
      title: 'What is a VAE?',
      color: '#2563EB',
      body: 'A Variational Autoencoder is a generative neural network that learns to encode data into a compact probabilistic latent space. Unlike regular autoencoders, VAEs output a distribution (mean μ and variance σ²) not a single point — enabling smooth, continuous representations that can be sampled to generate new data.',
    },
    {
      icon: '🔬',
      title: 'What can you do here?',
      color: '#7C3AED',
      body: null,
      bullets: [
        'Watch a VAE train epoch-by-epoch on MNIST',
        'Explore the 2D latent space interactively',
        'See original vs reconstructed image pairs',
        'Detect anomalies using reconstruction error',
        'Interpolate smoothly between latent points',
        'Take a quiz and download a certificate',
      ],
    },
    {
      icon: '🎓',
      title: 'Who is this for?',
      color: '#059669',
      body: 'Students learning deep learning fundamentals, researchers exploring generative models, and anyone curious about how neural networks learn compressed representations of the world. No prior experience required — every concept is explained interactively.',
    },
  ];

  return (
    <div className="h-full overflow-y-auto custom-scrollbar bg-slate-50">
      <div className="max-w-5xl mx-auto px-6 py-12">

        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-4 rounded-full bg-blue-50 border border-blue-100 text-blue-600 text-xs font-semibold uppercase tracking-widest">
            Virtual Laboratory
          </div>
          <h1 className="text-4xl font-extrabold text-slate-900 mb-3 tracking-tight">
            VAE Lab: Variational Autoencoder<br />Interactive Platform
          </h1>
          <p className="text-lg text-slate-500 max-w-2xl mx-auto leading-relaxed">
            Explore how neural networks learn to compress and generate data
          </p>
        </motion.div>

        {/* Animated architecture flow */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card p-8 mb-12"
        >
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest text-center mb-6">
            VAE Architecture
          </p>
          <AnimatedFlow />
          <p className="text-sm text-slate-500 text-center mt-6 leading-relaxed">
            The encoder compresses an input image into a latent distribution (<strong>μ, σ</strong>).
            A sample <strong>z</strong> is drawn via the reparameterization trick, then the decoder reconstructs the image.
          </p>
        </motion.div>

        {/* Three info cards */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="grid md:grid-cols-3 gap-5"
        >
          {cards.map((card, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 + i * 0.08 }}
              className="card p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-lg"
                  style={{ background: card.color + '18' }}
                >
                  {card.icon}
                </div>
                <h3 className="font-bold text-slate-800 text-sm">{card.title}</h3>
              </div>
              {card.body && (
                <p className="text-sm text-slate-500 leading-relaxed">{card.body}</p>
              )}
              {card.bullets && (
                <ul className="space-y-2">
                  {card.bullets.map((b, j) => (
                    <li key={j} className="flex items-start gap-2 text-sm text-slate-600">
                      <span className="text-blue-500 mt-1 text-xs flex-shrink-0">▸</span>
                      {b}
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          ))}
        </motion.div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-center mt-10"
        >
          <a href="/simulation"
            className="btn-primary px-8 py-3 text-base shadow-lg shadow-blue-600/20 inline-flex items-center gap-2">
            Start Simulation →
          </a>
        </motion.div>
      </div>
    </div>
  );
}

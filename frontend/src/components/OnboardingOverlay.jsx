import { motion, AnimatePresence } from 'framer-motion';

const STEPS = [
  { title: 'Welcome to VAE Lab', icon: '🧪',
    body: 'This interactive virtual laboratory lets you explore Variational Autoencoders hands-on. Train models, visualize latent spaces, and understand generative AI.' },
  { title: 'Choose a Dataset', icon: '📊',
    body: 'Use the dataset dropdown to switch between MNIST digits, Fashion items, Shapes (for disentanglement), and an Anomaly detection set.' },
  { title: 'Explore the Latent Space', icon: '🌌',
    body: 'Click on colored dots to see reconstructions. Click empty space to decode novel images. Toggle the flashlight for live hover decoding.' },
  { title: 'Watch Training Replay', icon: '▶️',
    body: 'Press PLAY to watch the VAE learn epoch-by-epoch. See scattered dots organize into clusters as the model trains.' },
  { title: 'Advanced Mode', icon: '⚗️',
    body: 'Toggle Advanced Mode for disentanglement analysis, anomaly detection with hand-drawn digits, and latent interpolation morphing.' },
];

export function useOnboarding() {
  const key = 'vaelab_onboarding_v3';
  const seen = localStorage.getItem(key);
  const show = !seen;
  const dismiss = () => localStorage.setItem(key, '1');
  return [show, null, dismiss];
}

export default function OnboardingOverlay({ onDismiss }) {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 backdrop-blur-md p-4"
        onClick={onDismiss}
      >
        <motion.div
          initial={{ scale: 0.95, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.95, y: 20 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className="w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-full"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-8 pb-6 text-center relative overflow-hidden bg-gradient-to-br from-blue-900/20 to-purple-900/20 border-b border-zinc-800/50">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-500/10 via-transparent to-transparent pointer-events-none" />
            <div className="text-5xl mb-4 relative z-10">🧪</div>
            <h2 className="text-2xl font-black text-white tracking-tight relative z-10">Welcome to VAE Lab</h2>
            <p className="text-zinc-400 text-sm mt-2 relative z-10">Interactive Virtual Laboratory for Generative AI</p>
          </div>

          {/* Steps */}
          <div className="p-6 space-y-2 overflow-y-auto custom-scrollbar bg-zinc-900/30">
            {STEPS.map((step, i) => (
              <motion.div key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 + i * 0.08 }}
                className="flex items-start gap-4 p-4 rounded-xl hover:bg-zinc-800/50 transition-colors border border-transparent hover:border-zinc-800"
              >
                <div className="w-10 h-10 rounded-lg bg-zinc-900 border border-zinc-700 flex items-center justify-center text-xl flex-shrink-0 shadow-inner">
                  {step.icon}
                </div>
                <div>
                  <div className="text-sm font-bold text-zinc-100">{step.title}</div>
                  <div className="text-xs text-zinc-400 mt-1 leading-relaxed">{step.body}</div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-zinc-800 bg-zinc-950 flex justify-end">
            <button onClick={onDismiss} className="btn-primary flex items-center gap-2 shadow-lg shadow-blue-500/20">
              Start Exploring <span>→</span>
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

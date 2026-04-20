import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import { pageVariants } from '../animations/variants';

export default function Theory() {
  const [activeTab, setActiveTab] = useState('concept');

  const tabs = [
    { id: 'concept', label: 'The Core Concept' },
    { id: 'math', label: 'The Mathematics' },
    { id: 'loss', label: 'The Loss Function' },
  ];

  return (
    <motion.div 
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="min-h-full py-12 px-6 overflow-y-auto"
    >
      <div className="max-w-4xl mx-auto relative z-10">
        
        {/* Tab Bar Container */}
        <div className="bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl p-1.5 mb-10 flex gap-1 w-max">
          {tabs.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-4 py-2 rounded-lg font-['Inter'] text-[14px] font-medium transition-all duration-200 z-10 ${
                  isActive 
                    ? 'text-[var(--accent-cyan)] border-[rgba(0,212,255,0.2)] border' 
                    : 'text-[var(--text-secondary)] border-transparent border hover:text-[var(--text-primary)] hover:bg-[rgba(255,255,255,0.04)]'
                }`}
                style={{ WebkitTapHighlightColor: 'transparent' }}
              >
                {isActive && (
                  <motion.div
                    layoutId="theory-tab"
                    className="absolute inset-0 bg-[rgba(0,212,255,0.1)] rounded-md -z-10"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                  />
                )}
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.3 }}
          >
            {activeTab === 'concept' && (
              <div className="space-y-8 text-[var(--text-primary)] font-['Inter'] text-[15px] leading-[1.7]">
                
                <div>
                  <h2 className="heading-2 text-[var(--text-primary)] mb-5 flex items-center">
                    <span className="w-[3px] h-[20px] bg-[var(--accent-cyan)] rounded-[2px] inline-block mr-3"></span>
                    From Memorization to Understanding
                  </h2>
                  <p className="mb-4">
                    Standard autoencoders are designed to perfectly reconstruct their input. They map data into a tight bottleneck (the latent space) and try to squeeze it back out. However, they tend to overfit—they memorize the exact points they were given, leaving the spaces between points essentially meaningless.
                  </p>
                  <p className="mb-4">
                    A Variational Autoencoder (VAE) takes a radically different approach. Instead of mapping an image to a single fixed point in latent space, it maps the image to a <strong>probability distribution</strong>.
                  </p>
                </div>

                <div className="bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] rounded-xl p-8 border-l-4 border-l-[var(--accent-violet)] shadow-[var(--glow-violet)]/10">
                  <h3 className="heading-3 mb-3 text-[var(--accent-violet)]">The Probabilistic Shift</h3>
                  <p className="text-[var(--text-secondary)]">
                    By forcing the network to output a mean (μ) and variance (σ²), and then randomly sampling from that distribution, we force the network to construct a smooth, continuous latent space. It learns that similar numbers should exist in overlapping spherical regions.
                  </p>
                </div>

                <div>
                  <h2 className="heading-2 text-[var(--text-primary)] mb-5 mt-10 flex items-center">
                    <span className="w-[3px] h-[20px] bg-[var(--accent-cyan)] rounded-[2px] inline-block mr-3"></span>
                    The Reparameterization Trick
                  </h2>
                  <p className="mb-4">
                    Neural networks train using backpropagation, which requires every operation to be differentiable. But you cannot naturally backpropagate through a random sampling node.
                  </p>
                  <p>
                    The ingenious solution is the reparameterization trick. Instead of sampling directly from the distribution, the model samples a random noise value ε from a standard normal distribution. It then computes the latent vector as:
                  </p>
                  
                  <div className="bg-[var(--bg-tertiary)] border-l-4 border-[var(--accent-violet)] rounded-r-lg p-5 font-['JetBrains_Mono'] text-[14px] text-[var(--accent-violet)] my-5 flex items-center justify-center">
                    z = μ + σ ⊙ ε
                  </div>
                  <p className="mt-4 text-[var(--text-secondary)] text-sm">
                    This allows the gradient to perfectly bypass the random node and flow directly through μ and σ, making the whole system strictly deterministical during the backwards pass.
                  </p>
                </div>

              </div>
            )}

            {activeTab === 'math' && (
              <div className="space-y-8 text-[var(--text-primary)] font-['Inter'] text-[15px] leading-[1.7]">
                
                <div>
                  <h2 className="heading-2 text-[var(--text-primary)] mb-5 flex items-center">
                    <span className="w-[3px] h-[20px] bg-[var(--accent-cyan)] rounded-[2px] inline-block mr-3"></span>
                    The Evidence Lower Bound (ELBO)
                  </h2>
                  <p className="mb-4">
                    In variational inference, we cannot compute the true posterior distribution directly because it is mathematically intractable. Instead, the encoder network approximates it. 
                  </p>
                  <p>
                    We train the model to maximize the Evidence Lower Bound on the marginal likelihood of the data:
                  </p>

                  <div className="bg-[var(--bg-tertiary)] border-l-4 border-[var(--accent-violet)] rounded-r-lg p-5 font-['JetBrains_Mono'] text-[14px] text-[var(--accent-violet)] my-5 flex flex-col items-center justify-center gap-3">
                    <div>L(θ, φ; x) = E_q[log p(x|z)] - D_KL(q(z|x) || p(z))</div>
                  </div>

                  <p className="mb-4">
                    This single equation elegantly summarizes the two competing objectives of a VAE:
                  </p>
                  <ul className="space-y-4 pl-4 text-[var(--text-secondary)] mt-4">
                    <li className="flex items-start gap-3">
                      <span className="text-[var(--accent-green)] font-bold mt-0.5">•</span>
                      <span>The first term represents <strong>Reconstruction Quality</strong>. It forces the encoder and decoder to contain enough information to bring the data back flawlessly down to the smallest pixel.</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-[var(--accent-violet)] font-bold mt-0.5">•</span>
                      <span>The second term represents <strong>Regularization</strong>. The Kullback-Leibler (KL) divergence measures how far the encoded distribution deviates from our prior—usually a standard normal distribution.</span>
                    </li>
                  </ul>
                </div>

              </div>
            )}

            {activeTab === 'loss' && (
              <div className="space-y-8 text-[var(--text-primary)] font-['Inter'] text-[15px] leading-[1.7]">
                
                <div>
                  <h2 className="heading-2 text-[var(--text-primary)] mb-5 flex items-center">
                    <span className="w-[3px] h-[20px] bg-[var(--accent-cyan)] rounded-[2px] inline-block mr-3"></span>
                    Practical Implementation
                  </h2>
                  <p className="mb-4">
                    When actually programming a VAE constraint, we optimize numerical approximations of the theoretical bounds. Assuming binary cross-entropy for pixel reconstruction:
                  </p>

                  <div className="bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] rounded-xl p-6 mt-6">
                    <h3 className="text-[var(--accent-green)] font-semibold mb-2">Reconstruction Loss</h3>
                    <p className="text-[var(--text-secondary)] text-sm mb-4">
                      Measures pixel-by-pixel accuracy. We punish the model for any deviation.
                    </p>
                    <div className="bg-[var(--bg-secondary)] border-l-4 border-[var(--accent-green)] rounded-r-lg p-4 font-['JetBrains_Mono'] text-[13px] text-[var(--accent-green)]">
                      L_recon = - Σ [ x * log(x̂) + (1-x) * log(1-x̂) ]
                    </div>
                  </div>

                  <div className="bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] rounded-xl p-6 mt-4">
                    <h3 className="text-[var(--accent-violet)] font-semibold mb-2">KL Divergence Loss</h3>
                    <p className="text-[var(--text-secondary)] text-sm mb-4">
                      Pulls the clusters tightly towards the center axis origin point (0,0) with a variance of 1. It acts as an elastic structural net preventing holes and gaps.
                    </p>
                    <div className="bg-[var(--bg-secondary)] border-l-4 border-[var(--accent-violet)] rounded-r-lg p-4 font-['JetBrains_Mono'] text-[13px] text-[var(--accent-violet)]">
                      L_KL = -0.5 * Σ (1 + log(σ²) - μ² - σ²)
                    </div>
                  </div>

                  <div className="bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] rounded-xl p-6 mt-4 relative overflow-hidden">
                    <div className="absolute inset-0 bg-[var(--accent-cyan)] opacity-[0.03] pointer-events-none" />
                    <h3 className="text-[var(--accent-cyan)] font-semibold mb-2 relative z-10">Total Loss (β-VAE Variant)</h3>
                    <p className="text-[var(--text-secondary)] text-sm mb-4 relative z-10">
                      In this lab, we include a parameter β (Beta) that controls how strongly we enforce the KL divergence regularization. By tweaking β, we trade off reconstruction accuracy against latent space continuity.
                    </p>
                    <div className="bg-[var(--bg-secondary)] border-l-4 border-[var(--accent-cyan)] rounded-r-lg p-4 font-['JetBrains_Mono'] text-[13px] text-[var(--accent-cyan)] shadow-[var(--glow-cyan)] relative z-10">
                      L_total = L_recon + β * L_KL
                    </div>
                  </div>

                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

      </div>
    </motion.div>
  );
}

import { motion } from 'framer-motion';

export function AimExtendedSections() {
  return (
    <>
      {/* Section 1: The Problem with Other Tools */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        className="mt-24 mb-16"
      >
        <div className="text-center mb-10">
          <h2 className="text-3xl font-extrabold text-slate-900 mb-3 tracking-tight">Why Not Just Use a Regular Autoencoder?</h2>
          <p className="text-lg text-slate-500 max-w-2xl mx-auto">
            Before VAE, tools like autoencoders could compress and reconstruct images. But they had one critical limitation.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Regular Autoencoder Column */}
          <div className="card p-8 border border-slate-200">
            <h3 className="text-xl font-bold text-slate-800 mb-1 text-center">Regular Autoencoder</h3>
            <p className="text-sm font-semibold text-slate-500 text-center mb-8 uppercase tracking-wider">Memorizes images</p>
            
            <div className="flex flex-col items-center gap-6 mb-8">
              {/* Box 1 */}
              <div className="w-16 h-16 bg-slate-900 rounded flex items-center justify-center text-white text-3xl font-mono">3</div>
              
              {/* Arrow down */}
              <motion.div 
                initial={{ height: 0 }} whileInView={{ height: 40 }} viewport={{ once: true }}
                className="w-0.5 bg-slate-300 relative flex items-center justify-center"
              >
                <span className="absolute bg-[var(--bg-secondary)] px-2 text-[10px] text-slate-500 font-bold tracking-widest uppercase">Compress</span>
                <motion.div className="w-2 h-2 rounded-full bg-slate-500 absolute top-0" animate={{ y: [0, 40] }} transition={{ duration: 1.5, repeat: Infinity }} />
              </motion.div>
              
              {/* Single Point */}
              <div className="px-4 py-2 bg-slate-100 rounded border border-slate-200 text-sm mono font-bold text-slate-700">
                z = [1.47]
              </div>

              {/* Arrow down */}
              <motion.div 
                initial={{ height: 0 }} whileInView={{ height: 40 }} viewport={{ once: true }}
                className="w-0.5 bg-slate-300 relative flex items-center justify-center"
              >
                <span className="absolute bg-[var(--bg-secondary)] px-2 text-[10px] text-slate-500 font-bold tracking-widest uppercase">Reconstruct</span>
                <motion.div className="w-2 h-2 rounded-full bg-slate-500 absolute top-0" animate={{ y: [0, 40] }} transition={{ duration: 1.5, repeat: Infinity, delay: 0.75 }} />
              </motion.div>

              {/* Box 2 */}
              <div className="w-16 h-16 bg-slate-900 rounded flex items-center justify-center text-white text-3xl font-mono opacity-90">3</div>
            </div>

            <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded-r-lg">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold">✗</div>
                <p className="text-sm text-red-900 leading-relaxed font-medium">
                  Can only reconstruct images it has already seen. Ask it to CREATE something new — it fails. It memorizes pixel patterns, not concepts.
                </p>
              </div>
            </div>
          </div>

          {/* Variational Autoencoder Column */}
          <div className="card p-8 border-2 border-blue-500 shadow-blue-500/10">
            <h3 className="text-xl font-bold text-slate-800 mb-1 text-center">Variational Autoencoder</h3>
            <p className="text-sm font-semibold text-blue-600 text-center mb-8 uppercase tracking-wider">Understands concepts</p>
            
            <div className="flex flex-col items-center gap-6 mb-8">
              {/* Box 1 */}
              <div className="w-16 h-16 bg-slate-900 rounded flex items-center justify-center text-white text-3xl font-mono">3</div>
              
              {/* Arrow down */}
              <motion.div 
                initial={{ height: 0 }} whileInView={{ height: 40 }} viewport={{ once: true }}
                className="w-0.5 bg-blue-200 relative flex items-center justify-center"
              >
                <span className="absolute bg-[var(--bg-secondary)] px-2 text-[10px] text-blue-500 font-bold tracking-widest uppercase">Encode</span>
                <motion.div className="w-2 h-2 rounded-full bg-blue-500 absolute top-0" animate={{ y: [0, 40] }} transition={{ duration: 1.5, repeat: Infinity }} />
              </motion.div>
              
              {/* Distribution */}
              <div className="px-6 py-3 bg-blue-50 rounded border border-blue-200 flex flex-col items-center">
                <svg width="60" height="30" viewBox="0 0 60 30" className="stroke-blue-500 fill-blue-500/20 stroke-2">
                  <path d="M 0,30 C 15,30 20,5 30,5 C 40,5 45,30 60,30" />
                </svg>
                <span className="text-xs font-bold text-blue-700 mt-1">μ, σ</span>
              </div>

              {/* Split Arrows */}
              <div className="relative w-48 h-10 flex justify-between">
                {/* Left Arrow */}
                <div className="absolute left-1/4 top-0 w-0.5 h-12 bg-blue-200 origin-top -translate-x-1/2 rotate-[30deg]">
                   <span className="absolute bg-[var(--bg-secondary)] px-1 text-[8px] text-blue-500 font-bold tracking-widest uppercase -rotate-[30deg] -ml-6 mt-4">Reconstruct</span>
                   <motion.div className="w-2 h-2 rounded-full bg-blue-500 absolute top-0 -left-[3px]" animate={{ y: [0, 48] }} transition={{ duration: 1.5, repeat: Infinity, delay: 0.75 }} />
                </div>
                {/* Right Arrow */}
                <div className="absolute right-1/4 top-0 w-0.5 h-12 bg-blue-200 origin-top translate-x-1/2 -rotate-[30deg]">
                   <span className="absolute bg-[var(--bg-secondary)] px-1 text-[8px] text-blue-500 font-bold tracking-widest uppercase rotate-[30deg] -ml-8 mt-4 whitespace-nowrap">Generate New</span>
                   <motion.div className="w-2 h-2 rounded-full bg-blue-500 absolute top-0 -left-[3px]" animate={{ y: [0, 48] }} transition={{ duration: 1.5, repeat: Infinity, delay: 0.75 }} />
                </div>
              </div>

              {/* Outputs */}
              <div className="flex justify-center gap-12 mt-2 ml-4">
                <div className="w-16 h-16 bg-slate-900 rounded flex items-center justify-center text-white text-3xl font-mono opacity-90">3</div>
                <div className="w-16 h-16 bg-blue-900 rounded flex items-center justify-center text-white text-3xl font-mono italic opacity-90 shadow-lg shadow-blue-500/20 transform scale-105">3</div>
              </div>
            </div>

            <div className="bg-green-50 border-l-4 border-green-600 p-4 rounded-r-lg">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-green-100 text-green-700 flex items-center justify-center font-bold">✓</div>
                <p className="text-sm text-green-900 leading-relaxed font-medium">
                  Learns the probability distribution of each digit. Can reconstruct AND generate new, valid images that never existed in the training data.
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Section 2: Comparison Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="mb-16"
      >
        <h2 className="text-3xl font-extrabold text-slate-900 mb-8 text-center tracking-tight">VAE vs Other Approaches</h2>
        
        <div className="overflow-x-auto rounded-xl shadow-sm border border-slate-200">
          <table className="w-full text-left border-collapse bg-[var(--bg-secondary)]">
            <thead>
              <tr className="bg-[#1E3A5F] text-white">
                <th className="p-4 font-semibold w-1/5">Approach</th>
                <th className="p-4 font-semibold w-1/5">Reconstruct Images</th>
                <th className="p-4 font-semibold w-1/5">Generate New Data</th>
                <th className="p-4 font-semibold w-1/5">Structured Latent Space</th>
                <th className="p-4 font-semibold w-1/5">When to Use</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              <tr>
                <td className="p-4 font-medium text-slate-800">Regular Autoencoder</td>
                <td className="p-4 text-green-600 font-medium">✓ Yes</td>
                <td className="p-4 text-red-600 font-medium">✗ No</td>
                <td className="p-4 text-red-600 font-medium">✗ No</td>
                <td className="p-4 text-slate-600">Compression only</td>
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-800">PCA</td>
                <td className="p-4 text-green-600 font-medium">✓ Approximate</td>
                <td className="p-4 text-red-600 font-medium">✗ No</td>
                <td className="p-4 text-red-600 font-medium">✗ No</td>
                <td className="p-4 text-slate-600">Dimensionality reduction</td>
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-800">GAN</td>
                <td className="p-4 text-red-600 font-medium">✗ No</td>
                <td className="p-4 text-green-600 font-medium">✓ Yes</td>
                <td className="p-4 text-red-600 font-medium">✗ No</td>
                <td className="p-4 text-slate-600">Realistic image generation</td>
              </tr>
              <tr className="bg-[#EFF6FF] border-l-[4px] border-l-[#2563EB]">
                <td className="p-4 font-bold text-slate-900 border-[#2563EB]">VAE</td>
                <td className="p-4 text-green-700 font-bold">✓ Yes</td>
                <td className="p-4 text-green-700 font-bold">✓ Yes</td>
                <td className="p-4 text-green-700 font-bold">✓ Yes</td>
                <td className="p-4 font-bold text-blue-800">Generation + understanding</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-center text-sm italic text-slate-500">
          VAE is the only approach that can both faithfully reconstruct input data AND generate meaningful new samples from learned distributions.
        </p>
      </motion.div>

      {/* Section 3: The Key Insight Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        className="mb-16"
      >
        <div className="rounded-xl p-10 overflow-hidden" 
             style={{ background: 'linear-gradient(135deg, #1E3A5F 0%, #2563EB 100%)', boxShadow: '0 20px 25px -5px rgba(37, 99, 235, 0.2), 0 10px 10px -5px rgba(37, 99, 235, 0.1)' }}>
          <div className="flex flex-col md:flex-row gap-10 items-center">
            
            {/* Left side */}
            <div className="md:w-[60%] text-white">
              <svg className="w-12 h-12 text-white/50 mb-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
              </svg>
              <h2 className="text-3xl font-bold mb-4 leading-tight text-white">
                VAE Doesn't Memorize Images. It Learns Concepts.
              </h2>
              <div className="space-y-4 text-white/90 text-base leading-[1.8]">
                <p>
                  A regular autoencoder sees a handwritten '3' and remembers that specific arrangement of pixels. Show it a slightly different '3' and it struggles.
                </p>
                <p>
                  A Variational Autoencoder sees thousands of '3's and learns: what makes a 3 a 3. The curves. The proportions. The variations. It builds a probability distribution — a mathematical understanding of the concept.
                </p>
                <p>
                  Once it understands the concept, it can create entirely new '3's that never existed in the training data. Not copies. Not noise. Genuine new variations of the concept it learned.
                </p>
              </div>
              
              <div className="mt-8 bg-white/20 p-5 rounded-lg backdrop-blur-sm border border-white/30">
                <p className="text-white font-medium italic">
                </p>
              </div>
            </div>

            {/* Right side */}
            <div className="md:w-[40%] flex flex-col items-center">
              <div className="text-white/80 text-sm font-semibold mb-3 tracking-wider uppercase text-center">6 different '3's — all generated from concept</div>
              <div className="grid grid-cols-3 gap-3 p-4 bg-white/10 rounded-xl backdrop-blur-md border border-white/20 w-full">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="aspect-square bg-slate-900 rounded-lg flex items-center justify-center shadow-inner">
                    <span className={`text-white text-4xl font-mono filter drop-shadow-md`} 
                          style={{ 
                            transform: `rotate(${Math.random()*10 - 5}deg) scale(${0.8 + Math.random()*0.3})`,
                            fontWeight: i % 2 === 0 ? 'normal' : 'bold'
                          }}>
                      3
                    </span>
                  </div>
                ))}
              </div>
              <div className="text-white/70 text-sm mt-3 text-center">
                None of these were in the training data
              </div>
              <div className="text-blue-200 text-xs mt-2 text-center flex gap-2">
                <span>←</span> VAE can generate all of these from the same learned distribution
              </div>
            </div>

          </div>
        </div>
      </motion.div>

      {/* Section 4: See It In Action CTA */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="text-center mt-20 mb-16"
      >
        <h2 className="text-3xl font-extrabold text-slate-900 mb-4">Ready to See This Live?</h2>
        <p className="text-lg text-slate-500 max-w-2xl mx-auto mb-10 leading-relaxed">
          Watch the VAE learn to organize 1000 digit images into a structured latent space — then generate new ones from scratch.
        </p>
        
        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <a href="/simulation" className="bg-blue-600 text-white rounded-lg px-8 py-4 text-base font-semibold shadow-xl shadow-blue-600/20 inline-flex items-center justify-center gap-2 hover:-translate-y-0.5 transition-transform hover:bg-blue-700">
            <span className="text-lg">▶</span> Watch the Simulation
          </a>
          <a href="/simulation#try-it-yourself" 
             onClick={() => localStorage.setItem('openTryItYourself', 'true')}
             className="px-8 py-4 text-base font-semibold text-blue-600 bg-[var(--bg-secondary)] border-2 border-blue-200 rounded-lg hover:bg-blue-50 hover:border-blue-300 transition-colors inline-flex items-center justify-center gap-2">
            Try With Your Own Image <span className="text-lg">→</span>
          </a>
        </div>
      </motion.div>
    </>
  );
}

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import jsPDF from 'jspdf';

const QUESTIONS = [
  {
    q: 'What does the encoder output in a VAE?',
    opts: [
      'A single point in latent space',
      'μ and σ — parameters of a probability distribution',
      'A reconstructed image',
      'Class label predictions',
    ],
    ans: 1,
    explain: 'The encoder outputs μ (mean) and σ (standard deviation) defining a Gaussian distribution q(z|x) = N(μ, σ²I) — not a fixed point. This is the core difference between a VAE and a regular autoencoder.',
  },
  {
    q: 'What is the purpose of the reparameterization trick?',
    opts: [
      'Speed up training convergence',
      'Allow gradients to flow through the sampling operation',
      'Compress images more efficiently',
      'Reduce the KL divergence term to zero',
    ],
    ans: 1,
    explain: 'Sampling z ~ N(μ,σ²) is non-differentiable. The trick rewrites z = μ + ε·σ where ε~N(0,1), moving randomness outside the computation graph so gradients can flow through μ and σ.',
  },
  {
    q: 'What happens to the latent space as β increases in a β-VAE?',
    opts: [
      'Clusters become more separated and reconstruction improves',
      'Latent dimensions become more disentangled but reconstruction gets blurrier',
      'Training speed doubles',
      'Nothing changes — β only affects inference',
    ],
    ans: 1,
    explain: 'Higher β puts more pressure on the KL term, forcing latent dimensions toward N(0,1) and toward statistical independence (disentanglement), at the cost of reconstruction quality.',
  },
  {
    q: 'The KL divergence term in the ELBO loss serves what purpose?',
    opts: [
      'Measures pixel-level reconstruction accuracy',
      'Regularizes the latent space toward N(0,1), ensuring continuity',
      'Measures training convergence speed',
      'Prevents overfitting to the test set',
    ],
    ans: 1,
    explain: 'KL(q(z|x)||p(z)) penalizes how much the encoder distribution deviates from the N(0,1) prior. This regularization makes the latent space continuous and prevents "holes" that would produce garbage when decoded.',
  },
  {
    q: 'In the latent space scatter plot, why do samples of the same class cluster together?',
    opts: [
      'The loss function explicitly penalizes cross-class mixing',
      'The encoder learns that similar inputs compress to similar latent positions',
      'The decoder always outputs the training set mean for each class',
      'The VAE memorizes training sample indices',
    ],
    ans: 1,
    explain: 'Clustering emerges naturally from minimizing reconstruction loss. The encoder learns to map semantically similar inputs to nearby latent positions, since a single decoder region must reconstruct all of them well.',
  },
  {
    q: 'A VAE trained on digits 0-4 is shown digit 8. The reconstruction loss is 312 (avg: 45). This suggests:',
    opts: [
      'The VAE is working correctly — digit 8 is easy to reconstruct',
      'Digit 8 is anomalous — outside the learned distribution',
      'The VAE needs more training epochs',
      'The latent space dimension is too small',
    ],
    ans: 1,
    explain: 'High reconstruction error indicates the VAE failed to accurately reconstruct the input. Since it was only trained on digits 0-4, digit 8 is out-of-distribution — the model cannot represent it, so reconstruction fails badly.',
  },
  {
    q: 'Clicking between two digit clusters in the latent space and decoding, you would expect to see:',
    opts: [
      'An error — the decoder cannot handle unknown points',
      'A black image — the decoder outputs zero for uncertain inputs',
      'An interpolated image blending features of both clusters',
      'The nearest training sample, unchanged',
    ],
    ans: 2,
    explain: 'The VAE latent space is continuous by design (enforced by KL regularization). Decoding any point produces a plausible output — points between clusters decode to blended/interpolated images combining features of both.',
  },
  {
    q: 'Which statement correctly describes the ELBO objective?',
    opts: [
      'Minimize reconstruction loss only — KL is just a regularizer that can be ignored',
      'Maximize E[log p(x|z)] − KL(q(z|x)||p(z))',
      'Minimize the KL term only to achieve the best latent structure',
      'ELBO stands for Evidence Lower Bound on the decoder output',
    ],
    ans: 1,
    explain: 'ELBO = E[log p(x|z)] − KL(q(z|x)||p(z)). Maximizing it simultaneously encourages good reconstruction (first term) and a well-structured latent space close to N(0,1) (second term). Both terms are essential.',
  },
];

export default function Quiz() {
  const [name,    setName]    = useState('');
  const [started, setStarted] = useState(false);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({});
  const [chosen,  setChosen]  = useState(null);
  const [locked,  setLocked]  = useState(false);
  const [done,    setDone]    = useState(false);

  const score = done
    ? Object.entries(answers).filter(([i, a]) => QUESTIONS[i].ans === a).length
    : 0;

  const handleAnswer = (optIdx) => {
    if (locked) return;
    setChosen(optIdx);
    setLocked(true);
    setAnswers(a => ({ ...a, [current]: optIdx }));
    setTimeout(() => {
      if (current < QUESTIONS.length - 1) {
        setCurrent(c => c + 1);
        setChosen(null);
        setLocked(false);
      } else {
        setDone(true);
      }
    }, 1600);
  };

  const reset = () => {
    setStarted(false); setCurrent(0); setAnswers({});
    setChosen(null); setLocked(false); setDone(false);
  };

  const downloadCert = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const W = 297, H = 210;

    // White background
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, W, H, 'F');

    // Navy header band
    doc.setFillColor(30, 58, 95);   // #1E3A5F
    doc.rect(0, 0, W, 48, 'F');

    // Header text
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(28);
    doc.setTextColor(255, 255, 255);
    doc.text('VAE Lab', W / 2, 22, { align: 'center' });
    doc.setFontSize(13);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(191, 219, 254);   // blue-200
    doc.text('Certificate of Completion', W / 2, 36, { align: 'center' });

    // Body
    doc.setFontSize(12);
    doc.setTextColor(100, 116, 139);   // slate-500
    doc.text('This certifies that', W / 2, 72, { align: 'center' });

    doc.setFontSize(26);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 58, 95);
    doc.text(name || 'Student', W / 2, 90, { align: 'center' });

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text('has successfully completed the Variational Autoencoder Virtual Laboratory', W / 2, 106, { align: 'center' });
    doc.text('and passed the knowledge assessment with a score of', W / 2, 116, { align: 'center' });

    doc.setFontSize(32);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(37, 99, 235);   // blue-600
    doc.text(`${score} / ${QUESTIONS.length}`, W / 2, 140, { align: 'center' });

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);  // slate-400
    const now = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    doc.text(`Issued: ${now}`, 24, H - 16);
    doc.text(`Score: ${Math.round(score / QUESTIONS.length * 100)}%  ·  VAE Lab Interactive Platform`, W - 24, H - 16, { align: 'right' });

    // Bottom navy strip
    doc.setFillColor(30, 58, 95);
    doc.rect(0, H - 10, W, 10, 'F');

    doc.save('VAELab_Certificate.pdf');
  };

  // ── Start screen ─────────────────────────────────────────────────────────
  if (!started) {
    return (
      <div className="h-full overflow-y-auto custom-scrollbar bg-[var(--bg-primary)] flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="card p-8 w-full max-w-md text-center"
        >
          <div className="text-5xl mb-4">🎓</div>
          <h1 className="text-2xl font-extrabold text-white mb-2">Knowledge Assessment</h1>
          <p className="text-[var(--text-secondary)] text-sm mb-7">
            8 multiple-choice questions · Pass = 6 correct · PDF certificate on completion
          </p>
          <div className="text-left mb-5">
            <label className="block text-xs font-bold text-[var(--text-secondary)] mb-2 uppercase tracking-widest">
              Your name (for certificate)
            </label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Enter your full name…"
              className="w-full rounded-lg px-4 py-3 text-sm border border-[var(--border-subtle)] text-white
                         focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                         placeholder:text-slate-300 transition-all"
            />
          </div>
          <button
            onClick={() => setStarted(true)}
            disabled={!name.trim()}
            className="btn-primary w-full py-3 text-sm"
          >
            Start Quiz →
          </button>
        </motion.div>
      </div>
    );
  }

  // ── Results screen ────────────────────────────────────────────────────────
  if (done) {
    const pass = score >= 6;
    return (
      <div className="h-full overflow-y-auto custom-scrollbar bg-[var(--bg-primary)] p-6">
        <div className="max-w-2xl mx-auto space-y-5">

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            className="card p-8 text-center"
            style={{ borderTop: `4px solid ${pass ? '#2563EB' : '#DC2626'}` }}
          >
            <div className="text-5xl mb-3">{pass ? '🏆' : '📚'}</div>
            <h1 className={`text-2xl font-extrabold mb-1 ${pass ? 'text-[var(--accent-cyan)]' : 'text-rose-400'}`}>
              {pass ? 'Congratulations!' : 'Keep Exploring!'}
            </h1>
            <div className={`text-5xl font-black mono my-4 ${pass ? 'text-[var(--accent-cyan)]' : 'text-rose-400'}`}>
              {score} / {QUESTIONS.length}
            </div>
            <p className="text-[var(--text-secondary)] text-sm">
              {pass
                ? `Well done, ${name}! You've mastered the fundamentals of Variational Autoencoders.`
                : `You need ${6 - score} more correct to pass. Review the Theory section and try again.`}
            </p>
            {pass && (
              <button onClick={downloadCert}
                className="btn-primary mt-5 px-8 py-3 inline-flex items-center gap-2">
                📄 Download Certificate
              </button>
            )}
          </motion.div>

          {/* Answer review */}
          <div className="card p-5">
            <h2 className="font-bold text-white mb-4 flex items-center gap-2">
              <span>📋</span> Answer Review
            </h2>
            <div className="space-y-3">
              {QUESTIONS.map((qq, i) => {
                const userAns = answers[i] ?? -1;
                const correct = userAns === qq.ans;
                return (
                  <div key={i}
                    className={`p-4 rounded-lg border-l-4 ${correct ? 'border-l-green-500 bg-[var(--accent-green)]/10/50' : 'border-l-red-500 bg-rose-500/10/30'}`}>
                    <div className="flex gap-2 mb-1.5">
                      <span className={`font-bold text-sm flex-shrink-0 ${correct ? 'text-[var(--accent-green)]' : 'text-rose-400'}`}>
                        {correct ? '✓' : '✗'}
                      </span>
                      <span className="font-semibold text-white text-sm">{qq.q}</span>
                    </div>
                    {!correct && (
                      <div className="ml-5 mt-2 space-y-1.5 text-xs">
                        <div className="text-[var(--accent-green)] font-medium">✓ {qq.opts[qq.ans]}</div>
                        <div className="text-rose-500 font-medium line-through opacity-70">✗ {qq.opts[userAns]}</div>
                        <div className="text-[var(--text-secondary)] mt-2 pt-2 border-t border-[var(--border-subtle)]">
                          💡 {qq.explain}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-center pb-8">
            <button onClick={reset} className="btn-secondary px-8 py-2.5">Retry Quiz</button>
          </div>
        </div>
      </div>
    );
  }

  // ── Question screen ───────────────────────────────────────────────────────
  const q = QUESTIONS[current];
  const progress = (current / QUESTIONS.length) * 100;

  return (
    <div className="h-full overflow-y-auto custom-scrollbar bg-[var(--bg-primary)] p-6 flex flex-col items-center">
      <div className="w-full max-w-xl py-6">

        {/* Progress bar */}
        <div className="mb-8">
          <div className="flex justify-between text-xs font-semibold text-[var(--text-secondary)] mb-2">
            <span>Question {current + 1} of {QUESTIONS.length}</span>
            <span className="text-[var(--accent-cyan)]">{Object.keys(answers).length} answered</span>
          </div>
          <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-blue-600 rounded-full"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
            />
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={current}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.18 }}
          >
            {/* Question card */}
            <div className="card p-6 mb-4 border-l-4 border-l-blue-500">
              <div className="text-[10px] font-bold text-blue-500 uppercase tracking-widest mb-2">
                Question {current + 1}
              </div>
              <p className="text-white font-semibold leading-relaxed">{q.q}</p>
            </div>

            {/* Options */}
            <div className="space-y-2.5 mb-4">
              {q.opts.map((opt, i) => {
                const isChosen  = chosen === i;
                const isCorrect = q.ans === i;
                let cls = 'bg-[var(--bg-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-primary)] hover:border-slate-300 cursor-pointer';
                if (locked) {
                  if (isCorrect) cls = 'bg-[var(--accent-green)]/10 border-green-400 cursor-default';
                  else if (isChosen) cls = 'bg-rose-500/10 border-red-400 cursor-default opacity-80';
                  else cls = 'bg-[var(--bg-secondary)] border-[var(--border-subtle)] cursor-default opacity-50';
                }
                return (
                  <button
                    key={i}
                    onClick={() => handleAnswer(i)}
                    disabled={locked}
                    className={`w-full text-left px-4 py-3.5 rounded-lg border-2 text-sm font-medium transition-all flex items-center gap-3 ${cls}`}
                  >
                    <span className="text-[var(--text-dim)] font-bold mono w-5 flex-shrink-0">
                      {String.fromCharCode(65 + i)}.
                    </span>
                    <span className={`flex-1 ${isCorrect && locked ? 'text-[var(--accent-green)] font-semibold' : isChosen && !isCorrect && locked ? 'text-red-700' : 'text-[var(--text-primary)]'}`}>
                      {opt}
                    </span>
                    {locked && isCorrect && <span className="text-[var(--accent-green)] font-bold">✓</span>}
                    {locked && isChosen && !isCorrect && <span className="text-rose-500 font-bold">✗</span>}
                  </button>
                );
              })}
            </div>

            {/* Feedback */}
            {locked && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="card p-4 bg-[var(--accent-cyan)]/10 border-blue-100"
              >
                <p className="text-xs font-bold text-[var(--accent-cyan)] mb-1 flex items-center gap-1.5">
                  💡 Explanation
                </p>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{q.explain}</p>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

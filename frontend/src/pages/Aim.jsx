import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { AimExtendedSections } from '../components/AimExtendedSections';
import { 
  pageVariants, 
  staggerContainer, 
  staggerItem, 
  fadeInScale,
  floatAnimation
} from '../animations/variants';

// The particle system background
function ParticleNetwork() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let particles = [];
    
    // Resize handler
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();

    // Create particles
    const particleCount = Math.min(300, (canvas.width * canvas.height) / 6000);
    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        radius: Math.random() * 2 + 1
      });
    }

    let mouseX = -1000;
    let mouseY = -1000;
    
    const handleMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
    };
    window.addEventListener('mousemove', handleMouseMove);

    // Render loop
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const MAX_DIST = 140;
      const MAX_DIST_SQ = MAX_DIST * MAX_DIST;
      const MOUSE_REPEL = 150;
      
      for (let i = 0; i < particles.length; i++) {
        let p = particles[i];
        
        // Mouse repel
        const dx = p.x - mouseX;
        const dy = p.y - mouseY;
        const distToMouse = Math.sqrt(dx*dx + dy*dy);
        if (distToMouse < MOUSE_REPEL) {
          const force = (MOUSE_REPEL - distToMouse) / MOUSE_REPEL;
          p.vx += (dx / distToMouse) * force * 0.2;
          p.vy += (dy / distToMouse) * force * 0.2;
        }

        // Apply velocities and friction
        p.vx *= 0.99;
        p.vy *= 0.99;
        
        // Base drift
        if (Math.abs(p.vx) < 0.1) p.vx += (Math.random()-0.5)*0.01;
        if (Math.abs(p.vy) < 0.1) p.vy += (Math.random()-0.5)*0.01;

        p.x += p.vx;
        p.y += p.vy;

        // Bounce
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

        // Draw particle
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.fill();

        // Draw connections
        for (let j = i + 1; j < particles.length; j++) {
          let p2 = particles[j];
          const distSq = (p.x - p2.x)*(p.x - p2.x) + (p.y - p2.y)*(p.y - p2.y);
          
          if (distSq < MAX_DIST_SQ) {
            const opacity = 0.05 * (1 - distSq / MAX_DIST_SQ);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(0, 212, 255, ${opacity})`;
            ctx.stroke();
          }
        }
      }
      
      animationFrameId = requestAnimationFrame(render);
    };
    render();

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas 
      ref={canvasRef} 
      className="absolute inset-0 w-full h-full pointer-events-none opacity-100" 
      style={{ mixBlendMode: 'screen' }}
    />
  );
}

// Hero Section Component
function HeroSection() {
  const navigate = useNavigate();
  
  return (
    <div className="relative min-h-[calc(100vh-60px)] flex flex-col items-center justify-center pt-10 pb-20 overflow-hidden">
      <ParticleNetwork />
      
      <div className="relative z-10 flex flex-col items-center text-center px-6 mt-[-40px]">
        {/* Top Label */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="font-['JetBrains_Mono'] text-[11px] font-medium text-[var(--accent-cyan)] tracking-[0.2em] mb-6 px-4 py-1.5 rounded-full border border-[rgba(0,212,255,0.2)] bg-[rgba(0,212,255,0.05)] shadow-[var(--glow-cyan)]"
        >
          VARIATIONAL AUTOENCODER VIRTUAL LAB
        </motion.div>

        {/* Main Headline */}
        <div className="mb-8 pointer-events-none text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="font-['Space_Grotesk'] text-5xl md:text-7xl lg:text-[80px] font-black tracking-tight text-white mb-2"
          >
            The Machine That
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="font-['Space_Grotesk'] text-5xl md:text-7xl lg:text-[80px] font-black tracking-tight"
            style={{
              background: 'linear-gradient(135deg, #00D4FF, #7B5CFA)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Learns to Dream
          </motion.div>
        </div>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="font-['Inter'] text-[20px] md:text-[24px] font-normal text-[var(--text-secondary)] max-w-[800px] text-center mb-12 leading-relaxed"
        >
          Explore how neural networks compress reality into mathematics,
          then use that understanding to create what has never existed.
        </motion.p>

        {/* CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 1.0, ease: "easeOut" }}
          className="flex flex-col sm:flex-row items-center justify-center gap-6"
        >
          <button 
            onClick={() => navigate('/simulation')} 
            className="btn-primary px-10 py-4 text-[18px] relative overflow-hidden group shadow-[var(--glow-cyan)]"
          >
            <span className="relative z-10 flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M5 3l14 9-14 9V3z" />
              </svg>
              Launch Simulation
            </span>
            {/* Shimmer effect */}
            <div className="absolute top-0 -inset-full h-full w-1/2 z-0 block transform -skew-x-12 bg-gradient-to-r from-transparent to-white opacity-20 group-hover:animate-[shimmer_2s_infinite]" />
          </button>
          
          <button 
            onClick={() => navigate('/theory')} 
            className="btn-secondary px-10 py-4 text-[18px]"
          >
            Read the Theory
          </button>
        </motion.div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 opacity-60"
      >
        <span className="font-['Inter'] text-[11px] text-[var(--text-dim)] uppercase tracking-widest">Scroll to explore</span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </motion.div>
    </div>
  );
}

// Stats counter hook
function useCounter(end, duration = 2) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-50px' });

  useEffect(() => {
    if (!inView) return;
    
    let start = 0;
    const stepTime = Math.abs(Math.floor(duration * 1000 / end));
    
    const timer = setInterval(() => {
      start += Math.ceil(end / (duration * 60));
      if (start > end) {
        setCount(end);
        clearInterval(timer);
      } else {
        setCount(start);
      }
    }, Math.max(stepTime, 16));

    return () => clearInterval(timer);
  }, [end, duration, inView]);

  return { count, ref };
}

// Three Stat Cards Section
function StatsSection() {
  const { count: count1, ref: ref1 } = useCounter(60, 2);
  const { count: count2, ref: ref2 } = useCounter(2, 1);
  const { count: count3, ref: ref3 } = useCounter(50, 1.5);

  return (
    <div className="py-20 px-6 max-w-6xl mx-auto relative z-10">
      <motion.div 
        variants={staggerContainer}
        initial="initial"
        whileInView="animate"
        viewport={{ once: true, margin: '-50px' }}
        className="grid md:grid-cols-3 gap-6"
      >
        {/* Card 1 */}
        <motion.div variants={staggerItem} ref={ref1} className="panel p-8 group hover:-translate-y-1 hover:border-[var(--border-active)] hover:shadow-[var(--glow-cyan)] transition-all duration-300">
          <div className="font-['Space_Grotesk'] text-[48px] font-bold text-[var(--accent-cyan)] mb-2">
            {count1},000
          </div>
          <div className="font-['Space_Grotesk'] text-[18px] font-semibold text-white mb-1">
            Training Images
          </div>
          <div className="font-['Inter'] text-[14px] text-[var(--text-secondary)]">
            MNIST handwritten digits
          </div>
        </motion.div>

        {/* Card 2 */}
        <motion.div variants={staggerItem} ref={ref2} className="panel p-8 group hover:-translate-y-1 hover:border-[var(--border-active)] hover:shadow-[var(--glow-violet)] transition-all duration-300">
          <div 
            className="font-['Space_Grotesk'] text-[48px] font-bold mb-2"
            style={{
              background: 'linear-gradient(135deg, #00D4FF, #7B5CFA)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            {count2}
          </div>
          <div className="font-['Space_Grotesk'] text-[18px] font-semibold text-white mb-1">
            Latent Dimensions
          </div>
          <div className="font-['Inter'] text-[14px] text-[var(--text-secondary)]">
            Entire image compressed to 2 numbers
          </div>
        </motion.div>

        {/* Card 3 */}
        <motion.div variants={staggerItem} ref={ref3} className="panel p-8 group hover:-translate-y-1 hover:border-[var(--border-active)] transition-all duration-300">
          <div className="font-['Space_Grotesk'] text-[48px] font-bold text-[var(--accent-violet)] mb-2">
            {count3}
          </div>
          <div className="font-['Space_Grotesk'] text-[18px] font-semibold text-white mb-1">
            Training Epochs
          </div>
          <div className="font-['Inter'] text-[14px] text-[var(--text-secondary)]">
             Watch clusters form live
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

export default function Aim() {
  return (
    <motion.div 
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="min-h-full"
    >
      <HeroSection />
      
      {/* Black gradient transition to content below */}
      <div className="absolute left-0 right-0 h-32 bg-gradient-to-b from-transparent to-[var(--bg-primary)] -mt-32 pointer-events-none" />

      <div className="bg-[var(--bg-primary)] relative">
        <StatsSection />
        
        {/* Integrating the extended sections below */}
        <div className="py-12 max-w-5xl mx-auto px-6">
          <AimExtendedSections />
        </div>
      </div>

    </motion.div>
  );
}

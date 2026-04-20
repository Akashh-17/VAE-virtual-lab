import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useBeta } from '../context/BetaContext';

const LINKS = [
  { to: '/aim',        label: 'Aim' },
  { to: '/theory',     label: 'Theory' },
  { to: '/simulation', label: 'Simulation' },
  { to: '/analysis',   label: 'Analysis' },
  { to: '/quiz',       label: 'Quiz' },
];

export default function Navbar() {
  const { beta } = useBeta();

  // Three status indicators visible and functioning
  // Using simple mocked status here since we don't have global connection state
  // You would hook this up to actual websocket/API ping status in production
  const apiStatus = 'connected';
  const modelStatus = 'loaded';
  // Use route location perhaps to show "Live" vs "Ready" but static "Ready" is fine for now if not animated

  return (
    <motion.nav 
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="h-[60px] shrink-0 sticky top-0 z-[100] flex items-center justify-between px-8"
      style={{ 
        background: 'rgba(8, 13, 20, 0.85)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border-subtle)'
      }}
    >

      {/* LEFT — Logo section */}
      <div className="flex items-center gap-3">
        <NavLink to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="shrink-0">
            {/* 3 rectangles: encoder -> z -> decoder */}
            <rect x="0" y="4" width="6" height="16" rx="2" fill="url(#primary-gradient)"/>
            {/* connector line 1 */}
            <path d="M6 12L9 12" stroke="var(--border-active)" strokeWidth="2" strokeLinecap="round" />
            {/* Center z rectangle with pulse */}
            <motion.rect 
              x="9" y="8" width="6" height="8" rx="2" 
              fill="var(--accent-cyan)"
              animate={{ opacity: [1, 0.5, 1], filter: ["drop-shadow(var(--glow-cyan))", "none", "drop-shadow(var(--glow-cyan))"] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
            {/* connector line 2 */}
            <path d="M15 12L18 12" stroke="var(--border-active)" strokeWidth="2" strokeLinecap="round" />
            <rect x="18" y="4" width="6" height="16" rx="2" fill="url(#primary-gradient)"/>
            
            <defs>
              <linearGradient id="primary-gradient" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                <stop stopColor="var(--accent-cyan)" />
                <stop offset="1" stopColor="var(--accent-violet)" />
              </linearGradient>
            </defs>
          </svg>
          <span className="font-['Space_Grotesk'] text-[18px] font-semibold text-white tracking-[-0.02em]">
            VAE Lab
          </span>
        </NavLink>
        
        <div className="font-['JetBrains_Mono'] text-[10px] text-[var(--accent-cyan)] bg-[rgba(0,212,255,0.08)] border border-[rgba(0,212,255,0.2)] rounded px-1.5 py-0.5 mt-0.5">
          MNIST · β={Number(beta).toFixed(1)}
        </div>
      </div>

      {/* CENTER — Navigation links */}
      <div className="flex items-center gap-2 absolute left-1/2 -translate-x-1/2">
        {LINKS.map(link => (
          <NavLink key={link.to} to={link.to} className="relative group">
            {({ isActive }) => (
              <div className={`px-4 py-2 font-['Inter'] text-[14px] font-medium rounded-md transition-all duration-200 ${
                isActive ? 'text-[var(--accent-cyan)] bg-[rgba(0,212,255,0.08)] border border-[rgba(0,212,255,0.2)]'
                         : 'text-[var(--text-secondary)] border border-transparent hover:text-[var(--text-primary)] hover:bg-[rgba(0,212,255,0.06)]'
              }`}>
                {link.label}
                {isActive && (
                  <motion.div
                    layoutId="nav-underline-premium"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--accent-cyan)] shadow-[0_0_8px_var(--accent-cyan)] rounded-t-sm"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
              </div>
            )}
          </NavLink>
        ))}
      </div>

      {/* RIGHT — Status indicators */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-3">
          {/* Dot 1 */}
          <div className="flex items-center gap-1.5 group relative cursor-help">
            <motion.div 
              className="w-1.5 h-1.5 rounded-full bg-[var(--accent-green)] shadow-[var(--glow-green)]" 
              animate={{ opacity: [1, 0.4, 1] }} 
              transition={{ duration: 1.5, repeat: Infinity }} 
            />
            <span className="font-['Inter'] text-[11px] font-medium text-[var(--text-secondary)] uppercase">API</span>
          </div>

          {/* Dot 2 */}
          <div className="flex items-center gap-1.5 group relative cursor-help">
            <motion.div 
              className="w-1.5 h-1.5 rounded-full bg-[var(--accent-green)] shadow-[var(--glow-green)]" 
              animate={{ opacity: [1, 0.4, 1] }} 
              transition={{ duration: 1.5, delay: 0.5, repeat: Infinity }} 
            />
            <span className="font-['Inter'] text-[11px] font-medium text-[var(--text-secondary)] uppercase">Model</span>
          </div>

          {/* Dot 3 */}
          <div className="flex items-center gap-1.5 ml-2">
            <div className="w-1.5 h-1.5 rounded-full bg-[var(--text-dim)]" />
            <span className="font-['Inter'] text-[11px] font-medium text-[var(--text-dim)] uppercase tracking-wider">Ready</span>
          </div>
        </div>

        {/* Help button */}
        <button className="btn-ghost !p-2 !rounded-full opacity-60 hover:opacity-100" title="Help">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
          </svg>
        </button>
      </div>

    </motion.nav>
  );
}

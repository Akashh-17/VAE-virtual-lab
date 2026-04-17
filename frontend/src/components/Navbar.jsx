import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';

const LINKS = [
  { to: '/aim',        label: 'Aim' },
  { to: '/theory',     label: 'Theory' },
  { to: '/simulation', label: 'Simulation' },
  { to: '/analysis',   label: 'Analysis' },
  { to: '/quiz',       label: 'Quiz' },
];

export default function Navbar() {
  return (
    <nav className="h-14 flex-shrink-0 flex items-center justify-between px-6 z-50"
         style={{ background: '#1E3A5F' }}>

      {/* Logo */}
      <NavLink to="/" className="flex items-center gap-2.5 text-white hover:opacity-90 transition-opacity">
        <svg width="28" height="20" viewBox="0 0 28 20" fill="none">
          {/* Encoder box */}
          <rect x="0" y="6" width="7" height="8" rx="1.5" fill="white" fillOpacity="0.9"/>
          {/* Arrow 1 */}
          <path d="M8 10h3" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
          {/* z dot */}
          <circle cx="13" cy="10" r="2" fill="#60A5FA"/>
          {/* Arrow 2 */}
          <path d="M15 10h3" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
          {/* Decoder box */}
          <rect x="19" y="6" width="7" height="8" rx="1.5" fill="white" fillOpacity="0.9"/>
          {/* Animated z label */}
          <text x="10.5" y="16" fontSize="5" fill="#93C5FD" fontFamily="monospace">z</text>
        </svg>
        <span className="font-bold text-base text-white tracking-tight">VAE Lab</span>
      </NavLink>

      {/* Nav links */}
      <div className="flex items-center gap-1">
        {LINKS.map(link => (
          <NavLink key={link.to} to={link.to} className="relative">
            {({ isActive }) => (
              <div className={`px-4 py-1.5 text-sm font-medium rounded transition-all duration-150 ${
                isActive
                  ? 'text-white'
                  : 'text-blue-200 hover:text-white hover:bg-white/10'
              }`}>
                {link.label}
                {isActive && (
                  <motion.div
                    layoutId="nav-underline"
                    className="absolute bottom-0 left-3 right-3 h-0.5 rounded-t-full bg-white"
                    transition={{ type: 'spring', stiffness: 400, damping: 35 }}
                  />
                )}
              </div>
            )}
          </NavLink>
        ))}
      </div>

      {/* Help button */}
      <button className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium text-blue-200 hover:text-white hover:bg-white/10 transition-all border border-white/20">
        <span className="w-4 h-4 rounded-full border border-current flex items-center justify-center text-[10px]">?</span>
        Help
      </button>
    </nav>
  );
}

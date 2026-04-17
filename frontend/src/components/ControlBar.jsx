import { motion } from 'framer-motion';

export default function ControlBar({
  dataset, onDataset,
  beta, onBeta,
  latentDim,
  playing, onPlayPause, onReset,
  speed, onSpeed,
  advancedMode, onAdvancedMode
}) {
  return (
    <div className="flex-shrink-0 bg-zinc-950 border-b border-zinc-800 p-3 flex items-center justify-between z-40">
      
      {/* Dataset & Architecture Settings */}
      <div className="flex items-center gap-4">
        <div className="flex bg-zinc-900 border border-zinc-800 p-1 rounded-lg shadow-inner">
          {['mnist', 'fashion', 'shapes', 'anomaly'].map(d => (
            <button key={d} onClick={() => onDataset(d)} disabled={playing}
              className={`px-3 py-1.5 text-xs font-bold rounded-md capitalize transition-all ${
                dataset === d 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 disabled:opacity-50'
              }`}>
              {d === 'mnist' ? 'MNIST' : d === 'fashion' ? 'Fashion' : d}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 bg-zinc-900/50 px-4 py-1.5 rounded-lg border border-zinc-800/50">
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-1.5">
            <span className="text-blue-400">Dim</span> {latentDim}D
          </span>
          <div className="w-[1px] h-4 bg-zinc-800" />
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-zinc-500 uppercase">β</span>
            <input type="range" min="0.1" max="10" step="0.1" value={beta} disabled={playing}
              onChange={e => onBeta(parseFloat(e.target.value))}
              className="w-24 accent-blue-500 disabled:opacity-50"
            />
            <span className="mono text-xs font-bold text-zinc-300 w-6">{beta.toFixed(1)}</span>
          </div>
        </div>
      </div>

      {/* Playback Controls */}
      <div className="flex items-center gap-3 px-4 py-1.5 bg-zinc-900/80 rounded-full border border-zinc-800 shadow-inner">
        <button onClick={onReset} className="text-zinc-400 hover:text-red-400 p-1.5 transition-colors" title="Reset Training">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
        </button>
        <button onClick={onPlayPause}
          className={`flex items-center gap-2 px-5 py-1.5 rounded-full text-xs font-bold transition-all shadow-sm ${
            playing ? 'bg-zinc-800 text-indigo-400 hover:bg-zinc-700' : 'bg-emerald-500 text-white hover:bg-emerald-400'
          }`}>
          {playing ? '⏸ Pause' : '▶️ Replay Training'}
        </button>
        <div className="flex gap-1 ml-2">
          {['0.5×', '1×', '2×'].map(s => (
            <button key={s} onClick={() => onSpeed(s)}
              className={`px-2 py-0.5 text-[10px] font-black mono rounded transition-all ${
                speed === s ? 'bg-zinc-700 text-zinc-100' : 'text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300'
              }`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Advanced Toggle */}
      <button onClick={() => onAdvancedMode(!advancedMode)}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all border ${
          advancedMode 
            ? 'bg-blue-500/10 border-blue-500/30 text-blue-400 shadow-inner' 
            : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
        }`}>
        <span>⚗️</span> {advancedMode ? 'Standard View' : 'Advanced Mode'}
      </button>

    </div>
  );
}

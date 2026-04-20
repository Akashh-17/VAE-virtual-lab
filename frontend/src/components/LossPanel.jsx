import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0A0F16] border border-[var(--border-subtle)] rounded shadow-[0_4px_20px_rgba(0,0,0,0.8)] p-2.5 text-[10px] font-['JetBrains_Mono']">
      <div className="font-bold text-[var(--text-dim)] mb-1.5 uppercase tracking-widest border-b border-white/5 pb-1">EPOCH {label}</div>
      {payload.map(p => (
        <div key={p.dataKey} className="flex justify-between gap-6 font-medium mt-1">
          <span style={{ color: p.color }}>{p.name}</span>
          <span className="text-white">{p.value?.toFixed(2)}</span>
        </div>
      ))}
    </div>
  );
}

export default function LossPanel({ history, currentEpoch, onEpochChange }) {
  if (!history || history.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-[var(--accent-cyan)] text-[11px] font-['Space_Grotesk'] font-bold tracking-[0.15em] uppercase outline outline-1 outline-[rgba(0,212,255,0.2)] bg-[rgba(0,212,255,0.02)]">
        <span className="animate-pulse mr-2">●</span> Awaiting telemetry data...
      </div>
    );
  }

  const currentEntry = history[currentEpoch] ?? history[history.length - 1];

  return (
    <div className="h-full flex flex-col bg-[var(--bg-primary)] border-t border-[var(--border-subtle)] relative">
      {/* Decorative header corners */}
      <div className="absolute top-0 right-0 w-[40px] h-[40px] pointer-events-none" style={{
        background: `linear-gradient(135deg, transparent 50%, var(--border-subtle) 100%)`
      }}/>
      <div className="absolute bottom-0 left-0 w-[40px] h-[40px] pointer-events-none" style={{
        background: `linear-gradient(-45deg, transparent 50%, var(--border-subtle) 100%)`
      }}/>

      <div className="flex justify-between items-end px-4 pt-3 flex-shrink-0 z-10">
        <div className="flex items-center gap-2 text-[11px] font-['Space_Grotesk'] font-bold text-white tracking-[0.1em] uppercase">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" strokeWidth="2"><path d="M3 3v18h18"/><path d="M18 9l-5 5-4-4-4 4"/></svg>
          Loss Diagnostics
        </div>
        
        <div className="flex gap-4 items-center text-[9px] font-['JetBrains_Mono'] tracking-widest uppercase text-[var(--text-dim)]">
          <span className="flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-[#0A0F16] border border-white/5">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-cyan)] shadow-[0_0_8px_rgba(0,212,255,0.8)]" />
            Total: <span className="text-white font-bold">{currentEntry?.total_loss?.toFixed(1)}</span>
          </span>
          <span className="flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-[#0A0F16] border border-white/5">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-green)] shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
            Recon: <span className="text-white font-bold">{currentEntry?.recon_loss?.toFixed(1)}</span>
          </span>
          <span className="flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-[#0A0F16] border border-white/5">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-violet)] shadow-[0_0_8px_rgba(139,92,246,0.8)]" />
            KL: <span className="text-white font-bold">{currentEntry?.kl_loss?.toFixed(2)}</span>
          </span>
        </div>
      </div>

      <div className="flex-1 min-h-0 pl-1 pr-6 pb-2 pt-4 relative z-10" style={{ minHeight: '80px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={history}
            margin={{ top: 5, right: 0, left: -25, bottom: 0 }}
            onClick={e => {
              if (e?.activePayload?.[0]) {
                const epoch = e.activePayload[0].payload.epoch;
                onEpochChange?.(epoch - 1);
              }
            }}
          >
            <XAxis
              dataKey="epoch"
              tick={{ fontSize: 9, fill: 'var(--text-dim)', fontFamily: 'JetBrains Mono' }}
              axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
              tickLine={{ stroke: 'rgba(255,255,255,0.1)' }}
            />
            <YAxis
              tick={{ fontSize: 9, fill: 'var(--text-dim)', fontFamily: 'JetBrains Mono' }}
              axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
              tickLine={{ stroke: 'rgba(255,255,255,0.1)' }}
              domain={['auto', 'auto']}
              orientation="left"
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(0,212,255,0.3)', strokeWidth: 1, strokeDasharray: '4 4' }} />

            {/* Grid lines */}
            {history.map((_, i) => i % 10 === 0 && (
              <ReferenceLine key={i} x={i} stroke="rgba(255,255,255,0.03)" strokeWidth={1} />
            ))}

            {/* Epoch cursor scrubber */}
            {currentEpoch != null && (
              <ReferenceLine
                x={currentEntry?.epoch}
                stroke="var(--accent-cyan)"
                strokeWidth={1.5}
                className="drop-shadow-[0_0_5px_rgba(0,212,255,0.8)]"
              />
            )}

            <Line
              type="monotone"
              dataKey="total_loss"
              name="TOTAL"
              stroke="var(--accent-cyan)"
              strokeWidth={1.5}
              dot={false}
              activeDot={{ r: 4, fill: 'var(--bg-primary)', stroke: 'var(--accent-cyan)', strokeWidth: 2 }}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="recon_loss"
              name="RECON"
              stroke="var(--accent-green)"
              strokeWidth={1.5}
              dot={false}
              activeDot={{ r: 3, fill: 'var(--bg-primary)', stroke: 'var(--accent-green)', strokeWidth: 2 }}
              isAnimationActive={false}
              opacity={0.8}
            />
            <Line
              type="monotone"
              dataKey="kl_loss"
              name="KL"
              stroke="var(--accent-violet)"
              strokeWidth={1.5}
              dot={false}
              activeDot={{ r: 3, fill: 'var(--bg-primary)', stroke: 'var(--accent-violet)', strokeWidth: 2 }}
              isAnimationActive={false}
              opacity={0.8}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
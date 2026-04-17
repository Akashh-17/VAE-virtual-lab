import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded shadow-lg p-2.5 text-xs">
      <div className="font-bold text-slate-500 mb-1.5 uppercase tracking-widest">Epoch {label}</div>
      {payload.map(p => (
        <div key={p.dataKey} className="flex justify-between gap-4 font-medium" style={{ color: p.color }}>
          <span>{p.name}</span>
          <span className="mono">{p.value?.toFixed(2)}</span>
        </div>
      ))}
    </div>
  );
}

export default function LossPanel({ history, currentEpoch, onEpochChange }) {
  if (!history || history.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-slate-400 text-xs font-medium">
        No training data — run train.py first
      </div>
    );
  }

  const currentEntry = history[currentEpoch] ?? history[history.length - 1];

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="panel-header flex-shrink-0">
        <span>Training Loss</span>
        <div className="flex gap-4 items-center text-[10px] font-semibold">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" />
            Total: <span className="mono text-slate-700">{currentEntry?.total_loss?.toFixed(1)}</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
            Recon: <span className="mono text-slate-700">{currentEntry?.recon_loss?.toFixed(1)}</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-violet-500 inline-block" />
            KL: <span className="mono text-slate-700">{currentEntry?.kl_loss?.toFixed(2)}</span>
          </span>
        </div>
      </div>

      <div className="flex-1 min-h-0 p-2" style={{ minHeight: '80px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={history}
            margin={{ top: 4, right: 8, left: -20, bottom: 0 }}
            onClick={e => {
              if (e?.activePayload?.[0]) {
                const epoch = e.activePayload[0].payload.epoch;
                onEpochChange?.(epoch - 1);
              }
            }}
          >
            <XAxis
              dataKey="epoch"
              tick={{ fontSize: 9, fill: '#94A3B8' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 9, fill: '#94A3B8' }}
              axisLine={false}
              tickLine={false}
              domain={['auto', 'auto']}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#E2E8F0', strokeWidth: 1 }} />

            {/* Epoch cursor */}
            {currentEpoch != null && (
              <ReferenceLine
                x={currentEntry?.epoch}
                stroke="#2563EB"
                strokeWidth={1.5}
                strokeDasharray="3 3"
              />
            )}

            <Line
              type="monotone"
              dataKey="total_loss"
              name="Total"
              stroke="#2563EB"
              strokeWidth={1.5}
              dot={false}
              activeDot={{ r: 3 }}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="recon_loss"
              name="Recon"
              stroke="#059669"
              strokeWidth={1.5}
              dot={false}
              activeDot={{ r: 3 }}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="kl_loss"
              name="KL"
              stroke="#7C3AED"
              strokeWidth={1.5}
              dot={false}
              activeDot={{ r: 3 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Scrubber */}
      <div className="flex-shrink-0 px-4 pb-3">
        <input
          type="range"
          min={0}
          max={history.length - 1}
          value={currentEpoch ?? history.length - 1}
          onChange={e => onEpochChange?.(parseInt(e.target.value))}
          className="w-full accent-blue-600"
          style={{ height: 4 }}
        />
      </div>
    </div>
  );
}

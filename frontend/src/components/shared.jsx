import { motion } from 'framer-motion';

// Shared loading/error state components used across all pages
export function LoadingSpinner({ text = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className="spinner" />
      <p className="text-sm text-slate-500 font-medium">{text}</p>
    </div>
  );
}

export function ErrorCard({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
        <span className="text-red-600 text-lg">!</span>
      </div>
      <p className="text-sm text-red-600 font-semibold">Error</p>
      <p className="text-xs text-slate-500 max-w-xs text-center">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn-secondary text-xs px-3 py-1.5">
          Retry
        </button>
      )}
    </div>
  );
}

// Renders a 28x28 pixel array to a canvas element
export function renderPixels(canvas, pixels28x28, scale = 4) {
  if (!canvas || !pixels28x28) return;
  const size = 28 * scale;
  canvas.width  = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // Draw each pixel
  for (let row = 0; row < 28; row++) {
    for (let col = 0; col < 28; col++) {
      const val = Math.round((pixels28x28[row]?.[col] ?? 0) * 255);
      ctx.fillStyle = `rgb(${val},${val},${val})`;
      ctx.fillRect(col * scale, row * scale, scale, scale);
    }
  }
}

// Small pixel canvas component
export function PixelCanvas({ pixels, scale = 4, className = '' }) {
  const ref = (canvas) => {
    if (canvas && pixels) renderPixels(canvas, pixels, scale);
  };
  const size = 28 * scale;
  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      style={{ imageRendering: 'pixelated', display: 'block' }}
      className={className}
    />
  );
}

// Digit color map — 10 colors, one per MNIST class
export const DIGIT_COLORS = [
  '#e74c3c', // 0 — red
  '#3498db', // 1 — blue
  '#2ecc71', // 2 — green
  '#e67e22', // 3 — orange
  '#9b59b6', // 4 — purple
  '#1abc9c', // 5 — cyan
  '#e056fd', // 6 — pink
  '#795548', // 7 — brown
  '#8bc34a', // 8 — lime
  '#00838f', // 9 — teal
];

export function DigitBadge({ label }) {
  const color = DIGIT_COLORS[label % 10];
  return (
    <span
      className="inline-flex items-center justify-center w-5 h-5 rounded-full text-white font-bold text-[10px]"
      style={{ background: color }}
    >
      {label}
    </span>
  );
}

// Framer-motion page wrapper
export function PageWrapper({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="h-full overflow-y-auto custom-scrollbar"
    >
      {children}
    </motion.div>
  );
}

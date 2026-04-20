// Resize any HTMLImageElement or canvas to 28x28 grayscale
// Returns a 28x28 array of floats (0-1)
export function preprocessImageTo28x28(source) {
  const canvas = document.createElement('canvas');
  canvas.width = 28;
  canvas.height = 28;
  const ctx = canvas.getContext('2d');
  
  // Draw source (image or canvas) scaled to 28x28
  ctx.drawImage(source, 0, 0, 28, 28);
  
  const imageData = ctx.getImageData(0, 0, 28, 28);
  const pixels = imageData.data;  // RGBA array, length 784*4
  
  const result = [];
  for (let row = 0; row < 28; row++) {
    const rowData = [];
    for (let col = 0; col < 28; col++) {
      const idx = (row * 28 + col) * 4;
      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];
      // Convert to grayscale and normalize 0-1
      const gray = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      rowData.push(gray);
    }
    result.push(rowData);
  }
  return result;  // [[28 floats], [28 floats], ...28 rows]
}

// Render a 28x28 float array onto a canvas element
// canvasElement: the actual DOM canvas
// imageArray: [[28 floats 0-1], ...28 rows]
export function renderImageToCanvas(canvasElement, imageArray, scale=1) {
  if (!canvasElement || !imageArray || !imageArray.length) return;
  const size = 28 * scale;
  canvasElement.width = size;
  canvasElement.height = size;
  const ctx = canvasElement.getContext('2d');
  
  for (let row = 0; row < 28; row++) {
    for (let col = 0; col < 28; col++) {
      const value = imageArray[row][col];
      const brightness = Math.floor(value * 255);
      ctx.fillStyle = `rgb(${brightness},${brightness},${brightness})`;
      ctx.fillRect(col * scale, row * scale, scale, scale);
    }
  }
}

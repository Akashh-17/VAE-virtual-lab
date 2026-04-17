/** api.js — all backend calls in one place */

const BASE = 'http://localhost:8001';

async function req(url, opts = {}) {
  const res = await fetch(BASE + url, opts);
  if (!res.ok) throw new Error(`API ${url} → ${res.status} ${res.statusText}`);
  return res.json();
}

export const api = {
  health:          ()               => req('/health'),
  trainingHistory: (beta="1.0")     => req(`/training_history?beta=${beta}`),
  scatter:         (beta="1.0")     => req(`/scatter?beta=${beta}`),
  samples:         (n = 20, beta="1.0") => req(`/samples?n=${n}&beta=${beta}`),
  grid:            (beta="1.0")     => req(`/grid?beta=${beta}`),
  anomalySamples:  (n = 20, beta="1.0") => req(`/anomaly_samples?n=${n}&beta=${beta}`),

  decode: (z0, z1, beta="1.0") => req('/decode', {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ z0, z1, beta }),
  }),

  encode: (image, beta="1.0") => req('/encode', {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ image, beta }),
  }),
};

export default api;

"""
main.py — FastAPI server for VAE Lab.
Multi-beta support.

Endpoints (spec-compliant):
  GET  /health
  GET  /available_betas
  GET  /training_history?beta=1.0
  GET  /scatter?beta=1.0
  GET  /samples?n=20&beta=1.0
  GET  /grid?beta=1.0
  GET  /anomaly_samples?n=20&beta=1.0
  POST /decode   body: {z0, z1, beta}
  POST /encode   body: {image: [[28x28 floats]], beta}
"""

import json
import os
import random
import sys
from typing import List, Optional

import numpy as np
import torch
import torch.nn.functional as F
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# ─── Local imports ────────────────────────────────────────────────────────────
sys.path.insert(0, os.path.dirname(__file__))
from vae_model import VAE

# ─── Paths ────────────────────────────────────────────────────────────────────
DATA_DIR    = os.path.join(os.path.dirname(__file__), 'data')
DEVICE      = torch.device('cuda' if torch.cuda.is_available() else 'cpu')

REQUIRED_FILES = [
    'training_history.json',
    'final_scatter.json',
    'samples.json',
    'latent_grid.json',
    'anomaly_samples.json',
]

AVAILABLE_BETAS = ["0.1", "1.0", "4.0"]

# ─── In-memory cache ──────────────────────────────────────────────────────────
_models: dict = {}      # beta -> VAE
_data_cache: dict = {}  # beta -> fname -> parsed JSON
_thresholds: dict = {}  # beta -> anomaly threshold

# ─── App ──────────────────────────────────────────────────────────────────────
app = FastAPI(title='VAE Lab API', version='3.0.0')

app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_credentials=False,
    allow_methods=['*'],
    allow_headers=['*'],
)


def _load(filename: str, beta: str):
    """Return parsed JSON from in-memory cache for a given beta."""
    if beta not in _data_cache:
        raise HTTPException(400, f'Invalid beta. Available: {AVAILABLE_BETAS}')
    cache = _data_cache[beta]
    if filename not in cache:
        raise HTTPException(404, f'{filename} not found for beta={beta} — run precompute.py --beta {beta} first.')
    return cache[filename]


# ─── Startup ──────────────────────────────────────────────────────────────────
@app.on_event('startup')
async def startup():
    global _models, _data_cache, _thresholds

    print(f"\nLoading {len(AVAILABLE_BETAS)} VAE models...")

    for beta in AVAILABLE_BETAS:
        float_beta = float(beta)
        weights_path = os.path.join(DATA_DIR, f'vae_beta{beta}.pt')
        beta_data_dir = os.path.join(DATA_DIR, f'beta_{beta}')

        # 1. Load Model
        try:
            m = VAE(latent_dim=2, beta=float_beta).to(DEVICE)
            m.load_state_dict(torch.load(weights_path, map_location=DEVICE, weights_only=True))
            m.eval()
            _models[beta] = m
        except Exception as e:
            print(f'ERROR loading model beta={beta}: {e}')
            continue

        # 2. Load Data
        _data_cache[beta] = {}
        for fname in REQUIRED_FILES:
            path = os.path.join(beta_data_dir, fname)
            if os.path.exists(path):
                with open(path, 'r') as f:
                    _data_cache[beta][fname] = json.load(f)
            else:
                print(f"  WARNING: Missing {fname} for beta={beta}")
        
        # 3. Load Threshold
        thresh_path = os.path.join(beta_data_dir, 'anomaly_threshold.json')
        if os.path.exists(thresh_path):
            with open(thresh_path) as f:
                _thresholds[beta] = json.load(f).get('threshold', 500.0)
        else:
            _thresholds[beta] = 500.0

    print(f"Loaded {len(_models)} VAE models: beta=" + ", ".join(_models.keys()))
    print("All precomputed data loaded into memory.")


# ─── Health / Metadata ────────────────────────────────────────────────────────
@app.get('/health')
def health():
    return {
        'status': 'ok',
        'models_loaded': list(_models.keys()),
        'data_loaded': len(_data_cache) == len(AVAILABLE_BETAS),
        'device': str(DEVICE)
    }

@app.get('/available_betas')
def available_betas():
    return {"betas": AVAILABLE_BETAS}


# ─── Data endpoints ───────────────────────────────────────────────────────────
@app.get('/training_history')
def training_history(beta: str = Query("1.0")):
    return _load('training_history.json', beta)


@app.get('/scatter')
def scatter(beta: str = Query("1.0")):
    return _load('final_scatter.json', beta)


@app.get('/samples')
def samples(n: int = Query(20), beta: str = Query("1.0")):
    data = _load('samples.json', beta)
    indices = random.sample(range(len(data)), min(n, len(data)))
    return [data[i] for i in sorted(indices)]


@app.get('/grid')
def grid(beta: str = Query("1.0")):
    return _load('latent_grid.json', beta)


@app.get('/anomaly_samples')
def anomaly_samples(n: int = Query(20), beta: str = Query("1.0")):
    data = _load('anomaly_samples.json', beta)
    indices = random.sample(range(len(data)), min(n, len(data)))
    return [data[i] for i in sorted(indices)]


# ─── Live inference ───────────────────────────────────────────────────────────
class DecodeRequest(BaseModel):
    z0: float
    z1: float
    beta: str = "1.0"


class EncodeRequest(BaseModel):
    image: List[List[float]]   # 28×28 nested list
    beta: str = "1.0"


@app.post('/decode')
def decode(req: DecodeRequest):
    if req.beta not in _models:
        raise HTTPException(400, f'Invalid beta {req.beta}')
    
    m = _models[req.beta]
    z = torch.tensor([[req.z0, req.z1]], dtype=torch.float32).to(DEVICE)
    with torch.no_grad():
        img = m.decode(z)
    arr = img.squeeze().cpu().numpy()
    return {'image': np.round(arr, 4).tolist()}


@app.post('/encode')
def encode(req: EncodeRequest):
    if req.beta not in _models:
        raise HTTPException(400, f'Invalid beta {req.beta}')
    
    m = _models[req.beta]
    thresh = _thresholds.get(req.beta, 500.0)

    # Flatten 28×28 nested list → (1,1,28,28) tensor
    arr = np.array(req.image, dtype=np.float32)
    if arr.shape != (28, 28):
        raise HTTPException(400, f'Expected 28×28 image, got {arr.shape}')
    t = torch.tensor(arr).unsqueeze(0).unsqueeze(0).to(DEVICE)   # (1,1,28,28)

    with torch.no_grad():
        x_recon, mu, log_var, z = m(t)
        recon_loss = F.binary_cross_entropy(x_recon, t, reduction='sum').item()
        kl_loss    = (-0.5 * torch.sum(1 + log_var - mu.pow(2) - log_var.exp())).item()
        anomaly_score = recon_loss + kl_loss

    return {
        'mu':           [round(float(v), 5) for v in mu.squeeze().cpu()],
        'log_var':      [round(float(v), 5) for v in log_var.squeeze().cpu()],
        'z':            [round(float(v), 5) for v in z.squeeze().cpu()],
        'reconstructed': np.round(x_recon.squeeze().cpu().numpy(), 4).tolist(),
        'recon_loss':   round(recon_loss, 4),
        'kl_loss':      round(kl_loss, 4),
        'anomaly_score': round(anomaly_score, 4),
        'is_anomaly':    anomaly_score > thresh,
    }

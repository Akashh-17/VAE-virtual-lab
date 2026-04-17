"""
anomaly.py — reconstruction-error based anomaly detection.
"""

import json
import os
import numpy as np
import torch
import torch.nn.functional as F

from vae_model import VAE

DEVICE      = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
DATA_DIR    = './data'
WEIGHTS_DIR = './weights'


def compute_anomaly(image_tensor: torch.Tensor, model: VAE) -> dict:
    """
    Run a single 28×28 image through the VAE and return full anomaly metrics.

    Args:
        image_tensor: shape (1, 1, 28, 28)
        model:        trained VAE

    Returns dict with:
        original_image, reconstructed_image, error_heatmap   — all 28×28 lists
        reconstruction_loss, kl_loss, anomaly_score           — floats
        mu, log_var                                            — lists
    """
    model.eval()
    with torch.no_grad():
        image_tensor = image_tensor.to(DEVICE)
        x_recon, mu, log_var, _ = model(image_tensor)

        recon_loss  = F.binary_cross_entropy(x_recon, image_tensor, reduction='sum').item()
        kl_loss     = (-0.5 * torch.sum(1 + log_var - mu.pow(2) - log_var.exp())).item()
        error_map   = torch.abs(x_recon - image_tensor).squeeze()

    return {
        'original_image':      image_tensor.squeeze().cpu().numpy().tolist(),
        'reconstructed_image': x_recon.squeeze().cpu().numpy().tolist(),
        'error_heatmap':       error_map.cpu().numpy().tolist(),
        'reconstruction_loss': round(recon_loss, 4),
        'kl_loss':             round(kl_loss, 4),
        'anomaly_score':       round(recon_loss + kl_loss, 4),
        'mu':      [round(float(v), 5) for v in mu.squeeze().cpu()],
        'log_var': [round(float(v), 5) for v in log_var.squeeze().cpu()],
    }


def get_threshold(default: float = 500.0) -> float:
    path = os.path.join(DATA_DIR, 'anomaly_threshold.json')
    if os.path.exists(path):
        with open(path) as f:
            return json.load(f)['threshold']
    return default

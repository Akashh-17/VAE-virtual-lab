"""
disentangle.py — latent dimension traversal for β-VAE disentanglement analysis.
"""

import numpy as np
import torch

from vae_model import VAE

DEVICE = torch.device('cuda' if torch.cuda.is_available() else 'cpu')


def traverse_dim(model: VAE, latent_dim_total: int, target_dim: int,
                 steps: int = 15, z_range: float = 3.0) -> dict:
    """
    Hold all latent dims at 0, sweep target_dim from -z_range to +z_range.
    Returns decoded images at each step.
    """
    values = np.linspace(-z_range, z_range, steps)
    images = []

    model.eval()
    with torch.no_grad():
        for v in values:
            z_vec = [0.0] * latent_dim_total
            z_vec[target_dim] = float(v)
            z   = torch.tensor([z_vec], dtype=torch.float32).to(DEVICE)
            img = model.decode(z).squeeze().cpu().numpy()
            images.append(np.round(img, 4).tolist())

    return {
        'dim':    target_dim,
        'values': [round(float(v), 3) for v in values],
        'images': images,
    }


def decode_z_vector(model: VAE, z_vec: list) -> list:
    """Decode arbitrary z vector → 28×28 image list."""
    z   = torch.tensor([z_vec], dtype=torch.float32).to(DEVICE)
    with torch.no_grad():
        img = model.decode(z).squeeze().cpu().numpy()
    return np.round(img, 4).tolist()

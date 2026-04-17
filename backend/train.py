"""
train.py — trains all 4 VAE models and saves weights + loss history.

Usage (multi-dataset, original):
    python train.py                         # all datasets, 30 epochs
    python train.py --epochs 50             # more epochs
    python train.py --datasets shapes       # single dataset

Usage (beta-VAE mode, MNIST only):
    python train.py --beta 0.1    -> data/vae_beta0.1.pt
    python train.py --beta 1.0    -> data/vae_beta1.0.pt
    python train.py --beta 4.0    -> data/vae_beta4.0.pt
    python train.py --beta 10.0   -> data/vae_beta10.0.pt
"""

import argparse
import json
import os

import torch
import torch.optim as optim

from datasets import get_anomaly_dataset, get_fashion_mnist, get_mnist, get_shapes
from vae_model import VAE, vae_loss

DEVICE      = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
WEIGHTS_DIR = './weights'
DATA_DIR    = './data'

DATASET_CONFIGS = {
    'mnist': {
        'loader_fn':   get_mnist,
        'latent_dim':  2,
        'beta':        1.0,
        'name':        'MNIST',
        'type':        'Handwritten Digits',
        'focus':       'Latent clustering and image reconstruction',
        'num_classes': 10,
        'image_size':  '28x28',
    },
    'fashion': {
        'loader_fn':   get_fashion_mnist,
        'latent_dim':  2,
        'beta':        1.0,
        'name':        'Fashion-MNIST',
        'type':        'Fashion Items',
        'focus':       'Richer latent topology -- categories overlap at boundaries',
        'num_classes': 10,
        'image_size':  '28x28',
    },
    'shapes': {
        'loader_fn':   get_shapes,
        'latent_dim':  4,          # 4 dims for disentanglement: shape, size, x, y
        'beta':        4.0,        # beta-VAE for disentanglement
        'name':        'Shapes',
        'type':        'Synthetic Geometric Shapes',
        'focus':       'Disentanglement -- each latent dim controls one visual factor',
        'num_classes': 3,
        'image_size':  '28x28',
    },
    'anomaly': {
        'loader_fn':   get_anomaly_dataset,
        'latent_dim':  2,
        'beta':        1.0,
        'name':        'Anomaly Dataset',
        'type':        'MNIST Anomaly Detection',
        'focus':       'Anomaly detection using reconstruction error',
        'num_classes': 2,
        'image_size':  '28x28',
    },
}


# ─── Beta-VAE MNIST training (new mode) ──────────────────────────────────────

def train_beta_mnist(beta: float, epochs: int = 30) -> None:
    """
    Train MNIST VAE with specific beta value.
    Saves weights to data/vae_beta{beta}.pt
    Loss: total_loss = recon_loss + beta * kl_loss  (with KL annealing for first 10 epochs)
    Architecture: exactly from vae_model.py, latent_dim=2
    """
    print(f"\n{'='*60}")
    print(f"  Training MNIST VAE  |  latent_dim=2  beta={beta}  epochs={epochs}")
    print(f"  Device: {DEVICE}")
    print(f"  Output: data/vae_beta{beta}.pt")
    print(f"{'='*60}")

    train_loader, test_loader = get_mnist()
    model     = VAE(latent_dim=2, beta=beta).to(DEVICE)
    optimizer = optim.AdamW(model.parameters(), lr=1e-3, weight_decay=1e-5)
    scheduler = optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=epochs, eta_min=1e-5)

    # Fixed batch for latent-space tracking
    fixed_x, fixed_y = [], []
    collected = 0
    for x, y in test_loader:
        if collected >= 500:
            break
        fixed_x.append(x)
        for val in y:
            fixed_y.append(int(val) if hasattr(val, '__int__') else val)
        collected += x.size(0)
    fixed_x = torch.cat(fixed_x, dim=0)[:500].to(DEVICE)
    fixed_y  = fixed_y[:500]

    final_loss = 0.0

    for epoch in range(1, epochs + 1):
        model.train()
        totals = {'total': 0.0, 'recon': 0.0, 'kl': 0.0}
        n = 0

        # KL annealing: linearly ramp beta over first 10 epochs
        current_beta = beta * min(1.0, epoch / 10)

        for x, _ in train_loader:
            x = x.to(DEVICE)
            optimizer.zero_grad()
            x_recon, mu, log_var, z = model(x)
            loss, recon, kl = vae_loss(x_recon, x, mu, log_var, beta=current_beta)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
            optimizer.step()

            bs = x.size(0)
            totals['total'] += loss.item()  / bs
            totals['recon'] += recon.item() / bs
            totals['kl']    += kl.item()    / bs
            n += 1

        scheduler.step()
        avg = {k: round(v / n, 4) for k, v in totals.items()}
        final_loss = avg['total']

        if epoch % 5 == 0 or epoch == 1:
            print(f"  Epoch {epoch:3d}/{epochs}  total={avg['total']:.2f}  "
                  f"recon={avg['recon']:.2f}  kl={avg['kl']:.2f}  beta={current_beta:.4f}")

    # Save weights to data/
    os.makedirs(DATA_DIR, exist_ok=True)
    weight_path = os.path.join(DATA_DIR, f'vae_beta{beta}.pt')
    torch.save(model.state_dict(), weight_path)
    print(f"  OK Weights -> {weight_path}")
    print(f"\nBeta={beta} training complete. Final loss: {final_loss:.1f}")


# ─── Original multi-dataset training ─────────────────────────────────────────

def train_dataset(name: str, cfg: dict, epochs: int = 30) -> None:
    print(f"\n{'='*60}")
    print(f"  Training {cfg['name']}  |  latent_dim={cfg['latent_dim']}  beta={cfg['beta']}  epochs={epochs}")
    print(f"  Device: {DEVICE}")
    print(f"{'='*60}")

    train_loader, test_loader = cfg['loader_fn']()
    model     = VAE(latent_dim=cfg['latent_dim'], beta=cfg['beta']).to(DEVICE)
    optimizer = optim.AdamW(model.parameters(), lr=1e-3, weight_decay=1e-5)
    scheduler = optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=epochs, eta_min=1e-5)

    # Prepare a fixed batch to observe latent space evolution
    fixed_x, fixed_y = [], []
    collected = 0
    for x, y in test_loader:
        if collected >= 500: break
        fixed_x.append(x)
        for val in y:
            fixed_y.append(int(val) if hasattr(val, '__int__') else val)
        collected += x.size(0)
    fixed_x = torch.cat(fixed_x, dim=0)[:500].to(DEVICE)
    fixed_y = fixed_y[:500]

    history = []

    # Save Epoch 0 (random initialization before training begins)
    model.eval()
    with torch.no_grad():
        _, mu0, _, _ = model(fixed_x)
        scatter0 = [{'mu': [round(float(v), 4) for v in mu0[i].cpu()[:2]], 'label': fixed_y[i]} for i in range(500)]
    history.append({
        'epoch': 0, 'total_loss': 0, 'recon_loss': 0, 'kl_loss': 0, 'beta': 0,
        'scatter': scatter0
    })

    for epoch in range(1, epochs + 1):
        model.train()
        totals = {'total': 0.0, 'recon': 0.0, 'kl': 0.0}
        n = 0

        # KL annealing: linearly ramp beta over first 10 epochs
        current_beta = cfg['beta'] * min(1.0, epoch / 10)

        for x, _ in train_loader:
            x = x.to(DEVICE)
            optimizer.zero_grad()
            x_recon, mu, log_var, z = model(x)
            loss, recon, kl = vae_loss(x_recon, x, mu, log_var, beta=current_beta)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
            optimizer.step()

            bs = x.size(0)
            totals['total'] += loss.item()  / bs
            totals['recon'] += recon.item() / bs
            totals['kl']    += kl.item()    / bs
            n += 1

        scheduler.step()

        # Evaluate latent space snapshot for animation
        model.eval()
        with torch.no_grad():
            _, mu_val, _, _ = model(fixed_x)
            scatter_val = [{'mu': [round(float(v), 4) for v in mu_val[i].cpu()[:2]], 'label': fixed_y[i]} for i in range(500)]

        avg = {k: round(v / n, 4) for k, v in totals.items()}
        history.append({
            'epoch':      epoch,
            'total_loss': avg['total'],
            'recon_loss': avg['recon'],
            'kl_loss':    avg['kl'],
            'beta':       round(current_beta, 4),
            'scatter':    scatter_val
        })

        if epoch % 5 == 0 or epoch == 1:
            print(f"  Epoch {epoch:3d}/{epochs}  total={avg['total']:.2f}  "
                  f"recon={avg['recon']:.2f}  kl={avg['kl']:.2f}  beta={current_beta:.2f}")

    # Save model weights
    os.makedirs(WEIGHTS_DIR, exist_ok=True)
    weight_path = os.path.join(WEIGHTS_DIR, f'{name}.pt')
    torch.save(model.state_dict(), weight_path)
    print(f"  OK Weights -> {weight_path}")

    # Save loss history
    os.makedirs(DATA_DIR, exist_ok=True)
    hist_path = os.path.join(DATA_DIR, f'{name}_history.json')
    with open(hist_path, 'w') as f:
        json.dump(history, f)
    print(f"  OK History -> {hist_path}  ({len(history)} epochs)")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--epochs',   type=int, default=30)
    parser.add_argument('--datasets', nargs='+', default=list(DATASET_CONFIGS),
                        choices=list(DATASET_CONFIGS))
    parser.add_argument('--latent_dim', type=int, default=None, help='Override latent dimension')
    parser.add_argument('--beta', type=float, default=None,
                        help='Beta (KL weight) — if provided, trains MNIST only with this beta')
    args = parser.parse_args()

    # ── Beta-VAE mode: train MNIST with specified beta ──
    if args.beta is not None:
        train_beta_mnist(beta=args.beta, epochs=args.epochs)
        return

    # ── Original mode: train all (or selected) datasets ──
    for name in args.datasets:
        cfg = DATASET_CONFIGS[name]

        # Apply command-line overrides if provided
        if args.latent_dim is not None:
            cfg['latent_dim'] = args.latent_dim

        train_dataset(name, cfg, epochs=args.epochs)

    print('\nOK Training complete!  Next: python precompute.py')


if __name__ == '__main__':
    main()

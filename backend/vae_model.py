"""
VAE Model — explicit implementation (no black-box abstractions).
Encoder → Sampling (reparameterization) → Decoder → VAE
"""

import torch
import torch.nn as nn
import torch.nn.functional as F


class Encoder(nn.Module):
    """Convolutional encoder: image → (mu, log_var)"""

    def __init__(self, latent_dim: int = 2):
        super().__init__()
        self.conv = nn.Sequential(
            nn.Conv2d(1, 32, kernel_size=3, stride=2, padding=1),   # 14×14
            nn.BatchNorm2d(32),
            nn.ReLU(),
            nn.Conv2d(32, 64, kernel_size=3, stride=2, padding=1),  # 7×7
            nn.BatchNorm2d(64),
            nn.ReLU(),
        )
        self.flatten = nn.Flatten()
        self.fc = nn.Sequential(
            nn.Linear(64 * 7 * 7, 256),
            nn.ReLU(),
        )
        self.fc_mu = nn.Linear(256, latent_dim)
        self.fc_log_var = nn.Linear(256, latent_dim)

    def forward(self, x: torch.Tensor):
        h = self.conv(x)
        h = self.flatten(h)
        h = self.fc(h)
        mu = self.fc_mu(h)
        log_var = self.fc_log_var(h)
        return mu, log_var


class Sampling(nn.Module):
    """Reparameterization trick: z = mu + eps * std,  eps ~ N(0,1)"""

    def forward(self, mu: torch.Tensor, log_var: torch.Tensor) -> torch.Tensor:
        std = torch.exp(0.5 * log_var)
        eps = torch.randn_like(std)        # <-- randomness lives here, not in z
        z = mu + eps * std
        return z


class Decoder(nn.Module):
    """Transposed-conv decoder: z → reconstructed 28×28 image (sigmoid output)"""

    def __init__(self, latent_dim: int = 2):
        super().__init__()
        self.fc = nn.Sequential(
            nn.Linear(latent_dim, 256),
            nn.ReLU(),
            nn.Linear(256, 64 * 7 * 7),
            nn.ReLU(),
        )
        self.deconv = nn.Sequential(
            nn.ConvTranspose2d(64, 32, kernel_size=4, stride=2, padding=1),  # 14×14
            nn.BatchNorm2d(32),
            nn.ReLU(),
            nn.ConvTranspose2d(32, 1, kernel_size=4, stride=2, padding=1),   # 28×28
            nn.Sigmoid(),
        )

    def forward(self, z: torch.Tensor) -> torch.Tensor:
        h = self.fc(z)
        h = h.view(-1, 64, 7, 7)
        return self.deconv(h)


class VAE(nn.Module):
    """Full VAE: forward() returns (x_reconstructed, mu, log_var, z)"""

    def __init__(self, latent_dim: int = 2, beta: float = 1.0):
        super().__init__()
        self.latent_dim = latent_dim
        self.beta = beta
        self.encoder = Encoder(latent_dim)
        self.sampling = Sampling()
        self.decoder = Decoder(latent_dim)

    def forward(self, x: torch.Tensor):
        mu, log_var = self.encoder(x)
        z = self.sampling(mu, log_var)
        x_recon = self.decoder(z)
        return x_recon, mu, log_var, z

    def encode(self, x: torch.Tensor):
        mu, log_var = self.encoder(x)
        z = self.sampling(mu, log_var)
        return mu, log_var, z

    def decode(self, z: torch.Tensor) -> torch.Tensor:
        return self.decoder(z)


def vae_loss(x_recon, x, mu, log_var, beta: float = 1.0):
    """
    ELBO loss = Reconstruction loss (BCE) + β * KL divergence

    reconstruction_loss = -E[log p(x|z)]  (binary cross-entropy, sum reduction)
    kl_loss             = -0.5 * sum(1 + log_var - mu² - exp(log_var))
    total_loss          = reconstruction_loss + beta * kl_loss
    """
    reconstruction_loss = F.binary_cross_entropy(x_recon, x, reduction='sum')
    kl_loss = -0.5 * torch.sum(1 + log_var - mu.pow(2) - log_var.exp())
    total_loss = reconstruction_loss + beta * kl_loss
    return total_loss, reconstruction_loss, kl_loss

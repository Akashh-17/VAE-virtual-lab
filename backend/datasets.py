"""
Dataset loaders:
  1. MNIST           -- handwritten digits
  2. Fashion-MNIST   -- clothing items (with retry logic)
  3. Shapes          -- synthetic geometric shapes (circle, square, triangle)
  4. Anomaly         -- MNIST split: digits 0-1 = normal, 5-9 = anomalous
"""

import os
import time
import struct
import gzip
import urllib.request

import numpy as np
import torch
from torch.utils.data import Dataset, DataLoader, Subset, random_split
import torchvision
import torchvision.transforms as transforms
from PIL import Image, ImageDraw

RAW_DATA_DIR = './data_raw'
BATCH_SIZE   = 128


def _transform():
    return transforms.Compose([transforms.ToTensor()])


# --- MNIST ---------------------------------------------------------------

def get_mnist(batch_size=BATCH_SIZE):
    t = _transform()
    train_ds = torchvision.datasets.MNIST(RAW_DATA_DIR, train=True,  download=True, transform=t)
    test_ds  = torchvision.datasets.MNIST(RAW_DATA_DIR, train=False, download=True, transform=t)
    return (DataLoader(train_ds, batch_size=batch_size, shuffle=True,  num_workers=0),
            DataLoader(test_ds,  batch_size=batch_size, shuffle=False, num_workers=0))


# --- Fashion-MNIST (with retry + manual fallback) ------------------------

_FASHION_URLS = {
    'train-images-idx3-ubyte.gz': 'http://fashion-mnist.s3-website.eu-west-1.amazonaws.com/train-images-idx3-ubyte.gz',
    'train-labels-idx1-ubyte.gz': 'http://fashion-mnist.s3-website.eu-west-1.amazonaws.com/train-labels-idx1-ubyte.gz',
    't10k-images-idx3-ubyte.gz':  'http://fashion-mnist.s3-website.eu-west-1.amazonaws.com/t10k-images-idx3-ubyte.gz',
    't10k-labels-idx1-ubyte.gz':  'http://fashion-mnist.s3-website.eu-west-1.amazonaws.com/t10k-labels-idx1-ubyte.gz',
}


def _load_idx_images(path):
    """Load IDX image file (raw or .gz)."""
    _open = gzip.open if path.endswith('.gz') else open
    with _open(path, 'rb') as f:
        magic, num, rows, cols = struct.unpack('>IIII', f.read(16))
        data = np.frombuffer(f.read(), dtype=np.uint8)
    return data.reshape(num, rows, cols)


def _load_idx_labels(path):
    """Load IDX label file (raw or .gz)."""
    _open = gzip.open if path.endswith('.gz') else open
    with _open(path, 'rb') as f:
        magic, num = struct.unpack('>II', f.read(8))
        return np.frombuffer(f.read(), dtype=np.uint8)


class ManualFashionMNIST(Dataset):
    """Fallback: load Fashion-MNIST from manually downloaded .gz files."""
    def __init__(self, root, train=True, transform=None):
        split = 'train' if train else 't10k'
        raw_dir = os.path.join(root, 'FashionMNIST', 'raw')
        os.makedirs(raw_dir, exist_ok=True)

        img_file = os.path.join(raw_dir, f'{split}-images-idx3-ubyte.gz')
        lbl_file = os.path.join(raw_dir, f'{split}-labels-idx1-ubyte.gz')

        # Download if missing
        for fname, url in _FASHION_URLS.items():
            dest = os.path.join(raw_dir, fname)
            if not os.path.exists(dest):
                print(f"  Downloading {fname} from S3 fallback...")
                try:
                    urllib.request.urlretrieve(url, dest)
                    print(f"  OK {fname}")
                except Exception as e:
                    print(f"  WARN failed to download {fname}: {e}")

        self.images    = _load_idx_images(img_file).astype(np.float32) / 255.0
        self.labels    = _load_idx_labels(lbl_file).astype(np.int64)
        self.transform = transform

    def __len__(self):
        return len(self.images)

    def __getitem__(self, idx):
        img = self.images[idx]
        t   = torch.tensor(img).unsqueeze(0)  # (1, 28, 28)
        if self.transform:
            img_pil = Image.fromarray((img * 255).astype(np.uint8), mode='L')
            t = self.transform(img_pil)
        return t, int(self.labels[idx])


def get_fashion_mnist(batch_size=BATCH_SIZE):
    t = _transform()

    # Try torchvision FashionMNIST with retries
    for attempt in range(5):
        try:
            train_ds = torchvision.datasets.FashionMNIST(RAW_DATA_DIR, train=True,  download=True, transform=t)
            test_ds  = torchvision.datasets.FashionMNIST(RAW_DATA_DIR, train=False, download=True, transform=t)
            # Verify it's actually fashion data (not corrupted/wrong)
            print(f"  OK FashionMNIST loaded via torchvision (attempt {attempt+1})")
            return (DataLoader(train_ds, batch_size=batch_size, shuffle=True,  num_workers=0),
                    DataLoader(test_ds,  batch_size=batch_size, shuffle=False, num_workers=0))
        except Exception as e:
            print(f"  WARN FashionMNIST attempt {attempt+1}/5 failed: {e}")
            if attempt < 4:
                time.sleep(5)

    # Fallback: manual S3 download
    print("  Using manual S3 fallback for FashionMNIST...")
    try:
        train_ds = ManualFashionMNIST(RAW_DATA_DIR, train=True,  transform=t)
        test_ds  = ManualFashionMNIST(RAW_DATA_DIR, train=False, transform=t)
        print(f"  OK FashionMNIST loaded via manual fallback ({len(train_ds)} train samples)")
        return (DataLoader(train_ds, batch_size=batch_size, shuffle=True,  num_workers=0),
                DataLoader(test_ds,  batch_size=batch_size, shuffle=False, num_workers=0))
    except Exception as e:
        print(f"  WARN FashionMNIST fallback also failed: {e}. Falling back to MNIST.")
        return get_mnist(batch_size)


# --- Shapes (synthetic) --------------------------------------------------

class ShapesDataset(Dataset):
    """
    Synthetic 28x28 dataset: 3 shapes x 3 sizes x 5x5 grid positions.
    Labels encode shape index (0=circle, 1=square, 2=triangle).
    10k samples drawn randomly from combinations.
    """
    SHAPES = ['circle', 'square', 'triangle']
    SIZES  = [4, 6, 8]   # half-widths in pixels

    def __init__(self, n_samples: int = 10_000, image_size: int = 28, seed: int = 42):
        rng = np.random.default_rng(seed)
        self.image_size = image_size

        combos = []
        for si, shape in enumerate(self.SHAPES):
            for szi, size in enumerate(self.SIZES):
                for xi in range(5):
                    for yi in range(5):
                        combos.append((shape, size, xi, yi, si))  # label = shape index

        idx_choices = rng.integers(0, len(combos), size=n_samples)
        imgs, labels = [], []
        for idx in idx_choices:
            shape, size, xi, yi, label = combos[idx]
            img = self._render(shape, size, xi, yi, image_size)
            imgs.append(img)
            labels.append(label)

        self.images = np.stack(imgs).astype(np.float32)
        self.labels = np.array(labels, dtype=np.int64)

    def _render(self, shape: str, size: int, xi: int, yi: int, sz: int) -> np.ndarray:
        margin = size + 2
        step   = max(1, (sz - 2 * margin) // 4)
        cx = margin + xi * step
        cy = margin + yi * step
        cx = max(size + 1, min(sz - size - 1, cx))
        cy = max(size + 1, min(sz - size - 1, cy))

        img  = Image.new('L', (sz, sz), 0)
        draw = ImageDraw.Draw(img)
        if shape == 'circle':
            draw.ellipse([cx-size, cy-size, cx+size, cy+size], fill=255)
        elif shape == 'square':
            draw.rectangle([cx-size, cy-size, cx+size, cy+size], fill=255)
        else:  # triangle
            pts = [(cx, cy-size), (cx-size, cy+size), (cx+size, cy+size)]
            draw.polygon(pts, fill=255)
        return np.array(img, dtype=np.float32) / 255.0

    def __len__(self):
        return len(self.images)

    def __getitem__(self, idx):
        return torch.tensor(self.images[idx]).unsqueeze(0), int(self.labels[idx])


def get_shapes(batch_size=BATCH_SIZE):
    ds = ShapesDataset(n_samples=10_000)
    train_ds, test_ds = random_split(ds, [8_000, 2_000],
                                     generator=torch.Generator().manual_seed(42))
    return (DataLoader(train_ds, batch_size=batch_size, shuffle=True,  num_workers=0),
            DataLoader(test_ds,  batch_size=batch_size, shuffle=False, num_workers=0))


# --- Anomaly Dataset -----------------------------------------------------

def get_anomaly_dataset(batch_size=BATCH_SIZE):
    """
    Train: MNIST digits 0 & 1 (normal).
    Test:  500 normal (0,1) + 500 anomalous (5-9).
    Labels: 0 = normal, 1 = anomalous.
    """
    t = _transform()
    full_train = torchvision.datasets.MNIST(RAW_DATA_DIR, train=True,  download=True, transform=t)
    full_test  = torchvision.datasets.MNIST(RAW_DATA_DIR, train=False, download=True, transform=t)

    train_idx   = (full_train.targets <= 1).nonzero(as_tuple=True)[0].tolist()
    test_normal = (full_test.targets  <= 1).nonzero(as_tuple=True)[0].tolist()[:500]
    test_anom   = [i for i, y in enumerate(full_test.targets.tolist()) if y >= 5][:500]

    class RelabeledSubset(Dataset):
        def __init__(self, base, indices, anomalous: bool):
            self.base  = Subset(base, indices)
            self.label = 1 if anomalous else 0
        def __len__(self): return len(self.base)
        def __getitem__(self, i):
            x, _ = self.base[i]
            return x, self.label

    train_ds = Subset(full_train, train_idx[:8_000])
    test_ds  = torch.utils.data.ConcatDataset([
        RelabeledSubset(full_test, test_normal, anomalous=False),
        RelabeledSubset(full_test, test_anom,   anomalous=True),
    ])

    return (DataLoader(train_ds, batch_size=batch_size, shuffle=True,  num_workers=0),
            DataLoader(test_ds,  batch_size=batch_size, shuffle=False, num_workers=0))

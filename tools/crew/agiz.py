# Tarık'ın portresinde dişler görünür; oyunda ağız hep açık kalmasın diye yüz dik çevrilir ve ağız kapalı gülümsemeye getirilir.
# python3 tools/crew/agiz.py PORTRE.png  → tools/crew/yuz_tarik.png
import sys, os, numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
im = np.asarray(Image.open(sys.argv[1]).convert('RGB').rotate(17, Image.BICUBIC, center=(735, 290)).crop((425, -10, 1045, 610))).astype(float); H, W = im.shape[:2]; X, Y = np.meshgrid(np.arange(W), np.arange(H)); x = np.arange(W)
up = np.interp(x, [230, 253, 262, 277, 300, 325, 347, 362, 375, 389, 410], [365, 365, 363, 360.5, 359.5, 359.5, 360.5, 362.5, 366, 371.5, 371]); lo = np.interp(x, [230, 253, 262, 270, 285, 305, 328, 347, 367, 380, 389, 410], [365, 367, 376, 381, 387.5, 390.5, 391.5, 390, 386, 378, 372.5, 371])
sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); g = np.maximum(lo - up, 0); t = np.clip((x - 253) / 136, 0, 1); se = np.clip(365 + 6 * t + 8.5 * np.sin(np.pi * t) ** .8, up, np.maximum(up, lo))   # dudakların birleştiği, ortada aşağı inen çizgi
A = se - up; B = lo - se; Bs = gaussian_filter(B, 28); Bs *= B.max() * .92 / Bs.max(); As = gaussian_filter(A, 12); D = np.zeros((H, W)); y = np.arange(H)
for i in range(W):
    a = sm(se[i] - 52, se[i] - 12, y); k = sm(se[i] + 18, se[i] + 75, y); hi = -(A[i] * sm(se[i] - 30, se[i] - 8, y) + As[i] * (1 - sm(se[i] - 30, se[i] - 8, y))) * a; dn = B[i] * (1 - k) + Bs[i] * k; D[:, i] = np.where(y > se[i], dn, hi)
o = np.stack([map_coordinates(im[..., c], [Y + D, X], order=1, mode='nearest') for c in range(3)], 2); s = (np.exp(-((Y - se[None] - .2) / 1.5) ** 2) * sm(248, 262, X) * (1 - sm(380, 394, X)))[..., None] * .62; o = o * (1 - s) + np.array([70, 28, 28]) * s
Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)).resize((384, 384), Image.LANCZOS).save(os.path.join(os.path.dirname(__file__), 'yuz_tarik.png'))

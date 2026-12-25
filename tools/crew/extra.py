# Portresi henüz olmayan mürettebat (Nehir, Tarık): MakeHuman (CC0) gövdesi, saç ve kıyafet boyanıp oyunun biçimine çevrilir.
# Portre fotoğrafı gelince faces.py + build.py yoluna geçer.  python3 tools/crew/extra.py KAYNAK_KLASOR
import sys, os, numpy as np
from PIL import Image
SRC = sys.argv[1]; sys.argv = [sys.argv[0], SRC, 'yok']
import build as B
from glb import Glb
jpg, sm = B.jpg, B.sm
rgb = lambda im, s=None: np.asarray((im.convert('RGB') if s is None else im.convert('RGB').resize((s, s), Image.LANCZOS))).astype(float)
class H0:      # epaulettes/tint için gereken en az bilgi
    def __init__(s, G): s.G = G
def paint(m, look, P=None, S=1024):
    P = m['P'] if P is None else P; base = rgb(m['img'], S); T, Bc, _ = B.raster(m['UV'] * S, np.zeros(len(P)), m['I'], S, S); ok = T >= 0; X = (P[m['I'][T[ok]]] * Bc[ok][:, :, None]).sum(1); L = base.mean(2)
    lf = B.gaussian_filter(np.where(ok, L, 0), 16) / np.maximum(B.gaussian_filter(ok.astype(float), 16), 1e-3); det = np.clip((L + 14) / (lf + 14), .6, 1.18)[ok]; c, keep = look(X, base[ok]); out = base.copy(); out[ok] = np.where(keep[:, None], base[ok], c * det[:, None])
    pad = B.cv2.inpaint(np.clip(out, 0, 255).astype(np.uint8), (~ok).astype(np.uint8), 2, B.cv2.INPAINT_TELEA) if S <= 1024 else out; return jpg(B.cv2.resize(pad, (768, 768), interpolation=B.cv2.INTER_AREA), 86)
def brow(m, col): a = np.asarray(m['img'].convert('RGBA').resize((128, 128))).copy(); a[..., :3] = col; return dict(m, mat=dict(ad='kas', cut=.35, double=True), img=B.webp(Image.fromarray(a), 90))
def soft(m): P = m['P'].copy(); a = np.abs(P[:, 0]); P[:, 1] += .0055 * (1 - np.clip(a / .034, 0, 1.6)) + .001; return dict(m, P=P)   # çatık kaş gevşer
def skin(m, mul, S=768): return jpg(np.clip(rgb(m['img'], S) * mul, 0, 255), 90)
def out(who, G, parts): os.makedirs('/tmp/ch/out', exist_ok=True); print(who, G.save(f'/tmp/ch/out/{who}.glb', parts) // 1024, 'KB', [p['name'] for p in parts])
def nehir():
    G = Glb(f'{SRC}/f2_casual.glb'); F = Glb(f'{SRC}/f1_casual.glb'); M = G.meshes; h, f = G.bone['Head'], F.bone['Head']; b = M['base.001']; fb = F.meshes['base.001']
    top = lambda q, hb: q['P'][:, 1].max() - hb[1]; k = top(b, h) / top(fb, f); hair = dict(F.meshes['ponytail01.001']); hair['P'] = (hair['P'] - f) * k * [1.03, 1.0, 1.03] + h
    J = [G.joints.index(n) if n in G.joints else 0 for n in F.joints]; hair['J'] = np.array(J)[hair['J']]
    pel = G.bone['pelvis'][1]; sh = G.bone['spine_03'][1]
    def look(X, r): y = X[:, 1]; blue = r[:, 2] > r[:, 0] + 12; pants = y < pel + .035; c = np.where(pants[:, None], [30., 32, 42], [34., 42, 70]); c = np.where(((np.abs(y - pel - .035) < .014))[:, None], [18., 18, 20], c); return c, np.zeros(len(X), bool)
    s = M['female_casualsuit01.001']; e = B.epaulettes(H0(G), s['P'], None)
    out('nehir', G, [dict(b, mat=dict(ad='skin', rough=.62), img=skin(b, [.97, .90, .84])), dict(M['low-poly.001'], mat=dict(ad='eye', rough=.4), img=jpg(rgb(M['low-poly.001']['img']) * [.75, .7, .65], 90)), dict(s, mat=dict(ad='kiyafet', rough=.9), img=paint(s, look)),
        dict(M['shoes04.001'], mat=dict(ad='ayakkabi', rough=.8), img=jpg(rgb(M['shoes04.001']['img'], 256) * .6, 84)), dict(hair, mat=dict(ad='sac', cut=.42, double=True), img=B.tint_hair(hair['img'], (52, 35, 26), (86, 59, 43), 31)), brow(soft(M['eyebrow002.001']), (74, 52, 40)), brow(M['eyelashes01.001'], (20, 14, 12)), e])
def tarik():
    G = Glb(f'{SRC}/m1_work.glb'); M = G.meshes; b = M['base.001']; s = next(v for k, v in M.items() if 'suit' in k)
    def look(X, r): shirt = r.mean(1) > 205; c = np.where(shirt[:, None], [196., 60, 44], [52., 74, 92]); return c, np.zeros(len(X), bool)
    hr = next(v for k, v in M.items() if any(q in k for q in ('short', 'hair', 'afro', 'curl'))) if any(any(q in k for q in ('short', 'hair', 'afro', 'curl')) for k in M) else None; sho = next(v for k, v in M.items() if 'shoes' in k); eb = next(v for k, v in M.items() if 'eyebrow' in k)
    out('tarik', G, [dict(b, mat=dict(ad='skin', rough=.62), img=skin(b, [.95, .87, .80])), dict(M['low-poly.001'], mat=dict(ad='eye', rough=.4), img=jpg(rgb(M['low-poly.001']['img']) * [.8, .72, .66], 90)), dict(s, mat=dict(ad='kiyafet', rough=.9), img=paint(s, look)),
        dict(sho, mat=dict(ad='ayakkabi', rough=.8), img=jpg(rgb(sho['img'], 256) * .7, 84)), dict(hr, mat=dict(ad='sac', cut=.42, double=True), img=B.tint_hair(hr['img'], (34, 25, 20), (62, 45, 33), 33)), brow(eb, (26, 18, 14)), brow(M['eyelashes01.001'], (16, 12, 10))])
if __name__ == '__main__': nehir(); tarik()

# Nehir (portreli, kadın gövdesi) ve portresi henüz olmayan Tarık: MakeHuman (CC0) gövdesi, saç ve kıyafet boyanıp oyunun biçimine çevrilir.
# Portre fotoğrafı gelince faces.py + build.py yoluna geçer.  python3 tools/crew/extra.py KAYNAK_KLASOR
import sys, os, numpy as np
from PIL import Image
SRC = sys.argv[1]; KIM = sys.argv[2:]; sys.argv = [sys.argv[0], SRC, 'yok']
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
def collar(H, G, S):   # gömlek yakası: boynun çevresinden dolanıp önde iki uçla açılır
    nk = G.bone['neck_01']; NA, P, U, I = 48, [], [], []; near = B.cKDTree(S[:, [0, 2]][S[:, 1] > nk[1] - .16]); Y = S[:, 1][S[:, 1] > nk[1] - .16]
    ys = lambda x, z: Y[near.query([x, z], k=6)[1]].max()
    gs = np.linspace(-2.55, 2.55, NA + 1); sm1 = lambda v: B.gaussian_filter(np.array(v), 3, mode='nearest')
    def ring(g): fr = B.sm(1.0, 2.55, abs(g)); d = np.array([np.sin(g), 0, -np.cos(g)]); c = np.array([0, 0, nk[2] + .008 + .012 * fr]); r = .060 + .006 * fr; a = c + d * r; return a, a + d * (.026 + .030 * fr ** 2.2) + np.array([np.sign(g) * .010 * fr, 0, 0])
    YA = sm1([ys(ring(g)[0][0], ring(g)[0][2]) for g in gs]); YO = sm1([ys(ring(g)[1][0], ring(g)[1][2]) for g in gs])
    for i in range(NA + 1):
        g = -2.55 + 5.1 * i / NA; fr = B.sm(1.0, 2.55, abs(g)); d = np.array([np.sin(g), 0, -np.cos(g)]); c = np.array([0, 0, nk[2] + .008 + .012 * fr]); r = .060 + .006 * fr; w = .026 + .030 * fr ** 2.2
        a = c + d * r * [1.0, 1, 1]; t = a + d * .004; o = a + d * w + np.array([np.sign(g) * .010 * fr, 0, 0]); ya, yo = YA[i], YO[i]; h = .022 - .008 * fr
        a[1] = ya - .004; t[1] = ya + h; m = (t + o) / 2; o[1] = yo + .004; m[1] = (t[1] + o[1]) / 2 + .006
        for j, q in enumerate((a, t, m, o)): P.append(q); U.append((i / NA, j / 3))
    for i in range(NA):
        for j in range(3): x = i * 4 + j; I += [(x, x + 1, x + 4), (x + 1, x + 5, x + 4)]
    P, U, I = np.array(P), np.array(U, float), np.array(I); t = np.zeros((64, 64, 3)) + [206, 208, 214]; t[58:61] = [176, 178, 186]; J = np.zeros((len(P), 4), int); J[:, 0] = G.joints.index('spine_03'); J[:, 1] = G.joints.index('neck_01'); W = np.zeros((len(P), 4)); W[:, 0] = .75; W[:, 1] = .25
    return dict(name='yaka', P=P, N=B.smooth_normals(P, I), UV=U, J=J, W=W, I=I, mat=dict(ad='yaka', rough=.9, double=True), img=jpg(t, 90))
def nehir():   # portresi var: yüzü build.py'deki yolla portreye oturur, üstünde beyaz zabit gömleği
    H = B.Head('nehir'); G = H.G; F = Glb(f'{SRC}/f1_casual.glb'); M = G.meshes; h, f = G.bone['Head'], F.bone['Head']; b = M['base.001']; fb = F.meshes['base.001']
    top = lambda q, hb: q['P'][:, 1].max() - hb[1]; k = top(b, h) / top(fb, f); hair = dict(F.meshes['ponytail01.001']); hair['P'] = (hair['P'] - f) * k * [1.03, 1.0, 1.03] + h
    J = [G.joints.index(n) if n in G.joints else 0 for n in F.joints]; hair['J'] = np.array(J)[hair['J']]
    H.c['beard'] = None; H.c['tuy'] = lambda u, v, X: B.el(u, v, 450, 835, 105, 44); H.c['kafa'] = (B.pts(hair), np.array([20, 14, 12.])); t = H.texture(); P = H.warp(b['P']); hair['P'] = H.warp(hair['P'])
    pel = G.bone['pelvis'][1]; sp = G.bone['spine_03'][1]
    def look(X, r):
        y = X[:, 1]; pants = y < pel + .035; c = np.where(pants[:, None], [27., 29, 38], [206., 208, 214]); on = (X[:, 2] > 0) & ~pants & (np.abs(X[:, 0]) < .2)
        ln = lambda d, w: np.clip(1 - np.abs(d) / w, 0, 1)
        c = c * (1 - .22 * (ln(np.abs(X[:, 0]) - .016, .0022) * on))[:, None]
        for x0 in (-.078, .078):      # göğüs cepleri
            q = np.maximum(np.abs(X[:, 0] - x0) / .036, np.abs(y - sp - .018) / .042); c = c * (1 - .25 * (ln((q - 1) * .04, .0024) * on))[:, None]; c = c * (1 - .2 * (ln(y - sp - .034, .002) * (q < 1) * on))[:, None]
        for n in range(6): d = np.hypot(X[:, 0], y - (sp + .07 - n * .062)); c = np.where(((d < .0055) & on)[:, None], [168., 170, 176], c)
        nk = G.bone['neck_01'][1]; v = on & (np.abs(X[:, 0]) < .040 * np.clip((y - (sp + .098)) / (nk - sp - .098), 0, 1.3)); c = np.where(v[:, None], H.sk * .93, c)   # açık yaka
        c = np.where((np.abs(y - pel - .035) < .014)[:, None], [18., 18, 20], c); return c, np.zeros(len(X), bool)
    s = M['female_casualsuit01.001']; e = B.epaulettes(H0(G), s['P'], None, (.5, .67, .84))
    ey, br, el, sh = M['low-poly.001'], M['eyebrow002.001'], M['eyelashes01.001'], M['shoes04.001']; W = lambda m: dict(m, P=H.warp(m['P'])); si = rgb(sh['img'], 256) * .6; T, Bc, _ = B.raster(sh['UV'] * 256, np.zeros(len(sh['P'])), sh['I'], 256, 256); ok = T >= 0; yy = (sh['P'][sh['I'][T[ok]]] * Bc[ok][:, :, None]).sum(1)[:, 1]; q = si[ok]; q[yy > .085] = [24, 26, 34]; si[ok] = q   # ayakkabı koncu paçadan görünmesin
    out('nehir', G, [dict(b, P=P, mat=dict(ad='skin', rough=.62), img=jpg(B.cv2.resize(t.astype(np.float32), (1024, 1024)), 88)), dict(W(ey), mat=dict(ad='eye', rough=.4), img=jpg(rgb(ey['img']), 90)), dict(s, mat=dict(ad='kiyafet', rough=.9), img=paint(s, look)),
        dict(sh, mat=dict(ad='ayakkabi', rough=.8), img=jpg(si, 84)), dict(hair, mat=dict(ad='sac', cut=.42, double=True), img=B.tint_hair(hair['img'], (24, 17, 14), (62, 44, 35), 31)), e, collar(H, G, s['P'])])
def tarik():
    G = Glb(f'{SRC}/m1_work.glb'); M = G.meshes; b = M['base.001']; s = next(v for k, v in M.items() if 'suit' in k)
    def look(X, r): shirt = r.mean(1) > 205; c = np.where(shirt[:, None], [196., 60, 44], [52., 74, 92]); return c, np.zeros(len(X), bool)
    hr = next(v for k, v in M.items() if any(q in k for q in ('short', 'hair', 'afro', 'curl'))) if any(any(q in k for q in ('short', 'hair', 'afro', 'curl')) for k in M) else None; sho = next(v for k, v in M.items() if 'shoes' in k); eb = next(v for k, v in M.items() if 'eyebrow' in k)
    out('tarik', G, [dict(b, mat=dict(ad='skin', rough=.62), img=skin(b, [.95, .87, .80])), dict(M['low-poly.001'], mat=dict(ad='eye', rough=.4), img=jpg(rgb(M['low-poly.001']['img']) * [.8, .72, .66], 90)), dict(s, mat=dict(ad='kiyafet', rough=.9), img=paint(s, look)),
        dict(sho, mat=dict(ad='ayakkabi', rough=.8), img=jpg(rgb(sho['img'], 256) * .7, 84)), dict(hr, mat=dict(ad='sac', cut=.42, double=True), img=B.tint_hair(hr['img'], (34, 25, 20), (62, 45, 33), 33)), brow(eb, (26, 18, 14)), brow(M['eyelashes01.001'], (16, 12, 10))])
if __name__ == '__main__': [globals()[w]() for w in KIM or ('nehir', 'tarik')]

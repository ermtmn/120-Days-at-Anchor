# Mürettebatı portrelerine benzetir: MakeHuman (CC0) gövdesinin yüzü portredeki ölçülere göre biçimlenir, portre dokusu yüze işlenir,
# sakal/bıyık/saç kabuk tutamlarla, kıyafet ve beden kişiye göre kurulur.  python3 tools/crew/build.py KAYNAK_KLASOR [kişi…]
import sys, os, io, cv2, numpy as np
from PIL import Image, ImageFilter
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Ro
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, map_coordinates
sys.path.insert(0, os.path.dirname(__file__)); from glb import Glb, raster; import faces
ROOT = os.path.join(os.path.dirname(__file__), '../..'); SRC = sys.argv[1]; TX = 1024
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
MIR = lambda k: ('L' + k[1:] if k[0] == 'R' else 'R' + k[1:]) if k[0] in 'RL' else None
S0 = 3600
def tri_normals(P, I):
    f = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); return f
def smooth_normals(P, I):      # aynı yerdeki (doku dikişi) köşeler ortak normal alır
    f = tri_normals(P, I); key = np.round(P / 2e-5).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); N = np.zeros((inv.max() + 1, 3))
    for c in range(3): np.add.at(N, inv[I[:, c]], f)
    N = N[inv]; return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
class Head:
    """Yüz ölçü noktalarını gövdede bulur, portreye oturtur"""
    def __init__(s, who):
        s.who = who; s.c = faces.C[who]; s.G = Glb(f"{SRC}/{s.c['src']}.glb"); s.m = s.G.meshes['base.001']; P = s.m['P']; s.hb = s.G.bone['Head']; ref = Glb(f'{SRC}/m3_casual.glb'); rP = ref.meshes['base.001']['P']; rb = ref.bone['Head']; cy = rb[1] + .06
        I = ref.meshes['base.001']['I']; I = I[rP[I][:, :, 1].min(1) > rb[1] - .1]; xy = np.stack([rP[:, 0] * S0 + 450, (cy - rP[:, 1]) * S0 + 500], 1); T, B, _ = raster(xy, rP[:, 2], I, 900, 1000); uv = ref.meshes['base.001']['UV']
        L = {}
        for k, (x, y) in faces.MODEL.items():
            while T[y, x] < 0: x += 1 if x < 450 else -1
            L[k] = (uv[I[T[y, x]]] * B[y, x][:, None]).sum(0)
        s.LM = {k: s.at_uv(u) for k, u in L.items()}
        b = next(v for k, v in s.G.meshes.items() if 'eyebrow' in k)['P']; r = b[b[:, 0] < 0]; q = lambda i: r[i]; s.LM['RbO'] = q(r[:, 0].argmin()); s.LM['RbI'] = q(r[:, 0].argmax()); s.LM['RbM'] = q(np.where(abs(r[:, 0] - r[:, 0].mean()) < .008, r[:, 1], 0).argmax())
        for k in list(s.LM):
            if k[:2] == 'Rb': v = s.LM[k].copy(); v[0] *= -1; s.LM['L' + k[1:]] = v
        s.fit()
    def at_uv(s, u):
        uv = s.m['UV']; I = s.m['I']; a, b, c = uv[I[:, 0]], uv[I[:, 1]], uv[I[:, 2]]; d = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1]); d = np.where(abs(d) < 1e-14, 1e-14, d)
        p = ((u[0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (u[1] - a[:, 1])) / d; q = ((b[:, 0] - a[:, 0]) * (u[1] - a[:, 1]) - (u[0] - a[:, 0]) * (b[:, 1] - a[:, 1])) / d; e = np.maximum(np.maximum(-p, -q), p + q - 1); i = e.argmin(); w = np.array([1 - p[i] - q[i], p[i], q[i]]); return (s.m['P'][I[i]] * w[:, None]).sum(0)
    def proj(s, X): Y = s.Rm.apply(X - s.o); k = s.f / (s.f - Y[:, 2]); return np.stack([s.t[0] + s.s * k * Y[:, 0], s.t[1] - s.s * k * Y[:, 1]], 1)
    def fit(s):
        ph = faces.P[s.who]; K = [k for k in ph if k in s.LM]; X = np.array([s.LM[k] for k in K]); y = np.array([ph[k] for k in K], float); s.o = np.array([0, s.LM['nas'][1], s.hb[2] + .04]); s.f = 1.1; w = np.array([.35 if k[1:3] in ('jw', 'ja') or k in ('chin', 'nTip') or k[1] == 'b' else .5 if k[:3] == 'Rea' else 1 for k in K])
        def un(p): s.Rm = Ro.from_euler('yxz', p[:3]); s.s = p[3] * 1000; s.t = p[4:6] * 100
        def res(p): un(p); q = ((s.proj(X) - y) * w[:, None]).ravel(); return q if s.c.get('egim') is None else np.append(q, (p[1] - s.c['egim']) * 400)   # gülen yüzde baş eğimi yanılmasın
        r = least_squares(res, [.35, 0, 0, 1.0, 2.1, 1.3], loss='soft_l1', f_scale=4); un(r.x); d2 = y - s.proj(X); print(s.who, 'yön', np.degrees(r.x[:3]).round(1), 'ölçek', s.s.round(), 'artık px', np.abs(d2).mean().round(1), {k: tuple(v.round(0).astype(int)) for k, v in zip(K, d2) if np.abs(v).max() > 7})
        s.res2 = RBFInterpolator(X, d2, kernel='linear', smoothing=1e-4, degree=1)
        # baş uzayında yer değiştirme, sağ-sol bakışımlı
        D = {k: s.Rm.inv().apply(np.array([v[0], -v[1], 0]) / s.s) for k, v in zip(K, d2)}; M = np.array([-1, 1, 1]); Q, V = [], []
        for k in K:
            m = MIR(k); d = D[k] * (.3 if k == 'Rjaw' else 1)
            if m is None: d = d * [0, 1, 1]; Q.append(s.LM[k]); V.append(d); continue
            if m in D: d = (d + D[m] * M) / 2; Q.append(s.LM[k]); V.append(d)
            else: Q += [s.LM[k], s.LM[k] * M]; V += [d, d * M]
        y0 = s.LM['nas'][1]; top = s.m['P'][:, 1].max(); wd = np.mean([v[0] for q, v in zip(Q, V) if q[0] > .05])
        for q in ([0, top, s.hb[2] + .02], [.05, top - .02, s.hb[2] + .02], [-.05, top - .02, s.hb[2] + .02], [0, y0 + .02, -.05 + s.hb[2]], [.06, y0, -.04 + s.hb[2]], [-.06, y0, -.04 + s.hb[2]], [0, y0 + .09, s.LM['nas'][2] - .015]): Q.append(np.array(q, float)); V.append(np.array([np.sign(q[0]) * max(wd, 0) * .5, 0, 0]))
        nk = s.G.bone['neck_01'][1] + .02
        for a in range(8): Q.append(np.array([.06 * np.sin(a * .785), nk, .01 + .06 * np.cos(a * .785)])); V.append(np.zeros(3))
        s.disp = RBFInterpolator(np.array(Q), np.array(V), kernel='thin_plate_spline', smoothing=2e-6, degree=1); s.nk = nk
    def warp(s, P):
        k = sm(s.nk - .01, s.nk + .05, P[:, 1])[:, None]; out = P.copy(); q = k[:, 0] > 0
        if q.any(): out[q] += np.clip(s.disp(P[q]), -.035, .035) * k[q]
        return out
    def hair_mask(s, X):       # sakal/bıyık bölgesi: buranın rengi cilde çekilmez
        u, v = ref2(s, X); return s.c['tuy'](u, v, X) if s.c.get('tuy') else np.zeros(len(X))
    def texture(s):
        """portreyi yüz dokusuna işler (TX×TX)"""
        im = np.asarray(Image.open(os.path.join(os.path.dirname(__file__), s.c['foto']) if s.c.get('foto') else f'{ROOT}/www/img/crew/{s.who}.jpg').convert('RGB'));
        if s.c.get('inpaint'): im = im.copy(); mk = np.zeros(im.shape[:2], np.uint8); [mk.__setitem__((slice(b, d), slice(a, c)), 255) for a, b, c, d in s.c['inpaint']]; im = cv2.inpaint(im, mk, 5, cv2.INPAINT_TELEA)
        im = im.astype(float); base = np.asarray(s.m['img'].convert('RGB').resize((TX, TX), Image.LANCZOS)).astype(float); m = s.m
        k = m['P'][m['I']][:, :, 1].min(1) > s.hb[1] - .12; I = m['I'][k]; T, B, _ = raster(m['UV'] * TX, np.zeros(len(m['P'])), I, TX, TX); ok = T >= 0; tr = I[T[ok]]; b = B[ok][:, :, None]; X = (m['P'][tr] * b).sum(1); N0 = smooth_normals(m['P'], m['I']); N = (N0[tr] * b).sum(1)
        cam = s.Rm.inv().apply([0, 0, 1.]); M = np.array([-1, 1, 1]); r2 = s.res2
        def samp(X, N):
            q = s.proj(X) + r2(X); v = sm(.42, .78, N @ cam); c = np.stack([map_coordinates(im[..., i], [q[:, 1], q[:, 0]], order=1, mode='nearest') for i in range(3)], 1); return c, v
        c1, v1 = samp(X, N); v1 = v1 * np.where(X[:, 0] > 0, 1 - sm(.036, .05, X[:, 0]), 1); c2, v2 = samp(X * M, N * M); w2 = v2 * (1 - v1) * 1.0 + 1e-4 * v2
        # iki yarının ışığı eşitlenir
        g = lambda c, v: np.array([np.average(c[:, i], weights=v * (np.abs(X[:, 0]) > .03) * (N[:, 2] > .3) + 1e-9) for i in range(3)]); sk = np.mean([np.median(im[b_:d, a:c_].reshape(-1, 3), 0) for a, b_, c_, d in s.c['skin']], 0); sk = sk * .87 + sk.mean() * .13
        c = (c1 * (v1 + 1e-6)[:, None] + c2 * w2[:, None]) / (v1 + 1e-6 + w2)[:, None]; a = np.maximum(v1, v2); py = (s.hb[1] + .06 - X[:, 1]) * S0 + 500
        a = a * sm(s.c['top'] - 45, s.c['top'] + 20, py) * sm(-.02, .03, X[:, 1] - (s.LM['chin'][1] - .012)) * sm(.0, .03, X[:, 2] - (s.LM["ReaT"][2] + .03))
        s.sk = sk; bm = np.median(base[ok][(np.abs(X[:, 0]) > .03) & (N[:, 2] > .5)], 0); out = np.clip(base * (sk / bm), 0, 255); s.gain = sk / bm; hd = out[ok]
        lum = np.zeros((TX, TX)); ww = np.zeros((TX, TX)); lum[ok] = c.mean(1) * a; ww[ok] = a; lf = gaussian_filter(lum, 70) / np.maximum(gaussian_filter(ww, 70), 1e-3); f = (sk.mean() * .97 / np.maximum(lf[ok], 30)) ** .55; c = np.clip(c * np.clip(f, .75, 1.5)[:, None], 0, 255)
        # renk lekeleri (mor/sarı yansımalar) yumuşatılır: geniş ölçekte renk oranı cilde çekilir
        c00 = c.copy(); cl = c.mean(1); hb_ = 1 - np.clip(s.hair_mask(X), 0, 1); wl = a * sm(45, 95, cl) * hb_; q = []
        for z in range(3): A = np.zeros((TX, TX)); A[ok] = c[:, z] / np.maximum(cl, 1) * wl; W = np.zeros((TX, TX)); W[ok] = wl; q.append((gaussian_filter(A, 22) / np.maximum(gaussian_filter(W, 22), 1e-3))[ok])
        q = np.stack(q, 1); tgt = sk / sk.mean(); mx = c[:, 0] * (sk[2] / sk[0]) * 1.12; hot = sm(38, 70, cl); c[:, 2] = np.where(c[:, 2] > mx, c[:, 2] * (1 - hot) + mx * hot, c[:, 2]); gx = c[:, 0] * (sk[1] / sk[0]) * .86; c[:, 1] = np.where(c[:, 1] < gx, c[:, 1] * (1 - hot) + gx * hot, c[:, 1]); c = np.clip(c * np.where(q > .2, tgt / np.maximum(q, .2), 1) ** .75, 0, 255)
        c = c00 * (1 - hb_[:, None]) + c * hb_[:, None]; out[ok] = hd * (1 - a[:, None]) + c * a[:, None]; s.fa = np.zeros((TX, TX)); s.fa[ok] = a
        if s.c.get('kafa') is not None:    # saçın altı: saçın koyu tonu (aralardan deri görünmesin)
            P_, col_ = s.c['kafa']; dd = cKDTree(P_).query(X)[0]; w = (1 - sm(.0035, .0065, dd)) * .85 * (X[:, 1] > s.LM['ReaB'][1] - .03); out[ok] = out[ok] * (1 - w[:, None]) + np.array(col_, float) * w[:, None]
        if s.c.get('beard'):       # portrenin görmediği yanlar ve çene altı: sakal rengi deriye de işlenir
            u, v = ref2(s, X); f_, (ca, cb) = s.c['beard']; d = np.clip(f_(u, v, X), 0, 1) * (1 - a) * .82; n = noise(TX, TX, 1, 3, 9)[ok][:, None]; n = np.clip((n - .5) * 3 + .5, 0, 1); q = np.array(ca, float) * (1 - n) + np.array(cb, float) * n; out[ok] = out[ok] * (1 - d[:, None]) + q * d[:, None]
        return out

# ---------- saç / sakal kabukları, bere, kıyafet ----------
ref2 = lambda H, P: (P[:, 0] * S0 + 450, (H.hb[1] + .06 - P[:, 1]) * S0 + 500)
def noise(h, w, sx, sy, seed): r = np.random.default_rng(seed).normal(size=(h, w)); g = gaussian_filter(r, (sy, sx), mode='wrap'); return (g - g.min()) / (g.max() - g.min())
def rank(a): o = a.ravel().argsort().argsort().reshape(a.shape); return o / a.size
def webp(I, q=78): b = io.BytesIO(); I.save(b, 'WEBP', quality=q, alpha_quality=70, method=6); return (b.getvalue(), 'image/webp')
def jpg(a, q=86): b = io.BytesIO(); Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(b, 'JPEG', quality=q, optimize=True); return (b.getvalue(), 'image/jpeg')
def subdiv(P, UV, J, W, I):    # her üçgen dörde bölünür (kabuklar yumuşak dursun)
    e = {}; P, UV, J, W = map(list, (P, UV, J, W)); out = []
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in e: e[k] = len(P); P.append((P[a] + P[b]) / 2); UV.append((UV[a] + UV[b]) / 2); w = W[a] if W[a].max() >= W[b].max() else W[b]; j = J[a] if W[a].max() >= W[b].max() else J[b]; J.append(j); W.append(w)
        return e[k]
    for a, b, c in I: x, y, z = mid(a, b), mid(b, c), mid(c, a); out += [(a, x, z), (x, b, y), (z, y, c), (x, y, z)]
    return map(np.array, (P, UV, J, W, out))
def shells(H, P2, skin, dens, length, layers, col, seed, name):
    """dens(u,v,X)->0..1 yoğunluk (model pikseli); derinin üstünde katman katman kıl tutamları"""
    m = H.m; u, v = ref2(H, m['P']); d = dens(u, v, m['P']); I = m['I'][(d[m['I']].max(1) > .02) & (m['P'][m['I']][:, :, 1].min(1) > H.hb[1] - .09)]; ids, inv = np.unique(I, return_inverse=True); I = inv.reshape(-1, 3); N = smooth_normals(P2, m['I'])[ids]
    P, UV, J, W, X0 = P2[ids], m['UV'][ids], m['J'][ids], m['W'][ids], m['P'][ids]
    if len(I) < 900: I0 = I; X0 = list(subdiv(X0, UV, J, W, I0))[0]; N = list(subdiv(N, UV, J, W, I0))[0]; P, UV, J, W, I = subdiv(P, UV, J, W, I0)
    N = N / np.linalg.norm(N, axis=1, keepdims=True)
    lo, hi = UV.min(0) - .004, UV.max(0) + .004; S = 640; T, B, _ = raster((UV - lo) / (hi - lo) * S, np.zeros(len(P)), I, S, S); ok = T >= 0; X = (X0[I[T[ok]]] * B[ok][:, :, None]).sum(1); u, v = ref2(H, X); D = np.zeros((S, S)); D[ok] = dens(u, v, X)
    n = rank(noise(S, S, .6, 2.8, seed)); g = noise(S, S, .8, 3.5, seed + 1); g = (g - .5) * 2.2 + .5; sk = np.asarray(Image.fromarray(skin.astype(np.uint8)).crop([int(q) for q in (lo[0] * TX, lo[1] * TX, hi[0] * TX, hi[1] * TX)]).resize((S, S), Image.LANCZOS)).astype(float)
    A = []; at = np.zeros((S * layers, S, 4), np.uint8); L = d; Pp, Uu, Nn, II = [], [], [], []
    for l in range(layers):
        t = (l + 1) / layers; al = np.clip((D * (1.02 - .78 * t) - (1 - n)) * 9 + .5, 0, 1); a, b = np.array(col[0], float), np.array(col[1], float); mix = np.clip(g + (sk.mean(2) - sk.mean(2)[ok].mean()) / 160, 0, 1)[..., None]; c = (a * (1 - mix) + b * mix); pa = np.asarray(Image.fromarray((H.fa * 255).astype(np.uint8)).crop([int(q) for q in (lo[0] * TX, lo[1] * TX, hi[0] * TX, hi[1] * TX)]).resize((S, S))).astype(float)[..., None] / 255 * .7; c = (c * (1 - pa) + np.clip(sk * (.75 + .5 * g[..., None]), 0, 255) * pa) * (.88 + .16 * t); at[l * S:(l + 1) * S, :, :3] = np.clip(c, 0, 255); at[l * S:(l + 1) * S, :, 3] = al * 255
        h = np.sqrt(np.clip(dens(*ref2(H, X0), X0), 0, 1))[:, None]; q = P + N * (length * t * h + .0006); q[:, 1] -= length * .55 * t * t * h[:, 0]; uv = (UV - lo) / (hi - lo); uv = uv * [1, .994] + [0, .003]; uv[:, 1] = (uv[:, 1] + l) / layers; Pp.append(q); Uu.append(uv); Nn.append(N); II.append(I + l * len(P))
    Pp, Uu, Nn, II = map(np.concatenate, (Pp, Uu, Nn, II)); return dict(name=name, P=Pp, N=Nn, UV=Uu, J=np.tile(J, (layers, 1)), W=np.tile(W, (layers, 1)), I=II, mat=dict(ad='sakal', cut=.42, double=True, rough=.95), img=webp(Image.fromarray(at)))
el = lambda u, v, cx, cy, rx, ry, k=.35: 1 - sm(1 - k, 1 + k * .3, np.sqrt(((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2))
def moustache(w, y0=768, y1=822, droop=0): return lambda u, v, X: (sm(y0 - 16, y0 + 10, v - droop * sm(.45, 1, np.abs(u - 450) / w)) * (1 - sm(y1 - 6, y1 + 9, v - 2.2 * droop * sm(.45, 1, np.abs(u - 450) / w))) * (1 - sm(w - 18, w + 6, np.abs(u - 450)))) * (X[:, 2] > .08)
def beard(u, v, X):
    s = np.abs(u - 450); line = np.interp(s, [0, 60, 95, 130, 185, 215, 250], [882, 872, 838, 812, 770, 690, 600]); ear = 1 - sm(.0, .02, .062 - X[:, 2]); low = 1 - sm(-.028, -.006, -(X[:, 1] - 0) + np.interp(X[:, 2], [.05, .10, .15], [0, 0, 0]) - 9)
    return sm(line - 14, line + 14, v) * ear * (1 - sm(960, 1000, v)) * (1 - el(u, v, 450, 838, 80, 26)) * (X[:, 2] > .035) * np.where(v < 765, sm(.062, .070, X[:, 2]) * (1 - sm(.088, .100, X[:, 2])), 1)
def dots(*f): return lambda u, v, X: np.maximum.reduce([g(u, v, X) for g in f])
def tint_hair(img, a, b, seed): S = 512; I = img.convert('RGBA').resize((S, S), Image.LANCZOS); q = np.asarray(I).astype(float); L = q[..., 0]; n = noise(S, S, .8, 3, seed); n = np.clip((n - .5) * 2 + .5 + (L - 150) / 130, 0, 1)[..., None]; c = (np.array(a, float) * (1 - n) + np.array(b, float) * n) * (L / 150)[..., None] ** .8; q[..., :3] = np.clip(c, 0, 255); return webp(Image.fromarray(q.astype(np.uint8)), 80)
def beanie(H, P2):
    m = H.m; hd = P2[P2[:, 1] > H.hb[1] - .02]; cz = H.hb[2] + .02; cy = H.LM['nas'][1] + .02; NA, NV = 72, 22; a = np.arctan2(hd[:, 0], hd[:, 2] - cz); P, UV, I = [], [], []; top = hd[:, 1].max()
    ears = np.abs(hd[:, 0]) > np.interp(hd[:, 1], [cy - .05, cy, top], [.0745, .0745, .09]); hd = hd[~ears]; a = a[~ears]
    def rad(ang, y):
        da = np.abs((a - ang + np.pi) % (2 * np.pi) - np.pi); r = np.hypot(hd[:, 0], hd[:, 2] - cz); w = np.exp(-(da / .22) ** 2 - ((hd[:, 1] - y) / .012) ** 2) + 1e-9; return (w * r).sum() / w.sum()
    for j in range(NV + 1):
        t = j / NV
        for i in range(NA + 1):
            g = i / NA * 2 * np.pi; f = (1 + np.cos(g)) / 2; y0 = (H.LM['nas'][1] - .036) * (1 - f) + (H.LM['nas'][1] + .0275) * f; yt = top + .016
            if t <= .8: q = t / .8; y = y0 + (top - .022 - y0) * q; r = rad(g, y) + .0055 + .006 * (1 - sm(.36, .42, q)) - .003 * (1 - sm(0, .05, q))
            else: q = (t - .8) / .2; yb = top - .022; rb = rad(g, yb) + .0055; r = rb * np.sqrt(max(0, 1 - q * q)); y = yb + (yt - yb) * q
            r += .0011 * np.cos(g * 36) * (1 if t < .85 else 0); P.append([np.sin(g) * r, y, cz + np.cos(g) * r]); UV.append([i / NA, t])
    for j in range(NV):
        for i in range(NA): x = j * (NA + 1) + i; I += [(x, x + 1, x + NA + 1), (x + 1, x + NA + 2, x + NA + 1)]
    P, UV, I = np.array(P), np.array(UV), np.array(I); S = 512; X, Y = np.meshgrid(np.arange(S) / S, np.arange(S) / S); rib = .5 + .5 * np.cos(X * 2 * np.pi * 36); kn = .5 + .5 * np.sin(Y * 2 * np.pi * 70 + 2.2 * np.abs(np.sin(X * np.pi * 36))); L = .55 + .5 * rib + .18 * kn + .25 * (noise(S, S, 2, 2, 5) - .5); L *= 1 - .45 * np.exp(-((Y - .33) / .012) ** 2); c = np.array([37, 41, 58])[None, None] * L[..., None]
    n = len(P); J = np.zeros((n, 4), int); J[:, 0] = H.G.joints.index('Head'); W = np.zeros((n, 4)); W[:, 0] = 1; return dict(name='bere', P=P, N=smooth_normals(P, I), UV=UV, J=J, W=W, I=I, mat=dict(ad='bere', double=True, rough=.95), img=jpg(c, 84))
def bodyshape(H, P, J, W, b):
    """b: göbek (öne), yan (yana genişlik), om (omuz/gövde ölçeği)"""
    names = H.G.joints; tor = np.array([1. if n.startswith('spine') or n == 'pelvis' else .75 if n.startswith('thigh') else .4 if n.startswith('clav') else 0 for n in names]); k = (tor[J] * W).sum(1); B = H.G.bone; y = P[:, 1]; yb = B['spine_01'][1] + .03; o = P.copy(); g = np.exp(-((y - yb) / np.where(y > yb, .15, .12)) ** 2)
    f = sm(-.06, .12, P[:, 2]); o[:, 2] += b['gobek'] * g * f * k * np.clip(1 - (P[:, 0] / .2) ** 2, 0, 1); o[:, 0] *= 1 + b['yan'] * g * k; s = b.get('om', 1) - 1; h = np.exp(-((y - B['spine_03'][1] - .1) / .2) ** 2) * k; o[:, 0] *= 1 + s * h; o[:, 2] = B['spine_02'][2] + (o[:, 2] - B['spine_02'][2]) * (1 + s * h); return o
def suit(H, m, P0, look):
    S = 1024; base = np.asarray(m['img'].convert('RGB').resize((S, S), Image.LANCZOS)).astype(float); L = base.mean(2); T, B, _ = raster(m['UV'] * S, np.zeros(len(P0)), m['I'], S, S); ok = T >= 0; X = (P0[m['I'][T[ok]]] * B[ok][:, :, None]).sum(1)
    Lb = np.where(ok, L, 0); lf = gaussian_filter(Lb, 14) / np.maximum(gaussian_filter(ok.astype(float), 14), 1e-3); det = np.clip((L + 12) / (lf + 12), .45, 1.7)[ok]; sat = base.max(2)[ok] - base.min(2)[ok]; big = np.clip(lf[ok] / np.median(lf[ok]), .7, 1.25) ** .35
    fl = {}; c = look(H, X, dict(flat=fl, L=L[ok], rgb=base[ok], sat=sat, n=noise(S, S, 26, 26, 3)[ok], n2=noise(S, S, 5, 5, 4)[ok])); out = np.zeros((S, S, 3)); f_ = fl.get('m', np.zeros(len(X))); det = det * (1 - f_) + f_; out[ok] = np.clip(c * (det * big)[:, None], 0, 255)
    d = out.astype(np.uint8); mk = (~ok).astype(np.uint8) * 255; out = cv2.inpaint(cv2.resize(d, (512, 512)), cv2.resize(mk, (512, 512), interpolation=cv2.INTER_NEAREST), 2, cv2.INPAINT_TELEA); out = np.where(ok[..., None], d, cv2.resize(out, (S, S))); return jpg(cv2.resize(out, (768, 768), interpolation=cv2.INTER_AREA), 84)
def overall(col, dirt, kisa=False):   # kisa: yansıtıcı yalnız omuzda (sıvalı kollu tulum)
    def f(H, X, q):
        B = H.G.bone; c = np.tile(np.array(col, float), (len(X), 1)); ax = np.abs(X[:, 0]); arm = lambda t: np.abs((X[:, 0] ** 2 + 0) ** .5 * 0 + ((np.stack([ax, X[:, 1], X[:, 2]], 1) - B['upperarm_l']) @ ((B['lowerarm_l'] - B['upperarm_l']) / np.linalg.norm(B['lowerarm_l'] - B['upperarm_l']))) - t)
        sh = B['upperarm_l'][1]; st = np.zeros(len(X)); E = lambda d, w: 1 - sm(w * .8, w, d); torso = (ax < .19) & (X[:, 1] > B['pelvis'][1] + .1)
        st = np.maximum(st, E(np.abs(ax - .118), .021) * torso * (X[:, 1] > (B['spine_03'][1] + .035 if kisa else B['spine_02'][1] + .01))); st = np.maximum(st, (not kisa) * E(np.abs(X[:, 1] - B['spine_02'][1] - .005), .021) * (ax < .2) * torso); st = np.maximum(st, (not kisa) * E(arm(.13), .02) * (ax > .2)); st = np.maximum(st, E(np.abs(X[:, 1] - .36), .024) * (X[:, 1] < .7))
        g = np.array([186, 184, 172.]); st = (st * (1 - .55 * sm(.55, .75, q['n2'])))[:, None]; c = c * (1 - st) + g * st; d = (sm(.52, .8, q['n']) * dirt)[:, None]; c = c * (1 - d) + np.array([38, 32, 28.]) * d
        belt = E(np.abs(X[:, 1] - B['pelvis'][1] - .06), .03) * (ax < .22); q['flat']['m'] = E(np.abs(X[:, 1] - B['pelvis'][1] - .055), .055) * (ax < .24); return c * (1 - .12 * belt)[:, None]
    return f
def yasar_suit(H, X, q):
    y = X[:, 1]; w = H.G.bone['pelvis'][1] + .055; pants = sm(w + .012, w - .012, y)[:, None] if False else (y < w)[:, None] * (np.abs(X[:, 0]) < .3)[:, None]; col = np.where((y > H.G.bone['neck_01'][1] - .035)[:, None], [46, 50, 62.], [96, 99, 106.]); return np.where(pants, np.array([44, 47, 56.]), col)
def deniz_suit(H, X, q):
    y = X[:, 1]; w = H.G.bone['pelvis'][1] + .055; pants = ((y < w) & (np.abs(X[:, 0]) < .3))[:, None]; return np.where(pants, np.array([27, 29, 38.]), np.array([33, 39, 62.]))
def levan_suit(H, X, q):
    r = q['rgb']; jean = (r[:, 2] > r[:, 0] + 18) & (X[:, 1] < H.G.bone['pelvis'][1] + .1); inner = (r[:, 0] > r[:, 1] + 14) | ((q['L'] < 30) & (np.abs(X[:, 0]) < .09) & (X[:, 2] > .05) & (X[:, 1] > H.G.bone['pelvis'][1])); c = np.tile([35., 40, 64], (len(X), 1)); c[jean] = [46, 52, 66]; c[inner & ~jean] = [24, 25, 30]; return c
def box(c, s, col, H, bone, uvc, rot=None):
    P = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float) * s / 2; F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]; V, I, U = [], [], []
    for k, f in enumerate(F): b = len(V); V += [P[i] for i in f]; U += [uvc] * 4 if k != 3 else [(.02, .02), (.02, .98), (.98, .98), (.98, .02)]; I += [(b, b + 1, b + 2), (b, b + 2, b + 3)]
    V = np.array(V); V = V if rot is None else V @ rot.T; return V + c, np.array(U, float), np.array(I)
def epaulettes(H, Ps, m, bars=(.62, .8)):
    """omuzdaki apolet: lacivert zemin, sırma şeritler"""
    B = H.G.bone; S = 128; t = np.zeros((S, S, 3)) + [22, 26, 42]
    for x in bars: t[:, int((x - .045) * S):int((x + .045) * S)] = [205, 160, 62]
    t[:6] = t[-6:] = [150, 118, 50]; out = []; b = 0; P, U, I, J = [], [], [], []
    for s in (1, -1):
        x0, x1 = .104, .166; top = lambda x: Ps[(np.abs(Ps[:, 0] - s * x) < .012) & (Ps[:, 1] > B['spine_03'][1] + .1)]; a, c = [q[q[:, 1].argmax()] for q in (top(x0), top(x1))]; d = c - a; L = np.linalg.norm(d); d /= L; z = np.array([0, 0, 1.]); n = np.cross(z, d) * s; z = np.cross(d, n) ; R = np.stack([d, n, z], 1); V, u, i = box((a + c) / 2 + n * .0015, np.array([L, .006, .05]), None, H, None, (.1, .5), R); P.append(V); U.append(u); I.append(i + b); b += len(V); J += [H.G.joints.index('clavicle_l' if s > 0 else 'clavicle_r')] * len(V)
    P, U, I = map(np.concatenate, (P, U, I)); W = np.zeros((len(P), 4)); W[:, 0] = 1; Jj = np.zeros((len(P), 4), int); Jj[:, 0] = J; f = tri_normals(P, I); N = np.zeros_like(P); [np.add.at(N, I[:, k], f) for k in range(3)]; return dict(name='apolet', P=P, N=N, UV=U, J=Jj, W=W, I=I, mat=dict(ad='apolet', double=True), img=jpg(t, 90))
def hood(H, P2):
    B = H.G.bone; c = np.array([0, B['neck_01'][1] - .012, B['neck_01'][2] + .004]); NA, NB = 40, 14; P, UV, I = [], [], []
    for i in range(NA + 1):
        g = -2.5 + 5 * i / NA; back = (1 + np.cos(g)) / 2; r = .017 + .021 * back; R = .083 + .006 * back; q = np.array([np.sin(g) * R * 1.02, .012 * (1 - back) * -1.6 + .012 * back, -np.cos(g) * R]) + c; d = np.array([np.sin(g), 0, -np.cos(g)]); e = sm(0, .12, i / NA) * sm(0, .12, 1 - i / NA) * .75 + .25
        for k in range(NB + 1): h = k / NB * 2 * np.pi; P.append(q + d * np.cos(h) * r * e * 1.15 + np.array([0, 1, 0]) * np.sin(h) * r * e * (1 + .25 * np.sin(g * 7) * .3)); UV.append([i / NA, k / NB])
    for i in range(NA):
        for k in range(NB): x = i * (NB + 1) + k; I += [(x, x + 1, x + NB + 1), (x + 1, x + NB + 2, x + NB + 1)]
    P, UV, I = map(np.array, (P, UV, I)); S = 128; L = .8 + .5 * noise(S, S, 3, 8, 8); t = np.array([33, 38, 60])[None, None] * L[..., None]; W = np.zeros((len(P), 4)); W[:, 0] = .75; W[:, 1] = .25; J = np.zeros((len(P), 4), int); J[:, 0] = H.G.joints.index('spine_03'); J[:, 1] = H.G.joints.index('neck_01'); return dict(name='kapuson', P=P, N=smooth_normals(P, I), UV=UV, J=J, W=W, I=I, mat=dict(ad='kapuson', double=True, rough=.95), img=jpg(t, 84))
LOOK = dict(
 riza=dict(paca=(34, 40, 62), b=dict(gobek=.03, yan=.06, om=1.02), suit=overall((40, 47, 74), .55), hair=((74, 72, 70), (186, 183, 178)), fur=[(dots(beard, moustache(112, droop=26)),   .0024, 4, ((92, 88, 84), (222, 218, 212)))]),
 hamdi=dict(paca=(196, 72, 26), b=dict(gobek=.036, yan=.07, om=1.07), suit=overall((214, 78, 28), .3), hair=((44, 37, 32), (104, 94, 84)), fur=[(moustache(118, 764, 828, 24), .0062, 5, ((30, 25, 23), (74, 64, 57)))]),
 yasar=dict(paca=(42, 45, 53), b=dict(gobek=.085, yan=.13, om=1.05), suit=yasar_suit, hair=((104, 98, 92), (184, 178, 170)), fur=[]),
 levan=dict(paca=(44, 50, 63), b=dict(gobek=0, yan=0, om=1.02), suit=levan_suit, hair=None, fur=[(dots(beard, moustache(112, droop=26)), .0042, 5, ((20, 17, 16), (72, 58, 48)))]),
 deniz=dict(paca=(26, 28, 36), b=dict(gobek=-.006, yan=-.04, om=.97), suit=deniz_suit, hair=((30, 23, 19), (74, 57, 45)), fur=[]),
 tarik=dict(paca=(32, 38, 60), b=dict(gobek=-.008, yan=-.03, om=1.0), suit=overall((36, 42, 68), .35, True), sivali=((36, 42, 68), (186, 184, 172)), hair=((26, 19, 16), (118, 84, 62)), fur=[], tisort=(24, 25, 29), boya=(lambda u, v, X: .55 * beard(u, v, X) * np.maximum(sm(745, 860, v), sm(.075, .055, X[:, 2])), ((40, 31, 27), (112, 84, 68)))))
def pts(m): return np.concatenate([(m['P'][m['I']] * np.array(w)[None, :, None]).sum(1) for w in ((1, 0, 0), (0, 1, 0), (0, 0, 1), (.33, .33, .34), (.5, .5, 0), (0, .5, .5), (.5, 0, .5), (.7, .15, .15), (.15, .7, .15), (.15, .15, .7))])
def curls(H, src, name, k):    # başka kişinin saçı bu başa oturur; uçları bukle bukle kabarır
    F = Glb(f'{SRC}/{src}.glb'); G = H.G; f, h = F.bone['Head'], G.bone['Head']; top = lambda g: g.meshes['base.001']['P'][:, 1].max() - g.bone['Head'][1]; q = top(G) / top(F); m = dict(F.meshes[name]); P = (m['P'] - f) * q; c = np.array([0, .10 * q, .02]); d = P - c; y = sm(-.02, .06, d[:, 1])
    n = d / np.linalg.norm(d, axis=1, keepdims=True); b = np.sin(P[:, 0] * 210 + 2 * np.sin(P[:, 2] * 130)) * np.sin(P[:, 2] * 190 + 2 * np.sin(P[:, 1] * 150)); P = c + d * (1 + (k - 1) * y)[:, None] + n * (b * .0042 * (.35 + .65 * y) + .001 + .003 * y)[:, None]
    J = np.array([G.joints.index(j) if j in G.joints else G.joints.index('Head') for j in F.joints]); m.update(P=P + h, J=J[m['J']], N=smooth_normals(P, m['I'])); G.meshes = {**{a: v for a, v in G.meshes.items() if 'short' not in a}, name: m}
def tint_curl(img, a, b, seed):     # kıvırcık: tutamlar halka halka
    S = 1024; I = img.convert('RGBA').resize((S, S), Image.LANCZOS); al = np.asarray(I)[..., 3]; R = np.random.default_rng(seed); a, b = np.array(a, float), np.array(b, float); c = np.zeros((S, S, 3), np.uint8); c[:] = a * .8
    for n in range(5200):      # bukleler: aynı merkezli birkaç kısa yay
        x, y = R.integers(0, S, 2); r0 = R.uniform(9, 24); g = R.uniform(0, 360); w = R.uniform(110, 230); el_ = R.uniform(.55, .95); tone = R.uniform(0, 1) ** 1.6 * (.35 + .65 * n / 5200); rot = R.uniform(0, 180)
        for k in range(4): v = np.clip(tone + R.uniform(-.14, .14), 0, 1); cv2.ellipse(c, (int(x), int(y)), (int(r0 - k * 2.4), int((r0 - k * 2.4) * el_)), rot, g, g + w, [float(z) for z in a * (1 - v) + b * v], 1 + (k == 1), cv2.LINE_AA)
    return webp(Image.fromarray(np.dstack([c, al])).resize((512, 512), Image.LANCZOS), 84)
def forearm(H, src='m1_casual'):   # sıvalı kol: kaynak gövdede elbise altında kalan ön kol yoktur, aynı dokulu başka gövdeden tamamlanır
    F = Glb(f'{SRC}/{src}.glb'); G, m, q = H.G, H.m, F.meshes['base.001']; key = lambda U: np.round(U * 4096).astype(int); dic = {}
    for i, u in enumerate(key(m['UV'])): dic.setdefault(tuple(u), i)
    add = []; k = np.linalg.norm(G.bone['hand_l'] - G.bone['lowerarm_l']) / np.linalg.norm(F.bone['hand_l'] - F.bone['lowerarm_l'])
    JM = np.array([G.joints.index(j) if j in G.joints else 0 for j in F.joints]); P, UV, J, W, I = [m['P']], [m['UV']], [m['J']], [m['W']], [m['I']]; n0 = len(m['P'])
    for sd in 'lr':
        e, w = F.bone['lowerarm_' + sd], F.bone['hand_' + sd]; d = w - e; t = ((q['P'] - e) @ d) / (d @ d); rr = np.linalg.norm(q['P'] - e - np.outer(t, d), axis=1); ok = (t > -.25) & (t < 1.05) & (rr < .07 / k) & (q['P'][:, 0] * (1 if sd == 'l' else -1) > .1)
        sh = np.array([dic.get(tuple(u), -1) if o else -1 for u, o in zip(key(q['UV']), ok)]); tri = q['I'][ok[q['I']].all(1) & ~(sh[q['I']] >= 0).all(1)]; ids, inv = np.unique(tri, return_inverse=True); X = G.bone['lowerarm_' + sd] + (q['P'][ids] - e) * k; s0 = sh[ids]; c = s0 >= 0
        off = m['P'][s0[c]] - X[c]; tr = cKDTree(X[c]); dd, ii = tr.query(X, k=8); g = np.exp(-(dd / .02) ** 2) + 1e-9; o = (off[ii] * g[..., None]).sum(1) / g.sum(1)[:, None]; X = X + o * np.exp(-(dd[:, 0] / .05) ** 2)[:, None]; X[c] = m['P'][s0[c]]
        print('ön kol', sd, len(ids), 'ortak', int(c.sum()), 'kayma mm', (np.linalg.norm(off, axis=1).mean() * 1000).round(1)); P.append(X); UV.append(q['UV'][ids]); J.append(JM[q['J'][ids]]); W.append(q['W'][ids]); I.append(inv.reshape(-1, 3) + n0); n0 += len(ids)
    m.update(P=np.concatenate(P), UV=np.concatenate(UV), J=np.concatenate(J), W=np.concatenate(W), I=np.concatenate(I)); m['N'] = smooth_normals(m['P'], m['I'])
def rolled(H, s, sleeve, band, cut=.2):   # kolu kısaltır, ucuna yansıtıcı şeritli kıvrım ekler
    G = H.G; P0 = s['P']; I = s['I']; out = []; keep = np.ones(len(I), bool); S = 64; tx = np.zeros((S, S, 3)) + sleeve; tx[int(.30 * S):int(.62 * S)] = band; tx *= (.9 + .2 * noise(S, S, 3, 3, 5))[..., None]
    for sd in 'lr':
        e, w = G.bone['lowerarm_' + sd], G.bone['hand_' + sd]; L = np.linalg.norm(w - e); d = (w - e) / L; t = ((P0 - e) @ d) / L; side = (P0[:, 0] * (1 if sd == 'l' else -1) > .15) & (np.linalg.norm(P0 - e - np.outer(t * L, d), axis=1) < .10) & (t < 1.3); keep &= ~((t[I] > cut - .05) & side[I]).all(1); a = np.cross(d, [0, 0, 1.]); a /= np.linalg.norm(a); b = np.cross(d, a)
        q = P0[side & (t > cut - .22) & (t < cut + .12)]; v = q - e; v = v - np.outer(v @ d, d); c = v.mean(0); R0 = np.percentile(np.linalg.norm(v - c, axis=1), 62); NA = 28; prof = [(cut - .30, .000), (cut - .28, .006), (cut - .10, .0085), (cut + .03, .0075), (cut + .06, .003), (cut + .03, -.006), (cut - .04, -.016)]; P, U, F = [], [], []
        for i in range(NA + 1):
            g = i / NA * 2 * np.pi; rd = a * np.cos(g) + b * np.sin(g)
            for j, (tt, h) in enumerate(prof): P.append(e + c + d * tt * L + rd * (R0 + h + .0012 * np.sin(5 * g + j))); U.append((i / NA, j / 6))
        for i in range(NA):
            for j in range(6): x = i * 7 + j; F += [(x, x + 1, x + 7), (x + 1, x + 8, x + 7)]
        P, U, F = np.array(P), np.array(U, float), np.array(F); fn = tri_normals(P, F); F = F if (fn[2] @ (P[F[2, 0]] - e - c)) > 0 else F[:, ::-1]; near = cKDTree(P0).query(P)[1]; out.append(dict(name='kol_' + sd, P=P, N=smooth_normals(P, F), UV=U, J=s['J'][near], W=s['W'][near], I=F, mat=dict(ad='kol', rough=.9, double=True), img=jpg(tx, 86)))
    return keep, out
def watch(H, P0, t=.90):   # sol bilekte siyah kol saati
    G = H.G; e, w = G.bone['lowerarm_l'], G.bone['hand_l']; L = np.linalg.norm(w - e); d = (w - e) / L; up = np.array([.45, .9, 0]); up -= d * (up @ d); up /= np.linalg.norm(up); b = np.cross(d, up); v = P0 - e; s = (v @ d) / L; q = v - np.outer(v @ d, d); q = q[(np.abs(s - t) < .055) & (P0[:, 0] > .2) & (np.linalg.norm(q, axis=1) < .06)]; c = q.mean(0); q = q - c; ang = np.arctan2(q @ b, q @ up); r = np.linalg.norm(q, axis=1); NA = 32; P, U, I = [], [], []
    rad = lambda g: (lambda z: (z * r).sum() / z.sum())(np.exp(-(((ang - g + np.pi) % (2 * np.pi) - np.pi) / .35) ** 2) + 1e-9) + .0012
    for i in range(NA + 1):
        g = i / NA * 2 * np.pi; rd = up * np.cos(g) + b * np.sin(g)
        for h, x in ((0, -.0095), (.0028, -.0085), (.0028, .0085), (0, .0095)): P.append(e + c + d * (t * L + x) + rd * (rad(g) + h)); U.append((.1, .1))
    for i in range(NA):
        for j in range(3): x = i * 4 + j; I += [(x, x + 1, x + 4), (x + 1, x + 5, x + 4)]
    o = e + c + d * t * L + up * (rad(0) - .001); n = len(P)
    for h, R in ((0, .0165), (.0075, .0165), (.0085, .0148), (.0085, 0)):
        for i in range(NA + 1): g = i / NA * 2 * np.pi; P.append(o + up * h + (d * np.cos(g) + b * np.sin(g)) * R); U.append((.1, .1) if R > .0149 else (.6 + .38 * np.cos(g) * R / .0148, .6 + .38 * np.sin(g) * R / .0148))
    for k in range(3):
        for i in range(NA): x = n + k * (NA + 1) + i; I += [(x, x + 1, x + NA + 1), (x + 1, x + NA + 2, x + NA + 1)]
    S = 256; f = np.zeros((S, S, 3), np.uint8); f[:] = (20, 21, 24); m = (int(.6 * S), int(.6 * S)); cv2.circle(f, m, int(.36 * S), (44, 48, 56), -1, cv2.LINE_AA)
    for k in range(12): g = k * np.pi / 6; z = lambda R: (int(m[0] + np.cos(g) * R * S), int(m[1] + np.sin(g) * R * S)); cv2.line(f, z(.27), z(.33), (225, 228, 232), 4 if k % 3 == 0 else 2, cv2.LINE_AA)
    cv2.line(f, m, (int(m[0] + .14 * S), int(m[1] - .1 * S)), (235, 235, 235), 5, cv2.LINE_AA); cv2.line(f, m, (int(m[0] - .1 * S), int(m[1] - .21 * S)), (235, 235, 235), 3, cv2.LINE_AA)
    P, U, I = np.array(P), np.array(U, float), np.array(I); J = np.zeros((len(P), 4), int); J[:, 0] = G.joints.index('lowerarm_l'); W = np.zeros((len(P), 4)); W[:, 0] = 1; return dict(name='saat', P=P, N=smooth_normals(P, I), UV=U, J=J, W=W, I=I, mat=dict(ad='saat', rough=.45, double=True), img=jpg(f, 90))
def make(who, dst):
    H = Head(who); L = LOOK[who]; H.c.get('sac') and curls(H, *H.c['sac']); Hm = next((v for k, v in H.G.meshes.items() if 'short' in k), None); L.get('sivali') and forearm(H); H.c['beard'] = L['fur'][0][0::3] if L['fur'] and who != 'hamdi' else None; H.c['tuy'] = L['fur'][0][0] if L['fur'] else None; H.c['kafa'] = (pts(Hm), np.array(L['hair'][0]) * .5 + np.array(L['hair'][1]) * .3) if L['hair'] else None; 
    if L.get('boya'): H.c['beard'] = L['boya']; H.c['tuy'] = dots(beard, moustache(120, droop=26))
    t = H.texture(); m = H.m
    if L.get('tisort'):     # yakanın içindeki tişört
        T, Bc, _ = raster(m['UV'] * TX, np.zeros(len(m['P'])), m['I'], TX, TX); ok = T >= 0; X = (m['P'][m['I'][T[ok]]] * Bc[ok][:, :, None]).sum(1); nk = H.G.bone['neck_01']; w = sm(.004, -.002, X[:, 1] - (nk[1] - .012 - .30 * np.clip(X[:, 2] - nk[2], 0, .1))) * (np.abs(X[:, 0]) < .17); t[ok] = t[ok] * (1 - w[:, None]) + np.array(L['tisort'], float) * w[:, None]
    P = bodyshape(H, H.warp(m['P']), m['J'], m['W'], L['b']); out = [dict(m, P=P, N=smooth_normals(P, m['I']), mat=dict(ad='skin', rough=.75), img=jpg(t, 86))]
    e = H.G.meshes['low-poly.001']; out.append(dict(e, P=H.warp(e['P']), mat=dict(ad='eye', rough=.4), img=jpg(np.asarray(e['img'].convert('RGB')).astype(float), 90)))
    for k, s in H.G.meshes.items():
        if 'suit' in k: Q = bodyshape(H, s['P'], s['J'], s['W'], L['b']); out.append(dict(s, P=Q, mat=dict(ad='kiyafet', rough=.9), img=suit(H, s, s['P'], L['suit']))); Sp = Q; roll = L.get('sivali') and rolled(H, dict(s, P=Q), *L['sivali'])
        if 'suit' in k and L.get('sivali'): out[-1]['I'] = s['I'][roll[0]]; out += roll[1] + [watch(H, P)]
        if 'shoes' in k:      # bot koncu paçadaki yırtıktan görünmesin: paça rengini alır
            sh = np.asarray(s['img'].convert('RGB').resize((256, 256))).astype(float) * [.45, .4, .38]; T, B, _ = raster(s['UV'] * 256, np.zeros(len(s['P'])), s['I'], 256, 256); ok = T >= 0; y = (s['P'][s['I'][T[ok]]] * B[ok][:, :, None]).sum(1)[:, 1]; q = sh[ok]; q[y > .118] = L['paca']; sh[ok] = q; out.append(dict(s, mat=dict(ad='ayakkabi'), img=jpg(sh, 84)))
        if 'short' in k and L['hair']: Q = H.warp(s['P']); tp = Q[:, 1].max(); Q[:, 1] -= .010 * sm(.05, .11, Q[:, 2]) * sm(tp - .035, tp - .062, Q[:, 1]); Q[:, 2] += .002 * sm(.03, .11, Q[:, 2]); out.append(dict(s, P=Q, mat=dict(ad='sac', cut=.45, double=True), img=(tint_curl if H.c.get('sac') else tint_hair)(s['img'], *L['hair'], 11)))
    for n, (d, l, c, col) in enumerate(L['fur']): out.append(shells(H, P, t, d, l, c, col, 20 + n, f'kil{n}'))
    if who == 'levan': out += [beanie(H, P), hood(H, P)]
    if who == 'deniz': out.append(epaulettes(H, Sp, None))
    print(who, H.G.save(f'{dst}/{who}.glb', out) // 1024, 'KB', [(o['name'], len(o['I']), len(o['img'][0]) // 1024) for o in out])
if __name__ == '__main__':
    os.makedirs('/tmp/ch/out', exist_ok=True)
    for who in sys.argv[2:] or faces.P: make(who, '/tmp/ch/out')

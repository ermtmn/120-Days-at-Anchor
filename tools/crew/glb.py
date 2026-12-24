# Küçük GLB okuma/yazma yardımcıları (deri ağırlıklı kişi modelleri için)
import json, struct, io, numpy as np
from PIL import Image
CT = {5126: np.float32, 5123: np.uint16, 5121: np.uint8, 5120: np.int8, 5122: np.int16, 5125: np.uint32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
class Glb:
    def __init__(s, p):
        b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.j = json.loads(b[20:20 + n]); s.bin = b[20 + n + 8:]
        s.meshes = {}
        for nd in s.j['nodes']:
            if 'mesh' not in nd: continue
            m = s.j['meshes'][nd['mesh']]; pr = m['primitives'][0]; A = pr['attributes']; mat = s.j['materials'][pr['material']]
            t = mat.get('pbrMetallicRoughness', {}).get('baseColorTexture'); img = None
            if t: im = s.j['images'][s.j['textures'][t['index']]['source']]; img = Image.open(io.BytesIO(s.view(im['bufferView'])))
            s.meshes[m['name']] = dict(name=m['name'], node=nd['name'], P=s.acc(A['POSITION']).astype(np.float64), N=s.acc(A['NORMAL'])[:, :3].astype(np.float64), UV=s.acc(A['TEXCOORD_0']).astype(np.float64),
                J=s.acc(A['JOINTS_0']).astype(int), W=s.acc(A['WEIGHTS_0']).astype(np.float64), I=s.acc(pr['indices']).astype(int).reshape(-1, 3), mat=mat, img=img)
        sk = s.j['skins'][0]; s.joints = [s.j['nodes'][i]['name'] for i in sk['joints']]; s.ibm = s.acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); s.bone = {n: np.linalg.inv(s.ibm[i])[:3, 3] for i, n in enumerate(s.joints)}
    def view(s, i): v = s.j['bufferViews'][i]; o = v.get('byteOffset', 0); return s.bin[o:o + v['byteLength']]
    def acc(s, i):
        a = s.j['accessors'][i]; v = s.j['bufferViews'][a['bufferView']]; n = NC[a['type']]; dt = CT[a['componentType']]; st = v.get('byteStride') or dt().nbytes * n; raw = np.frombuffer(s.view(a['bufferView']), np.uint8); o = a.get('byteOffset', 0)
        d = np.stack([raw[o + k * st:o + k * st + dt().nbytes * n] for k in range(a['count'])]).tobytes() if st != dt().nbytes * n else raw[o:o + a['count'] * st].tobytes()
        d = np.frombuffer(d, dt).reshape(a['count'], n)
        if a.get('normalized'): d = d.astype(np.float64) / {5121: 255, 5123: 65535, 5120: 127, 5122: 32767}[a['componentType']]
        return d
    def save(s, p, meshes):
        """meshes: [{name,P,N,UV,J,W,I,mat:{ad,alpha,cut,double,rough}, img:(bytes,mime)|None}] — iskelet aynen kalır"""
        j = {k: s.j[k] for k in ('asset', 'scene', 'scenes')}; j['extensionsUsed'] = j['extensionsRequired'] = ['KHR_mesh_quantization']; views = []; accs = []; j['materials'] = []; j['textures'] = []; j['images'] = []; j['meshes'] = []; j['samplers'] = [{'magFilter': 9729, 'minFilter': 9987}]
        def add(b, stride=None, tgt=None): v = {'buffer': 0, 'data': b}; (v.update(byteStride=stride) if stride else 0); (v.update(target=tgt) if tgt else 0); views.append(v); return len(views) - 1
        def ac(d, ct, ty, norm=False, stride=None, tgt=34962, mm=False): a = {'bufferView': add(d.tobytes(), stride, tgt), 'componentType': ct, 'count': len(d) if ty != 'SCALAR' else d.size, 'type': ty}; (a.update(normalized=True) if norm else 0); (a.update(min=[float(x) for x in d.min(0)], max=[float(x) for x in d.max(0)]) if mm else 0); accs.append(a); return len(accs) - 1
        nodes = [dict(n) for n in s.j['nodes']]; free = [i for i, n in enumerate(nodes) if 'mesh' in n]; par = next(i for i, n in enumerate(nodes) if free[0] in n.get('children', []))
        imgs = {}
        for i in free: nodes[i].pop('mesh'); nodes[i].pop('skin', None); nodes[i]['name'] = 'bos'
        for k, m in enumerate(meshes):
            w = m['W'] / np.maximum(m['W'].sum(1, keepdims=True), 1e-9) * 255; q = np.floor(w).astype(int); r = 255 - q.sum(1); q[np.arange(len(q)), np.argmax(w - q, 1)] += r
            n = m['N'] / np.maximum(np.linalg.norm(m['N'], axis=1, keepdims=True), 1e-9); n4 = np.zeros((len(n), 4), np.int8); n4[:, :3] = np.round(n * 127); u = np.zeros((len(n), 2), np.uint16); u[:] = np.clip(np.round(np.mod(m['UV'], 1.00001) * 65535), 0, 65535)
            at = {'POSITION': ac(m['P'].astype(np.float32), 5126, 'VEC3', mm=True), 'NORMAL': ac(n4, 5120, 'VEC3', True, 4), 'TEXCOORD_0': ac(u, 5123, 'VEC2', True, 4), 'JOINTS_0': ac(m['J'].astype(np.uint8), 5121, 'VEC4'), 'WEIGHTS_0': ac(np.clip(q, 0, 255).astype(np.uint8), 5121, 'VEC4', True)}
            ix = ac(m['I'].astype(np.uint16 if len(n) < 65535 else np.uint32).reshape(-1, 1), 5123 if len(n) < 65535 else 5125, 'SCALAR', tgt=34963); mt = m['mat']; mat = {'name': mt['ad'], 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': mt.get('rough', 0.85)}, 'alphaMode': 'MASK' if mt.get('cut') else 'OPAQUE'}
            if mt.get('cut'): mat['alphaCutoff'] = mt['cut']
            if mt.get('double'): mat['doubleSided'] = True
            if m.get('img'):
                key = id(m['img'][0])
                if key not in imgs: j['images'].append({'bufferView': add(m['img'][0]), 'mimeType': m['img'][1]}); j['textures'].append({'source': len(j['images']) - 1, 'sampler': 0}); imgs[key] = len(j['textures']) - 1
                mat['pbrMetallicRoughness']['baseColorTexture'] = {'index': imgs[key]}
            j['materials'].append(mat); j['meshes'].append({'name': m['name'], 'primitives': [{'attributes': at, 'indices': ix, 'material': k, 'mode': 4}]}); nd = {'name': 'rig.' + m['name'], 'mesh': k, 'skin': 0}
            if k < len(free): nodes[free[k]] = nd
            else: nodes.append(nd); nodes[par]['children'] = nodes[par]['children'] + [len(nodes) - 1]
        j['nodes'] = nodes; sk = dict(s.j['skins'][0]); sk['inverseBindMatrices'] = ac(s.ibm.transpose(0, 2, 1).reshape(-1, 16).astype(np.float32), 5126, 'MAT4', tgt=None); j['skins'] = [sk]; j['accessors'] = accs
        data = bytearray()
        for v in views:
            while len(data) % 4: data.append(0)
            d = v.pop('data'); v['byteOffset'] = len(data); v['byteLength'] = len(d); data += d
        while len(data) % 4: data.append(0)
        j['bufferViews'] = views; j['buffers'] = [{'byteLength': len(data)}]; js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
        open(p, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(data)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(data), 0x004E4942) + bytes(data)); return 28 + len(js) + len(data)
def raster(xy, z, I, w, h):
    """ekran koordinatlı üçgenleri çizer: her piksel için (üçgen no, ağırlıklar); z büyük olan önde"""
    T = -np.ones((h, w), int); Z = np.full((h, w), -1e9); B = np.zeros((h, w, 3))
    for t, (a, b, c) in enumerate(I):
        A, Bb, C = xy[a], xy[b], xy[c]; x0, y0 = np.floor(np.minimum(np.minimum(A, Bb), C)).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(A, Bb), C)).astype(int); x0 = max(x0, 0); y0 = max(y0, 0); x1 = min(x1, w - 1); y1 = min(y1, h - 1)
        if x0 > x1 or y0 > y1: continue
        d = (Bb[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (Bb[1] - A[1])
        if abs(d) < 1e-12: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); u = ((X - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (Y - A[1])) / d; v = ((Bb[0] - A[0]) * (Y - A[1]) - (X - A[0]) * (Bb[1] - A[1])) / d; k = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6)
        if not k.any(): continue
        zz = z[a] * (1 - u - v) + z[b] * u + z[c] * v; s = (slice(y0, y1 + 1), slice(x0, x1 + 1)); k &= zz > Z[s]; Z[s][k] = zz[k]; T[s][k] = t; B[s][k] = np.stack([1 - u - v, u, v], -1)[k]
    return T, B, Z

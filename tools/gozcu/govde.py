# Gövde gözcüsü: oyunun yürüme haritasına SORMAZ. Sahnedeki gerçek yüzeyleri toplar, kişinin gerçek kemiklerinin (gövde, omuz, kol, bacak, baş)
# bu yüzeyleri kesip kesmediğine bakar. Harita yanlışsa bile yakalar. python3 tools/gozcu/govde.py [yer başına sn] [yer ...]
import asyncio, sys
from collections import Counter
from playwright.async_api import async_playwright
from davranis import START, MOVE
SN = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 60
YUZEY = """async()=>{const T=await import('three'),s=__dbg.scene,W=s._walk.crew,G={},C=.12,V=()=>new T.Vector3();
 const root=l=>{if(l!=='deck')return s._loc[l].scene;let q=W.levan.parent;const D=s._loc.deck.root;if(D)return D;for(const g of Object.values(W))if(g.userData.loc==='deck')q=g.parent;return q};
 const build=l=>{const R=root(l);R.updateMatrixWorld(true);const inv=R.matrixWorld.clone().invert(),H=new Map(),m=new T.Matrix4(),box=new T.Box3(),tr=[];
  const visit=o=>{if(!o.visible||o.userData.person||Object.values(W).includes(o)||o.name==='batch'||o.isSprite||o.isLine||o.isInstancedMesh||o.name==='cup')return;if(o.isMesh&&!o.isSkinnedMesh&&o.geometry.attributes.position&&!((o.userData.mat0||o.material).transparent&&(o.userData.mat0||o.material).opacity<.5)){const P=o.geometry.attributes.position,I=o.geometry.index;m.multiplyMatrices(inv,o.matrixWorld);const n=I?I.count:P.count,nm=o.name||o.parent?.name||o.geometry.type;
    for(let i=0;i<n;i+=3){const t=[0,1,2].map(k=>V().fromBufferAttribute(P,I?I.getX(i+k):i+k).applyMatrix4(m));box.makeEmpty();for(const v of t)box.expandByPoint(v);if(l==='deck'&&(box.max.y<2.62||box.min.y>8.5))continue;const id=tr.length;t.push(nm);tr.push(t);const a=box.min,b=box.max,F=x=>Math.floor(x/C);if((F(b.x)-F(a.x)+1)*(F(b.y)-F(a.y)+1)*(F(b.z)-F(a.z)+1)>60000)continue;const N=V().crossVectors(t[1].clone().sub(t[0]),t[2].clone().sub(t[0])).normalize(),d0=N.dot(t[0]);for(let x=F(a.x);x<=F(b.x);x++)for(let y=F(a.y);y<=F(b.y);y++)for(let z=F(a.z);z<=F(b.z);z++){if(Math.abs(N.x*(x+.5)*C+N.y*(y+.5)*C+N.z*(z+.5)*C-d0)>C)continue;const k=x+','+y+','+z;(H.get(k)||H.set(k,[]).get(k)).push(id)}}}for(const c of o.children)visit(c)};visit(R);return {R,H,tr}};
 const ray=new T.Ray(),hit=V();
 const cut=(l,a,b)=>{const g=G[l]||(G[l]=build(l)),d=b.clone().sub(a),L=d.length();if(L<1e-4)return null;d.normalize();ray.set(a,d);const seen=new Set();for(let k=0;k<=Math.ceil(L/.05);k++){const p=a.clone().addScaledVector(d,Math.min(L,k*.05)),q=g.H.get(Math.floor(p.x/C)+','+Math.floor(p.y/C)+','+Math.floor(p.z/C));if(!q)continue;for(const i of q){if(seen.has(i))continue;seen.add(i);const t=g.tr[i];if(ray.intersectTriangle(t[0],t[1],t[2],false,hit)&&hit.distanceTo(a)<=L)return t[3]}}return null};
 const SEG=[['gövde','pelvis','spine_03'],['baş','neck_01','Head'],['omuzlar','upperarm_l','upperarm_r'],['sol kol','upperarm_l','lowerarm_l'],['sağ kol','upperarm_r','lowerarm_r'],['sol ön kol','lowerarm_l','hand_l'],['sağ ön kol','lowerarm_r','hand_r'],['sol el','hand_l','middle_02_l'],['sağ el','hand_r','middle_02_r'],['sol bacak','thigh_l','calf_l'],['sağ bacak','thigh_r','calf_r'],['sol baldır','calf_l','foot_l'],['sağ baldır','calf_r','foot_r']];
 window.__govde=()=>{const l=s.location,o=[];for(const [id,g] of Object.entries(W)){const u=g.userData;if(!g.visible||u.loc!==l||!u.person||u.mode==='sleep')continue;const R=(G[l]||(G[l]=build(l))).R,inv=R.matrixWorld.clone().invert(),B=u.person.bones,P=n=>V().setFromMatrixPosition(B[n].matrixWorld).applyMatrix4(inv);
   for(const [ad,a,b] of SEG){const p=P(a),q=P(b);if(ad==='omuzlar'){const e=q.clone().sub(p).normalize().multiplyScalar(.035);q.add(e);p.sub(e)}if(ad==='baş')q.y+=.09;if(ad.includes('baldır'))q.y+=.03;const h=cut(l,p,q);if(h){const at=g.position;o.push(ad+' '+h+' içinde|'+id+'|'+(u.job||u.mode)+(u.act?'':Math.hypot(at.x-u.target.x,at.z-u.target.z)>.05?' yürürken':' dururken')+'|'+at.x.toFixed(1)+','+at.z.toFixed(1))}}}return o};window.__govdeSil=l=>{delete G[l]}}"""
async def ac(p, w=130, h=220):
    b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = await (await b.new_context(viewport={'width': w, 'height': h}, locale='tr-TR')).new_page()
    await pg.goto('http://localhost:8765/'); await pg.evaluate('localStorage.clear();localStorage.setItem("anchor120.prefs", JSON.stringify({tutOff:true,walkHint:1}))'); await pg.reload(); await pg.fill('#cap', 'E'); await pg.evaluate("document.querySelector('#go').click()"); await pg.wait_for_function('window.__dbg&&__dbg.scene._walk.crew.yasar.userData.person', timeout=120000); await pg.wait_for_timeout(1500); await pg.evaluate(YUZEY)
    return b, pg
async def main():
    async with async_playwright() as p:
        b, pg = await ac(p); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        for l in [a for a in sys.argv[1:] if not a.isdigit()] or ['deck', 'mess', 'engine', 'bridge', 'hold']:
            await pg.evaluate(START, l); await pg.wait_for_timeout(2500); C, D, n = Counter(), {}, 0
            for i in range(SN * 4):
                if i % 32 == 8: await pg.evaluate(MOVE)
                n += 1
                for x in await pg.evaluate('__govde()'): k = '|'.join(x.split('|')[:3]); C[k] += 1; D.setdefault(k, x.split('|')[3])
                await pg.wait_for_timeout(250)
            print(l, f'{n} bakış', 'temiz' if not C else f'{sum(C.values())} kesişme', flush=True)
            for k, v in C.most_common(12): print('  BULGU', k, v, '@', D[k], flush=True)
        print(errs[:3]); await b.close()
if __name__ == '__main__': asyncio.run(main())

# Eşya gözcüsü: her bölümde havada duran, iç içe geçen ve çift olan eşyaları arar; oda içi yolların eşyadan geçip geçmediğine,
# kişilerin durduğu/oturduğu yerlere bakar. python3 tools/gozcu/esya.py [url]
import asyncio, sys
from playwright.async_api import async_playwright
JS = r"""()=>{const out=[],R=__dbg.scene._loc,VX=.025,done=new Set();
for(const k in R){if(k==='deck')continue;const L=R[k];if(done.has(L))continue;done.add(L);const b=L.scene.userData.box;if(!b)continue;L.scene.updateMatrixWorld(true);
 const units=[];const nm=o=>{let n=0;o.traverse(q=>{if(q.isMesh)n++});return n};
 const size=o=>{const e=[9,9,9,-9,-9,-9];o.traverse(q=>{const p=q.isMesh&&!q.isSkinnedMesh&&q.geometry?.attributes.position;if(!p)return;const v=q.position.clone();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(q.matrixWorld);e[0]=Math.min(e[0],v.x);e[1]=Math.min(e[1],v.y);e[2]=Math.min(e[2],v.z);e[3]=Math.max(e[3],v.x);e[4]=Math.max(e[4],v.y);e[5]=Math.max(e[5],v.z)}});return e};
 const split=o=>{for(const c of o.children){if(!c.visible||c.userData.person||c.name==='batch'||c.isSprite||c.isLight)continue;if(c.isMesh&&!c.children.length){if(c.material?.transparent&&c.material.opacity<.05)continue;units.push(c);continue}if(!nm(c))continue;const e=size(c);if((e[3]-e[0])*(e[5]-e[2])>b.w*b.d*.35&&!c.isMesh)split(c);else units.push(c)}};split(L.root);
 const key=(x,y,z)=>x+','+y+','+z,own=new Map(),U=[];
 units.forEach((o,ui)=>{const S=new Set(),mats=new Set();o.traverse(q=>{const p=q.isMesh&&!q.isSkinnedMesh&&q.geometry?.attributes.position;if(!p)return;mats.add(q.geometry.type.replace('Geometry',''));const ix=q.geometry.index,n=ix?ix.count:p.count,T=[0,1,2].map(()=>q.position.clone());for(let i=0;i<n;i+=3){for(let j=0;j<3;j++)T[j].fromBufferAttribute(p,ix?ix.getX(i+j):i+j).applyMatrix4(q.matrixWorld);const[a,c,d]=T,m=Math.min(240,Math.max(1,Math.ceil(Math.max(a.distanceTo(c),a.distanceTo(d),c.distanceTo(d))/VX/1.2)));for(let u=0;u<=m;u++)for(let v=0;v<=m-u;v++){const e=u/m,f=v/m,g=1-e-f;S.add(key(Math.floor((a.x*g+c.x*e+d.x*f)/VX),Math.floor((a.y*g+c.y*e+d.y*f)/VX),Math.floor((a.z*g+c.z*e+d.z*f)/VX)))}}});
  const e=size(o);U.push({o,S,e,n:nm(o),t:[...mats].slice(0,3).join('+')});for(const s of S){let a=own.get(s);if(!a)own.set(s,a=[]);a.push(ui)}});
 const d=u=>(u.o.name||u.t)+'×'+u.n+' ['+u.e.map(v=>v.toFixed(2)).join(' ')+']';
 const ys=(L.floors||[0]);
 // havada duran
 U.forEach((u,i)=>{const e=u.e;if(ys.some(f=>Math.abs(e[1]-f)<.05||Math.abs(e[4]-f-b.h)<.12)||e[0]<-b.w/2+.09||e[3]>b.w/2-.09||e[2]<-b.d/2+.09||e[5]>b.d/2-.09)return;let t=false;for(const s of u.S){const[x,y,z]=s.split(',').map(Number);for(let a=-1;a<2&&!t;a++)for(let c=-1;c<2&&!t;c++)for(let q=-1;q<2&&!t;q++){const w=own.get(key(x+a,y+c,z+q));if(w&&w.some(j=>j!==i))t=true}if(t)break}if(!t)out.push('HAVADA | '+k+' | '+d(u))});
 // iç içe: iki ayrı eşyanın yüzeyleri birbirinin içinde (ortak hücre çok ve derin)
 const pair=new Map();for(const[s,a]of own)if(a.length>1)for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){const q=a[i]+'-'+a[j];pair.set(q,(pair.get(q)||0)+1)}
 for(const[q,n]of pair){const[i,j]=q.split('-').map(Number),A=U[i],B=U[j];if(n<14)continue;if(A.n<2&&B.n<2)continue;const big=u=>(u.e[3]-u.e[0]>b.w*.6||u.e[5]-u.e[2]>b.d*.6);if(big(A)||big(B))continue;const dep=[0,1,2].map(a=>Math.min(A.e[a+3],B.e[a+3])-Math.max(A.e[a],B.e[a]));if(Math.min(...dep)<.035)continue;out.push('İÇİÇE | '+k+' | '+n+' hücre, derinlik '+Math.min(...dep).toFixed(2)+' | '+d(A)+' <> '+d(B))}
 // çiftler (karar gözle): aynı yapıda 2 büyük eşya
 const sig={};U.forEach(u=>{if(u.n<4)return;const g=[u.n,u.t,...[0,1,2].map(a=>(u.e[a+3]-u.e[a]).toFixed(1))].join('|');(sig[g]=sig[g]||[]).push(u)});for(const g in sig)if(sig[g].length===2)out.push('ÇİFT? | '+k+' | '+sig[g].map(d).join(' <> '));
}return out}"""
CREW = r"""()=>{const s=__dbg.scene,o=[],nav=s._roomNav;for(const k in s._loc){const L=s._loc[k];if(k==='deck'||L.floors)continue;const N=nav(L);if(!N)continue;const P={};(L.walk||[]).forEach((p,i)=>P['walk'+i]=p);for(const[a,b]of Object.entries(L.idle||{}))P['idle.'+a]=b;for(const[a,b]of Object.entries(L.work||{}))P['work.'+a]=b;
 for(const n in P){const q=N.near(P[n]),d=Math.hypot(q.x-P[n].x,q.z-P[n].z);if(d>(n.startsWith('work')?.3:.1))o.push('YER | '+k+' | '+n+' eşyanın içinde/dibinde ('+d.toFixed(2)+')')}
 const E=Object.entries(P);for(const[a,p]of E)for(const[b,q]of E){if(a>=b)continue;const r=[N.near(p),...N.path(p,q),N.near(q)];let bad=0;for(let i=1;i<r.length;i++){const n=Math.ceil(r[i].distanceTo(r[i-1])/.04);for(let t=1;t<n;t++){const v=r[i-1].clone().lerp(r[i],t/n);if(!N.ok(v.x,v.z))bad++}}if(bad*.04>.2)o.push('YOL | '+k+' | '+a+'→'+b+' eşyadan geçiyor '+(bad*.04).toFixed(2))}}return o}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await (await b.new_context(viewport={'width': 300, 'height': 500}, locale='tr-TR')).new_page(); pg.set_default_timeout(300000)
        await pg.goto(sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/'); await pg.evaluate('localStorage.setItem("anchor120.prefs", JSON.stringify({tutOff:true,walkHint:1}))'); await pg.reload(); await pg.fill('#cap', 'E'); await pg.click('#go'); await pg.wait_for_timeout(4000)
        for x in await pg.evaluate(JS): print(x)
        for x in await pg.evaluate(CREW): print(x)
        await b.close()
asyncio.run(main())

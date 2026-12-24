import asyncio
from playwright.async_api import async_playwright
JS="""()=>{const out={},R=__dbg.scene._loc;for(const k in R){const L=R[k],F=[];L.scene.updateMatrixWorld(true);
 L.scene.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||!o.geometry?.attributes?.position||o.parent?.name==='batch')return;let v=true,q=o;while(q){if(!q.visible||q.userData.person)v=false;q=q.parent}if(!v)return;
  const m=o.userData.mat0||o.material;if(m.transparent||m.polygonOffset||m.isShaderMaterial||Array.isArray(m))return;
  const g=o.geometry,p=g.attributes.position,ix=g.index;const P=[];for(let i=0;i<p.count;i++)P.push(o.position.clone().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));
  const n=ix?ix.count:p.count;if(n>3000)return;const face={};
  for(let i=0;i<n;i+=3){const t=[0,1,2].map(j=>P[ix?ix.getX(i+j):i+j]);const N=t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0]));const A=N.length();if(A<1e-5)continue;N.divideScalar(A);
   for(const [ax,a,b] of [['x','y','z'],['y','x','z'],['z','x','y']]){if(Math.abs(N[ax])<.9999)continue;const key=ax+Math.sign(N[ax])+t[0][ax].toFixed(4);const f=face[key]||(face[key]={ax,s:Math.sign(N[ax]),d:t[0][ax],a0:9e9,a1:-9e9,b0:9e9,b1:-9e9,A:0});f.A+=A/2;for(const u of t){f.a0=Math.min(f.a0,u[a]);f.a1=Math.max(f.a1,u[a]);f.b0=Math.min(f.b0,u[b]);f.b1=Math.max(f.b1,u[b])}}}
  for(const f of Object.values(face)){const box=(f.a1-f.a0)*(f.b1-f.b0);if(f.A>box*.7)F.push({...f,o,c:m.color?.getHexString(),map:m.map?.uuid,mu:m.uuid})}});
 const bx=L.scene.userData.box;const res=[];for(let i=0;i<F.length;i++)for(let j=i+1;j<F.length;j++){const a=F[i],b=F[j];if(a.o===b.o||a.ax!==b.ax||a.s!==b.s||Math.abs(a.d-b.d)>.0012||a.c===b.c&&a.map===b.map)continue;
  const w=Math.min(a.a1,b.a1)-Math.max(a.a0,b.a0),h=Math.min(a.b1,b.b1)-Math.max(a.b0,b.b0);if(w<.012||h<.012||w*h<.0015)continue;
  if(bx){const hw=(a.ax==='x'?bx.w:bx.d)/2; if(a.ax!=='y'&&a.s*a.d>hw-.12)continue; if(a.ax==='y'&&a.s>0&&(L.floors||[0]).some(y=>a.d>=y+bx.h-.03&&a.d<y+bx.h+.1))continue; if(a.ax==='y'&&a.s<0&&a.d<.5)continue;} if(bx&&(a.ax==='x'&&(a.s*a.d>bx.w/2-.02)||a.ax==='z'&&(a.s*a.d>bx.d/2-.02)))continue;
  const g=[Math.max(a.a0,b.a0)+w/2,Math.max(a.b0,b.b0)+h/2].map(v=>+v.toFixed(2));res.push([+(w*h).toFixed(4),a.ax+(a.s>0?'+':'-')+a.d.toFixed(3),g.join('/'),a.c+' '+b.c].join(' | '))}
 out[k]=res.sort((x,y)=>parseFloat(y)-parseFloat(x))}return out}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await (await b.new_context(viewport={'width':300,'height':500},locale='tr-TR')).new_page()
        await pg.goto('http://localhost:8765/'); await pg.evaluate('localStorage.setItem("anchor120.prefs", JSON.stringify({tutOff:true,walkHint:1}))'); await pg.reload(); await pg.fill('#cap','E'); await pg.click('#go'); await pg.wait_for_timeout(1500)
        for k,v in (await pg.evaluate(JS)).items(): print('==',k,len(v)); [print('  ',x) for x in v[:40]]
        await b.close()
asyncio.run(main())

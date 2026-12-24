# levha/tablo/saat gibi resimli düz yüzeylerin önü kapalı mı: her birinden 0.8 birim ileri ışın
import asyncio
from playwright.async_api import async_playwright
JS="""async()=>{const T=await import('/js/../vendor/three.module.js').catch(()=>null);return !!T}"""
SCAN="""()=>{const out=[],R=__dbg.scene._loc;let RC=null;for(const k in R){const L=R[k];L.scene.updateMatrixWorld(true);const M=[],S=[];
 L.scene.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||o.parent?.name==='batch'||o.name==='window')return;let q=o,v=true;while(q){if(!q.visible||q.userData.person||q.userData.noWear&&q.type==='Group'&&q.name!=='')v=false;q=q.parent}if(!v)return;const m=o.userData.mat0||o.material;if(Array.isArray(m))return;
  const t=o.geometry.type;if((t==='PlaneGeometry'||t==='CircleGeometry')&&m.map&&m.map.image&&!m.transparent)S.push(o);if(!m.transparent&&!m.isShaderMaterial)M.push(o)});
 const tris=[];for(const o of M){const p=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:p.count,P=[];for(let i=0;i<p.count;i++)P.push(o.position.clone().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));for(let i=0;i<n;i+=3)tris.push([P[ix?ix.getX(i):i],P[ix?ix.getX(i+1):i+1],P[ix?ix.getX(i+2):i+2],o])}
 for(const o of S){const g=o.geometry;g.computeBoundingBox();const b=g.boundingBox,V=o.position,c=V.clone().set(0,0,0).applyMatrix4(o.matrixWorld),n=V.clone().set(0,0,1).transformDirection(o.matrixWorld);if(Math.abs(n.y)>.6)continue;
  const near=tris.filter(t=>t[3]!==o&&t.slice(0,3).some(p=>p.distanceTo(c)<2.2));let hit=0,tot=0;const by={};
  for(let i=0;i<7;i++)for(let j=0;j<5;j++){const x=b.min.x+(b.max.x-b.min.x)*(.06+.88*i/6),y=b.min.y+(b.max.y-b.min.y)*(.08+.84*j/4);if(g.type==='CircleGeometry'&&Math.hypot(x,y)>b.max.x*.9)continue;tot++;
   const O=V.clone().set(x,y,0).applyMatrix4(o.matrixWorld).addScaledVector(n,.002);let h=null;for(const t of near){const e1=t[1].clone().sub(t[0]),e2=t[2].clone().sub(t[0]),p=n.clone().cross(e2),d=e1.dot(p);if(Math.abs(d)<1e-9)continue;const s=O.clone().sub(t[0]),u=s.dot(p)/d;if(u<0||u>1)continue;const q=s.cross(e1),w=n.dot(q)/d;if(w<0||u+w>1)continue;const l=e2.dot(q)/d;if(l>0&&l<.8){h=t[3];by[h.geometry.type.replace('Geometry','')+' '+(h.userData.mat0||h.material).color?.getHexString()+' @'+l.toFixed(2)]=1}}if(h)hit++}
  if(hit)out.push(k+' | '+(hit/tot*100|0)+'% | '+g.type+' '+(b.max.x-b.min.x).toFixed(2)+'x'+(b.max.y-b.min.y).toFixed(2)+' '+c.toArray().map(v=>v.toFixed(2))+' | '+Object.keys(by).slice(0,5).join(', '))}}
 return out}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await (await b.new_context(viewport={'width':300,'height':500},locale='tr-TR')).new_page()
        await pg.goto('http://localhost:8765/'); await pg.evaluate('localStorage.setItem("anchor120.prefs", JSON.stringify({tutOff:true,walkHint:1}))'); await pg.reload(); await pg.fill('#cap','E'); await pg.click('#go'); await pg.wait_for_timeout(1500)
        for x in await pg.evaluate(SCAN): print(x)
        await b.close()
asyncio.run(main())

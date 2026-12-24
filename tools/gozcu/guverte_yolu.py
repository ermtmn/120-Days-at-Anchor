# mürettebat yolları: rastgele iki nokta arasında yol, engel/merdiven içinden geçiyor mu
import asyncio
from playwright.async_api import async_playwright
JS="""()=>{const w=__dbg.scene._walk,D=w.DECK,V=w.crew.riza.position,P=(x,z)=>V.clone().set(x,D,z);const pts=[];let g=0;while(pts.length<60&&g++<9999){const x=-3+Math.random()*6,z=-12.8+Math.random()*32;if(w.crewFree(x,z))pts.push(P(x,z))}
 const chk=(a,b)=>{const n=Math.ceil(a.distanceTo(b)/.05);let bad=0;for(let k=1;k<n;k++){const p=a.clone().lerp(b,k/n);if(Math.abs(p.y-D)<.03&&!w.crewFree(p.x,p.z))bad++}return bad*.05};
 let bad=0,n=0,worst=[],t0=performance.now();for(let i=0;i<300;i++){const a=pts[Math.random()*60|0],b=pts[Math.random()*60|0],r=[a,...w.deckPath(a,b),b];let s=0;for(let k=1;k<r.length;k++)s+=chk(r[k-1],r[k]);n++;if(s>.12){bad++;worst.push([s.toFixed(2),a.x.toFixed(2),a.z.toFixed(2),b.x.toFixed(2),b.z.toFixed(2),r.length].join(' '))}}
 const rooms={};for(const l of ['engine','hold','mess','bridge'])for(const sd of [-1,1]){const r=w.roomRoute(l,sd),a=pts[3],R=[a,...w.deckPath(a,r[0]),...r];let s=0;for(let k=1;k<R.length;k++)s+=chk(R[k-1],R[k]);rooms[l+sd]=s.toFixed(2)}
 return {n,bad,worst:worst.slice(0,6),rooms,ms:((performance.now()-t0)/300).toFixed(1)}}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await (await b.new_context(viewport={'width':300,'height':500},locale='tr-TR')).new_page()
        await pg.goto('http://localhost:8765/'); await pg.evaluate('localStorage.setItem("anchor120.prefs", JSON.stringify({tutOff:true,walkHint:1}))'); await pg.reload(); await pg.fill('#cap','E'); await pg.click('#go'); await pg.wait_for_timeout(3000)
        print(await pg.evaluate(JS)); await b.close()
asyncio.run(main())

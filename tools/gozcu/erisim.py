import asyncio
from playwright.async_api import async_playwright
JS="""()=>{const {floorAt,DECK}=__dbg.scene._walk,S=0.05,seen=new Map(),q=[[-2.72,10.4,DECK]];const key=(x,z,f)=>Math.round(x/S)+','+Math.round(z/S)+','+Math.round(f*2);
 seen.set(key(...q[0]),q[0]);while(q.length){const [x,z,f]=q.pop();for(const [a,b] of [[S,0],[-S,0],[0,S],[0,-S]]){const g=floorAt(x+a,z+b,f);if(g==null)continue;const k=key(x+a,z+b,g);if(!seen.has(k)){const n=[x+a,z+b,g];seen.set(k,n);q.push(n)}}}
 const P=[...seen.values()],lv={ana:p=>Math.abs(p[2]-DECK)<.05,bas_kasara:p=>Math.abs(p[2]-DECK-1.22)<.02&&p[1]<-13,kat1:p=>Math.abs(p[2]-DECK-2.17)<.02,kanat:p=>Math.abs(p[2]-DECK-4.21)<.03,kic:p=>p[1]>18.8&&p[2]<DECK+1};
 const o={n:P.length};for(const k in lv){const L=P.filter(lv[k]);for(const s of [-1,1]){const M=L.filter(p=>p[0]*s>0);o[k+(s<0?'_iskele':'_sancak')]=M.length?[Math.min(...M.map(p=>p[1])).toFixed(1),Math.max(...M.map(p=>p[1])).toFixed(1)]:null}}return o}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await (await b.new_context(viewport={'width':300,'height':500},locale='tr-TR')).new_page()
        await pg.goto('http://localhost:8765/'); await pg.evaluate('localStorage.setItem("anchor120.prefs", JSON.stringify({tutOff:true,walkHint:1}))'); await pg.reload(); await pg.fill('#cap','E'); await pg.click('#go'); await pg.wait_for_timeout(4000)
        print(await pg.evaluate(JS)); await b.close()
asyncio.run(main())

import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await (await b.new_context(viewport={'width':200,'height':320},locale='tr-TR')).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.evaluate('localStorage.setItem("anchor120.prefs", JSON.stringify({tutOff:true,walkHint:1}))'); await pg.reload(); await pg.fill('#cap','E'); await pg.click('#go'); await pg.wait_for_timeout(4000)
        await pg.click('[data-act="report"]',timeout=120000)
        r=await pg.evaluate("""()=>new Promise(R=>{const w=__dbg.scene._walk,t0=performance.now(),o={kare:0,ihlal:{},gez:{}},m=performance.now;const f=()=>{o.kare++;for(const [id,g] of Object.entries(w.crew)){const u=g.userData;if(!g.visible||u.loc!=='deck'||Math.abs(g.position.y-w.DECK)>.03)continue;(o.gez[id]=o.gez[id]||{})[Math.round(g.position.z)]=1;u.nextWander=Math.min(u.nextWander||0,1);
          const x=g.position.x,z=g.position.z;if([[.07,0],[-.07,0],[0,.07],[0,-.07]].every(d=>!w.crewFree(x+d[0],z+d[1]))&&!(Math.abs(z-12.6)<.1)&&!(z<-12.6)&&!(z>10&&z<10.3)){const k=id+' '+g.position.x.toFixed(1)+','+g.position.z.toFixed(1);o.ihlal[k]=(o.ihlal[k]||0)+1}}
          if(performance.now()-t0>300000){for(const k in o.gez)o.gez[k]=Object.keys(o.gez[k]).map(Number).sort((a,b)=>a-b).filter((v,i,a)=>i==0||i==a.length-1);R(o)}else requestAnimationFrame(f)};f()})""")
        print(r,errs[:3]); await b.close()
asyncio.run(main())

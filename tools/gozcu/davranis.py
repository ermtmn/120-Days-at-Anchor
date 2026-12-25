# Davranış gözcüsü: mürettebatı odalarda ve güvertede dolaştırır, saniyede 4 kez bakar: eşyanın içinden geçen, sandalye varken ayakta bekleyen,
# yerinde yürüyen (takılan), iç içe giren, havada duran var mı. python3 tools/gozcu/davranis.py [oda başına sn]
import asyncio, sys
from collections import Counter
from playwright.async_api import async_playwright
SN = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 35
START = """l=>{const s=__dbg.scene,S=__dbg.S;S.phase='day';S.clock=660;S.events=[];S.jobs=[];S.gen='on';s.setLocation(l);const W=s._walk.crew,L=s._loc[l];let i=0;for(const g of Object.values(W)){const u=g.userData,p=l==='deck'?null:L.walk[i++%L.walk.length];u.exiting=u.exitDone=false;u.wander=p?{loc:l,pos:p.clone(),face:0}:null;u.nextWander=1e9}s.setState(S);window.__lw=l}"""
MOVE = """()=>{const s=__dbg.scene,l=window.__lw,W=s._walk.crew,L=s._loc[l];if(l==='deck'){for(const g of Object.values(W)){if(Math.random()<.35)g.userData.nextWander=0}return}for(const g of Object.values(W))if(Math.random()<.4){const p=s._crewNav(L)?.near(L.walk[Math.random()*L.walk.length|0].clone())||L.walk[0];g.userData.wander={loc:l,pos:p,face:Math.random()*6}}s.setState(__dbg.S)}"""
LOOK = """()=>{const s=__dbg.scene,l=window.__lw,W=Object.entries(s._walk.crew),L=s._loc[l],o=[],N=l==='deck'||L.floors?null:s._crewNav(L);for(const [id,g] of W){const u=g.userData;if(!g.visible||u.loc!==l)continue;const p=g.position,d=Math.hypot(u.target.x-p.x,u.target.z-p.z);
 if(N&&u.mode!=='sit'&&!N.ok(p.x,p.z)){const n=N.near(p),e=Math.hypot(n.x-p.x,n.z-p.z);if(e>.1)o.push('eşyanın içinde|'+id+'|'+p.x.toFixed(1)+','+p.z.toFixed(1))}
 if(l==='deck'&&Math.abs(p.y-s._walk.DECK)<.03&&!s._walk.crewFree(p.x,p.z))o.push('engelin içinde|'+id+'|'+p.x.toFixed(1)+','+p.z.toFixed(1));
 if(l==='mess'&&u.mode==='idle'&&d<.05&&!u.job)o.push('salonda ayakta bekliyor|'+id+'|');
 if(d>.06){const q=u._gz||[0,0,0];const m=Math.hypot(p.x-q[0],p.z-q[1]);u._gz=[p.x,p.z,m<.004?q[2]+1:0];if(u._gz[2]>10)o.push('yerinde yürüyor|'+id+'|'+p.x.toFixed(1)+','+p.z.toFixed(1))}else u._gz=null;
 for(const [i2,h] of W)if(i2>id&&h.visible&&h.userData.loc===l&&Math.abs(h.position.y-p.y)<.6&&Math.hypot(h.position.x-p.x,h.position.z-p.z)<.24)o.push('iç içe|'+id+'+'+i2+'|')}return o}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await (await b.new_context(viewport={'width': 130, 'height': 220}, locale='tr-TR')).new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.evaluate('localStorage.setItem("anchor120.prefs", JSON.stringify({tutOff:true,walkHint:1}))'); await pg.reload(); await pg.fill('#cap', 'E'); await pg.evaluate("document.querySelector('#go').click()"); await pg.wait_for_function('window.__dbg&&__dbg.scene._walk.crew.yasar.userData.person', timeout=120000); await pg.wait_for_timeout(1500)
        for l in sys.argv[2:] or ['mess', 'bridge', 'engine', 'hold', 'deck']:
            await pg.evaluate(START, l); await pg.wait_for_timeout(2500); C = Counter()
            for i in range(SN * 4):
                if i % 32 == 8: await pg.evaluate(MOVE)
                for x in await pg.evaluate(LOOK): C[x] += 1
                await pg.wait_for_timeout(250)
            bad = [(k, n) for k, n in C.most_common() if n >= 3]; print(l, 'bulgu yok' if not bad else '', flush=True)
            for k, n in bad[:12]: print('  BULGU', k, n, flush=True)
        print(errs[:4]); await b.close()
if __name__ == "__main__": asyncio.run(main())

# Kalabalık gözcüsü: beş kişiyi aynı dar odada durmadan yürütür ve HER KAREDE en yakın iki kişinin arasını ölçer (gövde yarıçapı 0,15: 0,30 altı değme).
# python3 tools/gozcu/kalabalik.py [oda başına oyun saniyesi] [oda ...]
import asyncio, sys
from playwright.async_api import async_playwright
from davranis import START, MOVE
SN = int(sys.argv[1]) if len(sys.argv) > 1 else 90
HOOK = """()=>{const s=__dbg.scene,W=s._walk.crew;window.__k={};const R=requestAnimationFrame.bind(window);const f=()=>{R(f);const l=window.__lw;if(!l)return;const k=__k[l]||(__k[l]={n:0,min:9,bad:0,run:0,maxrun:0,who:{},st:{},stuck:0,far:0,wl:0});if(window.__pas){window.__pas--;return}k.n++;const L=Object.entries(W).filter(([,g])=>g.visible&&g.userData.loc===l);let b=0;
 for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i][1],c=L[j][1];if(Math.abs(a.position.y-c.position.y)>.6||(a.userData.mode==='sit'&&c.userData.mode==='sit'))continue;const d=Math.hypot(a.position.x-c.position.x,a.position.z-c.position.z);k.min=Math.min(k.min,d);if(d<.295){b=1;const q=L[i][0]+'+'+L[j][0]+' '+a.userData.mode+'/'+c.userData.mode;k.who[q]=(k.who[q]||0)+1}}
 k.bad+=b;k.run=b?k.run+1:0;k.maxrun=Math.max(k.maxrun,k.run);
 const N=l==='deck'||s._loc[l].floors?null:s._crewNav(s._loc[l]);for(const [id,g] of L){const u=g.userData,p=g.position,d=Math.hypot(u.target.x-p.x,u.target.z-p.z);if(N&&u.mode==='idle'&&!N.ok(p.x,p.z)){const n=N.near(p);if(Math.hypot(n.x-p.x,n.z-p.z)>.1)k.wl++}if(d>.06&&u.blkT>.3)k.stuck++;if(d>.06)k.far++}};R(f)}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await (await b.new_context(viewport={'width': 120, 'height': 200}, locale='tr-TR')).new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.add_init_script("for(const k of ['drawElements','drawArrays']){const P=WebGL2RenderingContext.prototype,f=P[k];P[k]=function(){if(window.__ciz!==false)return f.apply(this,arguments)}}")
        await pg.goto('http://localhost:8765/'); await pg.evaluate('localStorage.setItem("anchor120.prefs", JSON.stringify({tutOff:true,walkHint:1}))'); await pg.reload(); await pg.fill('#cap', 'E'); await pg.evaluate("document.querySelector('#go').click()"); await pg.wait_for_function('window.__dbg&&__dbg.scene._walk.crew.yasar.userData.person', timeout=120000); await pg.wait_for_timeout(1500); await pg.evaluate('window.__ciz=false'); await pg.evaluate(HOOK); kotu = 0
        for l in sys.argv[2:] or ['engine', 'bridge', 'hold', 'mess', 'deck']:
            await pg.evaluate('window.__lw=null'); await pg.evaluate(START, l); await pg.evaluate('window.__pas=5')
            for i in range(SN // 4): await pg.wait_for_timeout(4000); await pg.evaluate(MOVE)
            k = await pg.evaluate('l=>__k[l]', l); kotu += k['bad']; print(l, f"{k['n']} kare, en yakın {k['min']:.3f}, değen kare {k['bad']} (en uzun {k['maxrun']}), eşya içinde {k['wl']}, bekleyen %{100 * k['stuck'] / max(1, k['far']):.0f}", k['who'] or '', flush=True)
        print('SONUÇ', 'değme yok' if not kotu else f'{kotu} karede değme', errs[:3]); await b.close()
if __name__ == '__main__': asyncio.run(main())

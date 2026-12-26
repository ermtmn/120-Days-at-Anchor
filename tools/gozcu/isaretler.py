# İşaret gözcüsü: güvertede ve odalarda her yöne bakarken olay işaretleri ve kuşbakışı birbirini, İşler düğmesini ya da düğmeleri örtüyor mu? Her görünen işaretin ortasına dokunulunca kendisi mi açılır?
# python3 tools/gozcu/isaretler.py [genişlik yükseklik]
import asyncio, sys
from collections import Counter
from playwright.async_api import async_playwright
from govde import ac
async def main():
    boy = [(int(sys.argv[1]), int(sys.argv[2]))] if len(sys.argv) > 2 else [(375, 667), (393, 852)]
    async with async_playwright() as p:
        for w, h in boy:
            b, pg = await ac(p, w, h); C, n, eksik = Counter(), 0, Counter()
            for i in range(2):
                await pg.evaluate("document.querySelector('[data-act=report]')?.click()"); await pg.wait_for_timeout(600)
            await pg.evaluate("import('/js/engine.js').then(E=>{const S=__dbg.S;S.phase='day';S.clock=420;for(const j of ['water','clean','cook','watch','chart','wash'])E.startJob(S,j)})")   # iş sürerken İşler düğmesi görünür
            for loc in ['deck', 'mess', 'engine', 'bridge', 'hold']:
                await pg.evaluate("l=>{const S=__dbg.S;S.phase='day';S.clock=420;S.jobs=S.jobs||[];S.res.u=60;S.events=['d_salary','d_intern','d_idle','s2_rats2','g_waste_oil','g_seagull','e1_question','dd_16'];__dbg.scene.setLocation(l);__dbg.scene.setState(S,{})}", loc); await pg.wait_for_timeout(1500); G = set(); ist = set()
                for a in range(10):
                    await pg.evaluate("a=>{const c=__dbg.scene._cam;c.gYaw=c.yaw=a}", a * .628); await pg.wait_for_timeout(700)
                    r = await pg.evaluate("""()=>{const o=[],ok=[],all=[];for(const e of document.querySelectorAll('#marks [data-ev],#marks .viewbtn')){const k=e.dataset.k;if(/ready|running|\\bev\\b/.test(e.className))all.push(k);if(getComputedStyle(e).visibility==='hidden')continue;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,t=document.elementFromPoint(x,y);if(t&&e.contains(t))ok.push(k);else if(/ready|running|\\bev\\b/.test(e.className))o.push(k+' örtülü: '+(t?.closest('[data-k],button,.hdr')?.className||t?.className||'ekran dışı'))}return {o,ok,all}}""")
                    n += 1; C.update(loc + ' ' + x for x in r['o']); G |= set(r['ok']); ist |= set(r['all'])
                for k in ist - G: eksik[loc + ' ' + k] += 1
            print(f'{w}x{h}', n, 'bakış,', 'temiz' if not C and not eksik else f'{sum(C.values())} örtülme', dict(C.most_common(8)), 'hiç dokunulamayan:', list(eksik), flush=True); await b.close()
if __name__ == '__main__': asyncio.run(main())

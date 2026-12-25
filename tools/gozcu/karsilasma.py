# Karşılaşma gözcüsü: yan geçitte ve baş/kıç geçişlerinde iki kişiyi karşılıklı yürütür; değmeden, mezarnaya girmeden geçip varıyorlar mı. python3 tools/gozcu/karsilasma.py
import asyncio
from playwright.async_api import async_playwright
from govde import ac
async def main():
    async with async_playwright() as p:
        b, pg = await ac(p); bad = 0
        await pg.evaluate("()=>{const s=__dbg.scene,S=__dbg.S;S.phase='day';S.clock=660;S.events=[];S.jobs=[];s.setLocation('deck');for(const g of Object.values(s._walk.crew))g.userData.nextWander=1e9}")
        for ad, a, c in [('sancak geçit', (2.5, -8), (2.5, 6)), ('iskele geçit', (-2.45, 6), (-2.5, -8)), ('ambar arası', (-2.4, -3.45), (2.4, -3.45)), ('kıç yan geçit', (2.68, 9.6), (2.68, 17.5))]:
            await pg.evaluate("""([a,c])=>{const s=__dbg.scene,W=s._walk.crew,S=__dbg.S,D=s._walk.DECK;const put=(id,p,q)=>{const g=W[id],u=g.userData;u.exiting=u.exitDone=false;u.wander={loc:'deck',pos:g.position.clone().set(p[0],D,p[1]),face:0};s.setState(S);g.position.set(p[0],D,p[1]);u.target.copy(g.position);u.path=[];u.dest=g.position.clone();u.wander={loc:'deck',pos:g.position.clone().set(q[0],D,q[1]),face:0}};for(const id of ['riza','yasar','deniz']){W[id].userData.wander={loc:'mess',pos:W[id].position.clone(),face:0}}put('hamdi',a,c);put('levan',c,a);window.__mn=9;s.setState(S)}""", [a, c])
            G, v, mn = {}, 0, 9
            for i in range(330):
                await pg.wait_for_timeout(150); q = await pg.evaluate("""([a,c])=>{const W=__dbg.scene._walk.crew,h=W.hamdi.position,l=W.levan.position;return [Math.hypot(h.x-l.x,h.z-l.z),Math.hypot(h.x-c[0],h.z-c[1]),Math.hypot(l.x-a[0],l.z-a[1]),__govde().filter(x=>/hamdi|levan/.test(x))]}""", [a, c]); mn = min(mn, q[0])
                for x in q[3]: G[x.split('|')[0]] = G.get(x.split('|')[0], 0) + 1
                if q[1] < .5 and q[2] < .5: v = i * .15; break
            G = {k: n for k, n in G.items() if n > 7}; ok = v and mn > .295 and not G; bad += not ok; print('tamam' if ok else 'BULGU', ad, f'en yakın {mn:.2f}', f'{v:.0f} sn' if v else 'varamadılar ' + str(q[:3]), G or '', flush=True)
        print('SORUNLU', bad); await b.close()
if __name__ == '__main__': asyncio.run(main())

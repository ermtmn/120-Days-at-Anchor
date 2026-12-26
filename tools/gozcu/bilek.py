# Bilek gözcüsü: her işte ve ayakta/masada bileğin ön kola göre büküldüğü açı ölçülür (karşı kemikten, resimden değil).
# İnsan bileği avuç/el üstü yönünde ~60°, başparmak/serçe yönünde ~35° rahat bükülür; aşan BULGU olur. python3 tools/gozcu/bilek.py [CIKTI]
import asyncio, sys
from playwright.async_api import async_playwright
from govde import ac
from gorev import BEK
FLEX, DEV = 60, 38
async def main():
    async with async_playwright() as p:
        b, pg = await ac(p, 393, 700); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200])); bad = 0
        for j, (l, w, *_ ) in [(k, v) for k, v in BEK.items() if k in sys.argv[1:] or not sys.argv[1:]]:
            await pg.evaluate("""([j,l,w])=>{const S=__dbg.S,n=Date.now();S.phase='day';S.clock=660;S.report.seen=true;S.events=[];S.weather=j==='rain'?'rain':'clear';S.gen='on';S.jobs=[{id:j,start:n,end:n+9e6}];for(const g of Object.values(__dbg.scene._walk.crew))g.userData.nextWander=1e9;__dbg.scene.setLocation(l==='deck'?'mess':'deck');__dbg.scene.setState(S);__dbg.scene.setLocation(l);__dbg.scene.setState(S)}""", [j, l, w])
            try: await pg.wait_for_function("([w,j])=>{const u=__dbg.scene._walk.crew[w].userData;return u.job===j&&!u.path.length&&(u.act?.job===j||j==='fish'&&__dbg.scene._rod.visible)}", arg=[w, j], timeout=70000)
            except Exception: print('BULGU', j, 'kişi işe varmadı'); bad += 1; continue
            await pg.wait_for_timeout(3500); M = {'l': [0, 0], 'r': [0, 0]}; ms = 0
            for _ in range(60 if j == 'fish' else 24):
                q = await pg.evaluate("w=>{const u=__dbg.scene._walk.crew[w].userData,P=u.person.poser;return [P.wrist('l'),P.wrist('r'),u.act?.miss||0]}", w); ms = max(ms, q[2])
                for s, v in zip('lr', q): M[s] = [max(M[s][i], abs(v[i]), key=abs) for i in (0, 1)]
                await pg.wait_for_timeout(180)
            e = [f"{ad} bilek {M[s][0]}°/{M[s][1]}°" for s, ad in (('l', 'sol'), ('r', 'sağ')) if M[s][0] > FLEX or M[s][1] > DEV]; bad += bool(e)
            print('BULGU' if e else 'tamam', j, w, 'sol', M['l'], 'sağ', M['r'], f'yetişme {ms * 146:.1f} cm', '; '.join(e), flush=True)
        await pg.evaluate("()=>{const S=__dbg.S;S.jobs=[];S.weather='clear';__dbg.scene.setLocation('mess');__dbg.scene.setState(S);__dbg.scene.gather(['riza','hamdi','yasar','levan','deniz','nehir','tarik'])}"); await pg.wait_for_timeout(4000); M = {}
        for _ in range(120):   # masada çay ve sigara
            for w, v in (await pg.evaluate("()=>Object.fromEntries(Object.entries(__dbg.scene._walk.crew).filter(([,g])=>g.userData.act).map(([k,g])=>[k,[...g.userData.person.poser.wrist('l'),...g.userData.person.poser.wrist('r')].map(Math.abs)]))")).items(): M[w] = [max(a, b) for a, b in zip(M.get(w, [0] * 4), v)]
            await pg.wait_for_timeout(250)
        for w, v in M.items(): e = max(v[0], v[2]) > FLEX or max(v[1], v[3]) > DEV; bad += e; print('BULGU' if e else 'tamam', 'masa', w, 'sol', v[:2], 'sağ', v[2:])
        print('toplam bulgu', bad, errs[:3]); await b.close()
if __name__ == '__main__': asyncio.run(main())

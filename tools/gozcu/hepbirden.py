# Hep birden gözcüsü: güvertedeki bütün işler aynı anda verilince herkes kendi işine varıyor mu? Dar yan geçidi kapatan biri (balık tutan) arkasındakini
# süresiz bekletirse yakalar. python3 tools/gozcu/hepbirden.py [en çok sn]
import asyncio, sys
from playwright.async_api import async_playwright
from govde import ac
SETLER = [['chain', 'fish', 'antenna', 'laundry'], ['lash', 'rope', 'ext', 'sound'], ['grease', 'bucket', 'rain', 'ext'], ['fish', 'paint', 'sound', 'wash'], ['net', 'paint', 'sound', 'wash'], ['fish', 'rain', 'sound'], ['fish', 'wash', 'sound', '<'], ['fish', 'rain', 'sound', '<<']]
async def main():
    sn = int(sys.argv[1]) if len(sys.argv) > 1 else 150; kotu = 0
    async with async_playwright() as p:
        for L in SETLER:
            bas = '<' in L or '<<' in L; kim = 'nehir' if '<<' in L else 'tarik'; L = [j for j in L if '<' not in j]   # '<': yıkayan baş taraftan gelir, yolunu balık tutan kapatmıştır
            b, pg = await ac(p); await pg.evaluate("L=>import('/js/engine.js').then(E=>{const S=__dbg.S;S.board={day:S.day,ids:L};if(L.includes('lash'))S.day=180,S.board.day=180;S.phase='day';S.clock=420;S.events=[];S.weather=L.includes('rain')?'rain':'clear';for(const j of L)E.startJob(S,j,Date.now(),true);for(const j of S.jobs)j.end+=9e5;__dbg.scene.setLocation('deck');__dbg.scene.setState(S,{})})", L)
            if bas: await pg.wait_for_timeout(12000); await pg.evaluate("w=>{const g=__dbg.scene._walk.crew[w],l=__dbg.scene._walk.crew.levan;l.userData.path=[];l.position.copy(l.userData.target.set(-2.65,2.5,5.6));g.position.set(-2.4,2.5,5.22);const T=w==='tarik'?g.position.clone().set(-1,2.5,10.55):g.position.clone().set(.75,2.5,10.35);const P=__dbg.scene._walk.mainPath(g.position,T);g.userData.path=P.slice(1);g.userData.path.push(T);g.userData.target.copy(g.userData.path.shift())}", kim)
            for i in range(sn // 3):
                await pg.wait_for_timeout(3000)
                q = await pg.evaluate("L=>L.map(j=>{const e=Object.entries(__dbg.scene._walk.crew).find(([i,g])=>g.userData.job===j);if(!e)return j+' başlamadı';const g=e[1],u=g.userData;return u.path.length||Math.hypot(g.position.x-u.target.x,g.position.z-u.target.z)>.05?j+' '+e[0]+' yolda '+g.position.x.toFixed(1)+','+g.position.z.toFixed(1):null}).filter(Boolean)", L)
                if not q: break
            kotu += bool(q); print('BULGU' if q else 'tamam', '+'.join(L), '(baştan)' if bas else '', f'{(i + 1) * 3} sn', '; '.join(q), flush=True); await b.close()
    print('SORUNLU', kotu)
if __name__ == '__main__': asyncio.run(main())

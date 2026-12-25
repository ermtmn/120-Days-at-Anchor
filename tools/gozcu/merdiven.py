# Merdiven gözcüsü: aynı merdivende biri inerken biri çıkar, kapıda iki kişi karşılaşır; sıkışmadan, değmeden bitiyor mu. python3 tools/gozcu/merdiven.py [tur]
import asyncio, sys
from playwright.async_api import async_playwright
from govde import ac
async def main():
    async with async_playwright() as p:
        b, pg = await ac(p); bad = 0; N = int(sys.argv[1]) if len(sys.argv) > 1 else 5
        await pg.evaluate("()=>{const s=__dbg.scene,S=__dbg.S;S.phase='day';S.clock=660;S.events=[];S.jobs=[];s.setLocation('deck');for(const g of Object.values(s._walk.crew))g.userData.nextWander=1e9}")
        for n in range(N):
            await pg.evaluate("""n=>{const s=__dbg.scene,W=s._walk.crew,S=__dbg.S,D=s._walk.DECK,ids=['riza','hamdi','levan'];const V=(x,z)=>W.riza.position.clone().set(x,D,z);
              ids.forEach((id,i)=>{const g=W[id],u=g.userData;if(u.loc==='deck'){u.wander={loc:i%2?'mess':'bridge',pos:s._loc.mess.walk[0].clone(),face:0}}else{u.wander={loc:'deck',pos:V((n%2?1:-1)*(2.3+.1*i),9.2-i*.4),face:0}}});s.setState(S);window.__mn=9}""", n)
            v, mn, R = 0, 9, []
            for i in range(400):
                await pg.wait_for_timeout(150); q = await pg.evaluate("""()=>{const W=__dbg.scene._walk.crew,L=Object.values(W).filter(g=>g.visible&&g.userData.loc==='deck');let m=9;for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(Math.abs(L[i].position.y-L[j].position.y)<.6)m=Math.min(m,Math.hypot(L[i].position.x-L[j].position.x,L[i].position.z-L[j].position.z));return [m,L.every(g=>!g.userData.exiting&&!g.userData.path.length&&Math.hypot(g.position.x-g.userData.target.x,g.position.z-g.userData.target.z)<.06),L.map(g=>g.position.toArray().map(v=>+v.toFixed(1)).join(','))]}"""); mn = min(mn, q[0])
                if q[1] and i > 6: v = i * .15; break
            ok = v and mn > .29; bad += not ok; print('tamam' if ok else 'BULGU', n + 1, f'en yakın {mn:.2f}', f'{v:.0f} sn' if v else 'bitmedi ' + ' | '.join(q[2]), flush=True)
        print('SORUNLU', bad); await b.close()
if __name__ == '__main__': asyncio.run(main())

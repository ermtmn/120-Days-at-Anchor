# Gece kartları turu: her gece olayını gerçek arayüzle açar, kartın saati / yeri / kişileri ile ekrandakini karşılaştırır ve kare çeker.
# python3 tools/gozcu/gece_kartlari.py CIKTI [kart ...]
import asyncio, sys, os
from playwright.async_api import async_playwright
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
ESYA = {'en_zeynep': ['tarik', 'telefon'], 's2n_theft': ['levan', 'konserve'], 'n_bottle': ['levan', 'şişe']}   # kartta adı geçen, kişinin elinde görünmesi gereken eşya
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await (await b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=1, locale='tr-TR')).new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.evaluate('localStorage.clear(); localStorage.setItem("anchor120.prefs", JSON.stringify({tutOff:true,walkHint:1}))'); await pg.reload(); await pg.wait_for_timeout(500)
        await pg.fill('#cap', 'E'); await pg.click('#go'); await pg.wait_for_function('window.__dbg&&__dbg.scene._walk.crew.yasar.userData.person', timeout=120000); await pg.wait_for_timeout(1500); await pg.click('[data-act="report"]', timeout=120000)
        ids = sys.argv[2:] or await pg.evaluate("import('/js/nights.js').then(m=>Object.keys(m.NIGHT))"); bad = 0
        for i in ids:
            await pg.evaluate("""async id=>{const N=(await import('/js/nights.js')).NIGHT[id],E=await import('/js/engine.js'),S=__dbg.S;S.phase='day';S.nightCard=null;S.events=[];S.gen='on';S.weather=N.wx||'clear';S.sea='calm';document.querySelector('[data-tab="crew"]')?.click();document.querySelector('[data-tab="deck"]')?.click();
              if(N.cast==='pair')S.pair={a:'riza',b:'levan'};S.phase='night';S.nightCard=id;S.clock=N.at;if(N.setWx)S.weather=N.setWx;if(N.setSea)S.sea=N.setSea;document.querySelector('[data-tab="crew"]')?.click();document.querySelector('[data-tab="deck"]')?.click()}""", i)
            await pg.wait_for_timeout(4500)
            r = await pg.evaluate("""async id=>{const n=await import('/js/nights.js'),N=n.nightOf(id,__dbg.S.pair),s=__dbg.scene,c=s._walk.crew;const gor=N.cast.filter(q=>{const p=c[q].userData.person?.bones.Head.getWorldPosition(s._camera.position.clone());if(!p)return false;p.project(s._camera);const y=(-p.y*.5+.5)*innerHeight,x=(p.x*.5+.5)*innerWidth,sh=document.querySelector('#sheet')?.getBoundingClientRect().top??innerHeight;return p.z<1&&x>8&&x<innerWidth-8&&y>90&&y<sh}).length;return {gor,n:N.cast.length,loc:s.location,want:N.loc,clock:document.querySelector('.daypill em')?.textContent,at:N.at,miss:N.cast.filter(q=>c[q].userData.loc!==N.loc||!c[q].visible),txt:document.querySelector('#sheet')?.innerText.slice(0,90)}}""", i)
            hm = f"{r['at']//60:02d}:{r['at']%60:02d}"; e = [] if r['loc'] == r['want'] else [f"yer {r['loc']}≠{r['want']}"]
            if r['clock'] != hm: e.append(f"saat {r['clock']}≠{hm}")
            if r['n'] and r['gor'] < min(r['n'], 1 if r['loc'] in ('deck', 'corridor') else 2): e.append(f"olaydaki kişiler ekranda görünmüyor ({r['gor']}/{r['n']})")
            if r['miss']: e.append('sahnede yok: ' + ','.join(r['miss']))
            if i in ESYA and not await pg.evaluate("([w,t])=>{const u=__dbg.scene._walk.crew[w].userData;return !!u.act?.tools?.includes(t)&&u.act.miss<.02}", ESYA[i]): e.append(f"kartta yazan {ESYA[i][1]} {ESYA[i][0]} elinde değil")
            bad += bool(e); print('BULGU' if e else 'tamam', i, hm, r['loc'], '; '.join(e)); await pg.screenshot(path=f'{out}/{i}.jpg', type='jpeg', quality=85)
        print('toplam', len(ids), 'bulgu', bad, errs[:4]); await b.close()
asyncio.run(main())

# Dokunuş gözcüsü: parmak yoldayken işaret yerinden kayarsa dokunuş yine hedeflenen olayın kartını açıyor mu? Duran işaret de denenir.
# python3 tools/gozcu/dokunus.py
import asyncio
from playwright.async_api import async_playwright
YER = "()=>[...document.querySelectorAll('#marks .mk.ev')].filter(e=>getComputedStyle(e).visibility!=='hidden').map(e=>{const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,t=document.elementFromPoint(x,y);return {j:e.dataset.ev,x,y,ok:!!t&&e.contains(t)}}).filter(o=>o.ok)"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); kotu = n = 0
        c = await b.new_context(viewport={'width': 393, 'height': 852}, has_touch=True, is_mobile=True, locale='tr-TR'); pg = await c.new_page(); await pg.goto('http://localhost:8765/'); await pg.evaluate('localStorage.clear(); localStorage.setItem("anchor120.prefs", JSON.stringify({tutOff:true,walkHint:1}))'); await pg.reload(); await pg.wait_for_timeout(500)
        await pg.fill('#cap', 'E'); await pg.click('#go'); await pg.wait_for_function('window.__dbg&&__dbg.scene._walk.crew.yasar.userData.person', timeout=120000); await pg.wait_for_timeout(1500); await pg.click('[data-act="report"]', timeout=120000); await pg.evaluate("()=>{const S=__dbg.S;S.events=['d_salary','d_intern','d_idle','s2_rats2','g_waste_oil','g_seagull','e1_question','dd_16'];S.weather='clear'}")
        kapa = "()=>{document.querySelector('#sheet [data-act=close]')?.click()}"; acik = "()=>document.querySelector('#sheet.on [data-side]')?(document.querySelector('#sheet').innerText||'').slice(0,40):null"
        async def dene(ad, kay):
            nonlocal kotu, n
            for loc in ('deck', 'mess', 'engine', 'bridge'):
                await pg.evaluate("l=>{__dbg.scene.setLocation(l);__dbg.scene.setState(__dbg.S,{})}", loc); await pg.wait_for_timeout(1600); L = await pg.evaluate(YER)
                for o in L[:3]:
                    await pg.wait_for_timeout(900); L2 = {q['j']: q for q in await pg.evaluate(YER)}
                    if o['j'] not in L2: continue
                    o = L2[o['j']]; g = await pg.evaluate("([j,kay,X,Y])=>new Promise(R=>{window.__son=null;const c=__dbg.scene._cam;c.gYaw=c.yaw=c.yaw+kay;const e=document.querySelector(`#marks [data-ev=\"${j}\"]`),b0=e.getBoundingClientRect(),b=b0.left;let k=0;const vur=()=>{const t=document.elementFromPoint(X,Y),q=new Touch({identifier:1,target:t,clientX:X,clientY:Y}),ev=(n,l)=>new TouchEvent(n,{bubbles:true,cancelable:true,touches:l,targetTouches:l,changedTouches:[q]});t.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1,clientX:X,clientY:Y,pointerType:'touch'}));t.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,cancelable:true,touches:[q],targetTouches:[q],changedTouches:[q]}));t.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1,clientX:X,clientY:Y,pointerType:'touch'}));if(t.dispatchEvent(ev('touchend',[])))t.click()};const f=()=>{k++;if(!kay||Math.hypot(e.getBoundingClientRect().left-b,e.getBoundingClientRect().top-b0.top)>8||k>20)vur(),R(Math.round(e.getBoundingClientRect().left-b));else requestAnimationFrame(f)};requestAnimationFrame(f)})", [o['j'], kay, o['x'], o['y']])
                    await pg.wait_for_timeout(900); s = await pg.evaluate(acik); n += 1
                    dogru = await pg.evaluate("j=>{const e=document.querySelector('#sheet.on [data-side]');return !!e&&(e.dataset.id||e.dataset.card||j)===j}", o['j'])
                    if not dogru: kotu += 1; print('BULGU', ad, loc, o['j'], 'kayma', g, 'px →', s)
                    await pg.evaluate(kapa); await pg.wait_for_timeout(350)
        await dene('duran işaret', 0); await dene('kayan işaret', .5)
        print(n, 'dokunuş', 'SORUNLU', kotu); await b.close()
asyncio.run(main())

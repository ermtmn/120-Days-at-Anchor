import asyncio, sys
from playwright.async_api import async_playwright
V=eval(open(sys.argv[1]).read()); S=int(sys.argv[2])
CUT="""bg=>{const s=__dbg.scene,sc=s._loc.deck.scene,ship=s._loc.deck.root,T=ship.position.constructor;if(!window.__kids){let top=ship;while(top.parent!==sc)top=top.parent;window.__kids=sc.children.filter(c=>c!==top&&!c.isLight);for(const c of window.__kids)sc.remove(c);window.__C=sc.fog&&sc.fog.color.constructor;window.__fog=sc.fog}
 if(!window.__C){let m;ship.traverse(o=>{if(o.material&&o.material.color)m=o.material.color});window.__C=m.constructor}const col=new window.__C(bg);Object.defineProperty(sc,'background',{get:()=>col,set(){},configurable:true});Object.defineProperty(sc,'fog',{get:()=>null,set(){},configurable:true})}"""
UNCUT="()=>{const sc=__dbg.scene._loc.deck.scene;delete sc.background;delete sc.fog;sc.background=null;if(window.__fog)sc.fog=window.__fog;for(const c of window.__kids||[])sc.add(c);window.__kids=null}"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg = await (await b.new_context(viewport={'width':S,'height':S}, device_scale_factor=1, locale='tr-TR')).new_page(); pg.on('pageerror',lambda e:print('ERR',str(e)[:200])); pg.set_default_timeout(120000)
        await pg.goto('http://localhost:8765/'); await pg.evaluate('localStorage.clear(); localStorage.setItem("anchor120.prefs", JSON.stringify({tutOff:true,walkHint:1}))'); await pg.reload(); await pg.wait_for_timeout(500)
        await pg.evaluate("document.querySelector('#cap').value='E';document.querySelector('#cap').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#go').click()"); await pg.wait_for_function('window.__dbg&&__dbg.scene._walk.crew.yasar.userData.person', timeout=120000); await pg.wait_for_timeout(2500)
        await pg.evaluate("document.querySelector('[data-act=report]')?.click()")
        await pg.add_style_tag(content='body *:not(#cv):not(:has(#cv)){display:none!important} #cv{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important}')
        await pg.evaluate("""()=>{window.dispatchEvent(new Event('resize'));__dbg.scene.setDeckWalk(false);for(const g of Object.values(__dbg.scene._walk.crew)){g.userData.nextWander=1e9;if(g.userData.tag)g.userData.tag.material.visible=false}
          __dbg.scene._loc.deck.root.traverse(o=>{const m=o.material;const i=m&&!Array.isArray(m)&&m.map&&m.map.image;if(i&&i.width===512&&(i.height===88||i.height===144))o.visible=false})}""")
        last=None
        for n,(ph,ck,wx),tg,d,y,pc,cut in V:
            if last!=(ph,ck,wx): await pg.evaluate("([a,b,c])=>{const S=__dbg.S;Object.assign(S,{phase:a,clock:b,weather:c,sea:'calm',gen:'on'});__dbg.scene.setState(S)}",[ph,ck,wx]); await pg.wait_for_timeout(22000); last=(ph,ck,wx)
            await pg.evaluate("([tg,d,y,p])=>{const c=__dbg.scene._cam; c.gTarget=c.gTarget||c.target.clone(); c.gTarget.set(...tg); c.target.set(...tg); c.gYaw=c.yaw=y;c.gPitch=c.pitch=p;c.gZoom=c.zoom=d/30}",[list(tg),d,y,pc]); await pg.wait_for_timeout(5000)
            if not cut: await pg.screenshot(path=f'/tmp/ic/{n}.png'); continue
            for nm,c in (('k','#000000'),('w','#ffffff')): await pg.evaluate(CUT,c); await pg.wait_for_timeout(3500); await pg.screenshot(path=f'/tmp/ic/{n}_{nm}.png')
            await pg.evaluate(UNCUT); print(n,flush=True)
        await b.close()
asyncio.run(main())

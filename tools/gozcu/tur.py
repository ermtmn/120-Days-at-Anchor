# Göz turu: oyunu açar, istenen durumda (gün/saat/hava) her yeri göz hizasından fotoğraflar; kareler tek tek gözle incelenir.
# python3 tools/gozcu/tur.py CIKTI [--url http://localhost:8765/] [--durum gunduz|aksam|gece|yagmur|gece-yagmur] [--kart KART] [--kisi] "yer,x,y,z,yaw,pitch" ...
# --yer "yasar=mess+riza=bridge": kişiyi o yere koyar ("yasar=is:cook": o işi yaptırır). Nokta verilmezse her odanın dört köşesinden ve güvertenin 14 noktasından otomatik tur yapılır. --kisi: kişinin karşısına geçer (yer yerine ad: "yasar,1.2" = 1.2 birim önünden)
import asyncio, sys, os, json
from playwright.async_api import async_playwright
A = sys.argv[1:]; out = A.pop(0); os.makedirs(out, exist_ok=True); opt = {}
pts = []
while A:
    a = A.pop(0)
    if a in ('--url', '--durum', '--kart', '--bekle', '--gun', '--yer'): opt[a[2:]] = A.pop(0)
    else: pts.append(a)
ST = {'gunduz': dict(phase='day', clock=660, weather='clear', sea='calm'), 'aksam': dict(phase='evening', clock=1080, weather='clear', sea='calm'), 'gece': dict(phase='night', clock=1260, weather='clear', sea='calm'),
      'yagmur': dict(phase='day', clock=660, weather='rain', sea='moderate'), 'gece-yagmur': dict(phase='night', clock=1260, weather='rain', sea='light')}
SET = """([st,kart,gun,yer])=>{const S0=__dbg.S,W=__dbg.scene._walk.crew;for(const g of Object.values(W)){g.userData.nextWander=1e9;g.userData.wander=null}for(const y of (yer||'').split('+').filter(Boolean)){const [id,l]=y.split('=');if(l.startsWith('is:')){S0.jobs.push({id:l.slice(3),start:Date.now(),end:Date.now()+9e6});continue}const L=__dbg.scene._loc[l];W[id].userData.wander={loc:l,pos:(L.walk?L.walk[0]:W[id].position).clone(),face:0}}
 const S=__dbg.S;Object.assign(S,st);S.gen='on';if(gun)S.day=+gun;if(kart){S.nightCard=kart}__dbg.scene.setLocation('hold2' in __dbg.scene._loc?'hold2':'hold');for(const g of Object.values(W)){g.userData.exiting=false}__dbg.scene.setState(S)}"""
GO = """([l,x,y,z,yaw,pit])=>{const s=__dbg.scene; if(s.location!==l) s.setLocation(l); if(l==='corridor') s.setFloor(Math.round((y-1.2)/2)); const c=s._cam;
 c.eye.set(x,y,z); c.gEye.set(x,y,z); c.gYaw=c.yaw=yaw; c.gPitch=c.pitch=pit; if(l==='deck'){const W=s._walk; W.pos&&Object.assign(W.pos,{x,z,f:y-1.12,ok:true})}}"""
AUTO = """()=>{const o=[],R=__dbg.scene._loc;for(const k in R){if(k==='deck')continue;const b=R[k].scene.userData.box;if(!b)continue;for(const f of (R[k].floors||[0]))for(const [sx,sz] of [[-1,-1],[1,1],[1,-1],[-1,1]]){const x=sx*(b.w/2-.35),z=sz*(b.d/2-.35);o.push([k,x,f+Math.min(1.25,b.h-.25),z,Math.atan2(x,z),.14])}}
 for(const p of [[-2.7,3.62,10.4,0,.05],[2.7,3.62,10.4,.1,.05],[0,3.62,-1.2,0,.05],[0,3.62,-1.2,3.14,-.1],[-2.7,3.62,-6,3.14,-.05],[2.7,3.62,4,2.9,-.1],[-1.6,3.62,-11,3.3,-.05],[0,3.62,-11,0,.05],[-2.5,3.62,16,0,.05],[2.5,3.62,15,3.14,-.05],[0,3.62,20.5,0,-.15],[-2.2,3.62,20.8,.9,-.1],[0,3.62,19.5,3.14,.05],[0,3.62,10.3,3.14,-.2]])o.push(['deck',...p]);return o}"""
WHO = """([id,d])=>{const g=__dbg.scene._walk.crew[id],u=g.userData,a=g.rotation.y,p=g.position;const ref=u.person.root;const h=u.seated?.95:1.15;return {loc:u.loc,at:[u.loc,p.x+Math.sin(a)*d,p.y+h,p.z+Math.cos(a)*d,a,0.12]}}"""
INFO = """()=>Object.entries(__dbg.scene._walk.crew).map(([k,g])=>k+':'+(g.visible?g.userData.loc+' '+g.userData.mode+(g.userData.seated?' oturuyor':'')+' '+[g.position.x,g.position.y,g.position.z].map(v=>v.toFixed(2)):'yok'))"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await (await b.new_context(viewport={'width': 393, 'height': 640}, device_scale_factor=1.3, locale='tr-TR')).new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto(opt.get('url', 'http://localhost:8765/')); await pg.evaluate('localStorage.clear(); localStorage.setItem("anchor120.prefs", JSON.stringify({tutOff:true,walkHint:1}))'); await pg.reload(); await pg.wait_for_timeout(500)
        await pg.fill('#cap', 'E'); await pg.click('#go'); await pg.wait_for_function('window.__dbg&&__dbg.scene._walk.crew.yasar.userData.person', timeout=120000); await pg.wait_for_timeout(2500)
        await pg.add_style_tag(content='.hdr,.locbar,.vstick,#marks,.timers,#sheet,.toast,#endday,.cta,nav,.floorbar,[data-exit]{display:none!important}')
        await pg.evaluate(SET, [ST[opt.get('durum', 'gunduz')], opt.get('kart'), opt.get('gun'), opt.get('yer')]); await pg.wait_for_timeout(int(opt.get('bekle', 6000)))
        names = ['riza', 'hamdi', 'yasar', 'levan', 'deniz', 'nehir', 'tarik']; P = []
        for a in pts:
            v = a.split(',')
            P.append(('who', v[0], [float(q) for q in v[1:]]) if v[0] in names else ('at', None, [v[0]] + [float(q) for q in v[1:]]))
        if not P: P = [('at', None, q) for q in await pg.evaluate(AUTO)]
        for i, (k, who, v) in enumerate(P):
            if k == 'who':
                w = await pg.evaluate(WHO, [who, v[0] if v else 1.2]); at = w['at']; off = v[1] if len(v) > 1 else 0
                if off:
                    import math
                    d = v[0]; g = await pg.evaluate("id=>{const g=__dbg.scene._walk.crew[id];return [g.position.x,g.position.z,g.rotation.y]}", who); a = g[2] + off; at = [at[0], g[0] + math.sin(a) * d, at[2], g[1] + math.cos(a) * d, a, 0.12]
                if len(v) > 2: at[5] = v[2]
                v = at
            await pg.evaluate(GO, v); await pg.wait_for_timeout(2600); f = f'{out}/{i:03d}.jpg'; await pg.screenshot(path=f, type='jpeg', quality=88); print(i, v[0], [round(q, 2) for q in v[1:]])
        print(await pg.evaluate(INFO)); print('HATALAR', errs[:5]); await b.close()
asyncio.run(main())

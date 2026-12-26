# Görev gözcüsü: kartta YAZAN işle karakterin YAPTIĞI aynı mı? Her işi gerçek arayüzden (işaret → kart → Başlat) başlatır, karakterin yerine yürümesini bekler, sonra ölçer:
# elinde o işin aleti var mı, el alete gerçekten değiyor mu, alet hareket ediyor mu, bakışı işte mi, gövde bir şeyin içinde mi. Her iş için iki kare çeker; kareler gözle de incelenir.
# Beklenen aletler oyunun kodundan değil bu tablodan gelir; oyuna yeni iş eklenip buraya yazılmazsa da bulgu verir. python3 tools/gozcu/gorev.py CIKTI [iş ...]
import asyncio, sys, os, re
from playwright.async_api import async_playwright
from govde import ac
BEK = {  # iş: (bölüm, kişi, kart metninde geçmesi gereken, eldeki aletler, değen el sayısı)
 'gen': ('engine', 'riza', 'Jeneratör', ['kurma kolu', 'gaz kolu'], 2), 'maint': ('engine', 'riza', 'filtre', ['filtre', 'fırça'], 2), 'water': ('engine', 'riza', 'su', ['vana'], 2),
 'clean': ('hold', 'hamdi', 'Ambar', ['süpürge'], 2), 'paint': ('deck', 'hamdi', 'boya', ['rulo', 'boya kovası'], 2), 'cook': ('mess', 'yasar', 'Yemek', ['kepçe'], 1), 'bread': ('mess', 'yasar', 'Ekmek', ['merdane'], 2),
 'chart': ('bridge', 'nehir', 'demir mevkisi', ['pergel', 'paralel cetvel'], 2), 'sound': ('deck', 'nehir', 'iskandil', ['iskandil makarası'], 2), 'wash': ('deck', 'tarik', 'güverte', ['paspas'], 2), 'dishes': ('mess', 'tarik', 'bulaşık', ['tabak', 'sünger'], 2),
 'fish': ('deck', 'levan', 'olta', ['kamış'], 2), 'net': ('deck', 'levan', 'olta', ['olta', 'iplik'], 2), 'rain': ('deck', 'deniz', 'branda', ['branda ipi'], 2), 'radio': ('bridge', 'deniz', 'elsiz', ['telsiz mikrofonu'], 1), 'watch': ('bridge', 'deniz', 'vardiya', ['dürbün'], 2),
 # dönüşümlü ve acil işler
 'bilge': ('engine', 'riza', 'tulumba', ['tulumba kolu'], 2), 'fuel': ('engine', 'riza', 'filtre', ['kayış anahtarı', 'filtre kabı'], 2), 'chain': ('deck', 'hamdi', 'çekiç', ['uzun çekiç'], 2), 'grease': ('deck', 'hamdi', 'makara', ['makara', 'yağ fırçası'], 2),
 'pantry': ('mess', 'yasar', 'erzağı', ['yazı tahtası', 'kalem'], 2), 'tea': ('mess', 'yasar', 'çay', ['çaydanlık', 'bardak'], 2), 'peel': ('mess', 'yasar', 'soyar', ['soğan', 'bıçak'], 2), 'knives': ('mess', 'yasar', 'bıçak', ['bıçak', 'bileme taşı'], 2),
 'rope': ('deck', 'levan', 'kavela', ['halat', 'kavela'], 2), 'bucket': ('deck', 'levan', 'kova', ['kova', 'çekiç'], 2), 'antenna': ('deck', 'deniz', 'anten', ['anten', 'bez'], 2), 'lamp': ('bridge', 'deniz', 'fener', ['işaret feneri', 'bez'], 2),
 'log': ('bridge', 'nehir', 'jurnal', ['kalem', 'kâğıt ağırlığı'], 2), 'meds': ('bridge', 'nehir', 'ilaç', ['ilaç şişesi', 'kutu kapağı'], 2), 'laundry': ('deck', 'tarik', 'çamaşır', ['çamaşır'], 2), 'ext': ('deck', 'tarik', 'tüp', ['yangın tüpü', 'fırça'], 2),
 'wedge': ('hold', 'tarik', 'takoz', ['tokmak', 'yama tahtası'], 2), 'lash': ('deck', 'hamdi', 'halat', ['bağlama halatı'], 2), 'pallet': ('hold', 'yasar', 'testere', ['testere', 'palet tahtası'], 2), 'search': ('hold', 'riza', 'fener', ['el feneri'], 1)
}
TUTUNUR = ('cook', 'radio')   # sol el bilerek ocak rayını / raf kenarını kavrar
OLC = """async([j,w,al])=>{const T=await import('three'),s=__dbg.scene,g=s._walk.crew[w],u=g.userData,V=()=>new T.Vector3(),o=[];const V2=V();
 if(u.job!==j)return {o:['kişi bu işi yapmıyor: '+u.job]};const tools=[];const src=j==='fish'?s._rod:g;src.updateWorldMatrix(true,true);
 for(const a of al){let t=j==='fish'?s._rod:null;if(!t)g.traverse(q=>{if(q.name===a)t=q});if(!t||!t.visible){o.push('elinde yok: '+a);continue}tools.push([a,t])}
 const tv=[];for(const [a,t] of tools)t.traverse(m=>{if(!m.isMesh)return;const P=m.geometry.attributes.position,I=m.geometry.index,n=I?I.count:P.count;for(let i=0;i<n;i+=3)tv.push(new T.Triangle(...[0,1,2].map(k=>V().fromBufferAttribute(P,I?I.getX(i+k):i+k).applyMatrix4(m.matrixWorld))))});
 const near={l:9,r:9},c=V();u.person.root.updateMatrixWorld(true);u.person.root.traverse(m=>{if(!m.isSkinnedMesh||!/base/.test(m.name))return;const J=m.geometry.attributes.skinIndex,W=m.geometry.attributes.skinWeight;for(let i=0;i<m.geometry.attributes.position.count;i++){let k=0;for(let q=1;q<4;q++)if(W.getComponent(i,q)>W.getComponent(i,k))k=q;const b=m.skeleton.bones[J.getComponent(i,k)].name;if(!/^(hand|thumb|index|middle)/.test(b))continue;m.getVertexPosition(i,V2);m.localToWorld(V2);const sd=b.slice(-1);for(const t of tv){t.closestPointToPoint(V2,c);const d=c.distanceTo(V2);if(d<near[sd])near[sd]=d}}});
 const h=u.person.bones.Head.getWorldPosition(V()),f=V().set(0,0,1).applyQuaternion(g.getWorldQuaternion(new T.Quaternion()).multiply(u.person.poser.headD()));let gz=0;if(u.act?.look){const t=u.person.root.localToWorld(u.act.look.clone());gz=f.angleTo(t.sub(h.add(V().set(0,.03,0))))*180/Math.PI}
 const yz=Math.min(...['l','r'].map(k=>{const H=u.person.bones['hand_'+k]||u.person.bones['wrist.'+(k==='l'?'L':'R')];return H?H.getWorldPosition(V()).distanceTo(h):9}));const tp=tools.map(([a,t])=>{const b=new T.Box3().setFromObject(t);return b.min.toArray().concat(b.max.toArray())}).flat();return {o,yz:yz*146,l:near.l*146,r:near.r*146,gz,tp,miss:u.act?.miss||0}}"""
async def main():
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); tum = {}
    async with async_playwright() as p:
        b, pg = await ac(p, 393, 700); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        for i in range(3):
            if await pg.evaluate("()=>!!document.querySelector('[data-act=report]')"): await pg.evaluate("document.querySelector('[data-act=report]').click()"); await pg.wait_for_timeout(600)
        J = await pg.evaluate("import('/js/jobs.js').then(m=>Object.keys(m.JOBS))")
        for j in J:
            if j not in BEK: print('BULGU', j, 'beklenen tabloda yok: işe alet ve denetim ekle'); tum[j] = 1
        for j in sys.argv[2:] or J:
            l, w, soz, al, el = BEK[j]; o = []
            await pg.evaluate("""([j,l,w])=>{const S=__dbg.S;S.testJob=j;S.phase='day';S.clock=660;S.events=[];S.jobs=[];S.jobsToday=[];S.gen=j==='gen'?'off':'on';S.weather=j==='rain'?'rain':'clear';S.res.u=60;for(const c of Object.values(S.crew)){c.health=90}for(const g of Object.values(__dbg.scene._walk.crew))g.userData.nextWander=1e9;document.querySelector('[data-tab=crew]').click();document.querySelector('[data-tab=deck]').click();document.querySelector(`#locbar [data-loc=${l}]`).click()}""", [j, l, w]); await pg.wait_for_timeout(1800)
            ok = await pg.evaluate("j=>{if(!document.querySelector('#jobpill'))return 0;__dbg.openJob(j);return 1}", j); await pg.wait_for_timeout(700)
            kart = await pg.evaluate("()=>document.querySelector('#sheet')?.innerText||''")
            if not ok: o.append('İşler düğmesi yok')
            elif soz.lower() not in kart.lower(): o.append('kart metni işi anlatmıyor: ' + kart[:60])
            if re.search(r'\bağ(ı|lar|ları)?\b', kart): o.append('kartta ağ geçiyor')
            if await pg.evaluate("()=>{const e=document.querySelector('#sheet [data-act=start]');if(!e)return 1;e.click()}"): o.append('Başlat düğmesi yok')
            try: await pg.wait_for_function("([w,j])=>{const u=__dbg.scene._walk.crew[w].userData;return u.job===j&&u.loc===__dbg.scene.location&&!u.path.length&&(u.act?.job===j||j==='fish'&&__dbg.scene._rod.visible)}", arg=[w, j], timeout=70000)
            except Exception: o.append('kişi işin başına varmadı ' + str(await pg.evaluate("w=>{const g=__dbg.scene._walk.crew[w],u=g.userData;return [u.loc,u.job,u.mode,g.position.toArray().map(v=>+v.toFixed(2)),u.target.toArray().map(v=>+v.toFixed(2)),u.path.length,u.exiting,u.blkT]}", w)))
            await pg.wait_for_timeout(3000); A = await pg.evaluate(OLC, [j, w, al]); await pg.wait_for_timeout(450); B = await pg.evaluate(OLC, [j, w, al]); await pg.wait_for_timeout(700); D = await pg.evaluate(OLC, [j, w, al])
            o += A['o']; n = 0
            if 'l' in A:
                for s, ad in (('l', 'sol'), ('r', 'sağ')): n += max(q[s] for q in (A, B, D)) < 1.2
                if n < el: o.append(f"el alete değmiyor (sol {A['l']:.1f}, sağ {A['r']:.1f} cm)")
                if max(q['miss'] for q in (A, B, D)) > .012: o.append(f"kol yetişmiyor {D['miss'] * 146:.1f} cm")
                hr = max(max(abs(x - y) for x, y in zip(A['tp'] or [0], q['tp'] or [0])) for q in (B, D))
                if min(q['yz'] for q in (A, B, D)) < 22 and j not in ('radio', 'watch'): o.append(f"el yüze değiyor ({min(q['yz'] for q in (A, B, D)):.0f} cm)")
                if hr * 146 < .4 and j != 'radio': o.append('alet hiç hareket etmiyor')
                if max(q['gz'] for q in (A, B, D)) > 32:   # baş en çok 47° eğilir, kalanı göz indirir
                     o.append(f"işine bakmıyor {D['gz']:.0f}°")
            G = {}
            for _ in range(10):
                for x in await pg.evaluate('__govde()'):
                    if '|' + w + '|' in x: G[x.split('|')[0]] = G.get(x.split('|')[0], 0) + 1
                await pg.wait_for_timeout(200)
            o += [f'gövde: {k} ({v}/10)' for k, v in G.items() if v > 2 and not (j in TUTUNUR and k.startswith('sol el'))]
            await pg.screenshot(path=f'{out}/{j}_kart.jpg', type='jpeg', quality=85)
            await pg.add_style_tag(content='.gz .hdr,.gz .locbar,.gz .vstick,.gz #marks,.gz .timers,.gz #sheet,.gz .toast,.gz #endday,.gz nav,.gz #tabbar,.gz .floorbar,.gz [data-exit]{display:none!important}'); await pg.evaluate("document.body.classList.add('gz')")
            await pg.evaluate("w=>{const s=__dbg.scene,g=s._walk.crew[w],y=g.rotation.y+.7,p=g.position,d=1.15,x=p.x+Math.sin(y)*d,z=p.z+Math.cos(y)*d,c=s._cam;c.eye.set(x,p.y+1.1,z);c.gEye.set(x,p.y+1.1,z);c.gYaw=c.yaw=y;c.gPitch=c.pitch=.3;if(s.location==='deck')Object.assign(s._walk.pos,{x,z,f:p.y,ok:true})}", w); await pg.wait_for_timeout(1300); await pg.screenshot(path=f'{out}/{j}_yakin.jpg', type='jpeg', quality=85); await pg.evaluate("document.body.classList.remove('gz')")
            tum[j] = len(o); print('BULGU' if o else 'tamam', j, '→', ', '.join(al), f"| sol {A.get('l', -1):.1f} sağ {A.get('r', -1):.1f} cm" if 'l' in A else '', '; '.join(o), flush=True)
        print('TOPLAM', len(tum), 'iş,', sum(v > 0 for v in tum.values()), 'sorunlu', errs[:3]); await b.close()
if __name__ == '__main__': asyncio.run(main())

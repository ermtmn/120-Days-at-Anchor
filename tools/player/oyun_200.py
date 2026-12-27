"""Dead Anchor için oynayış (sanal-oyuncu becerisinin robot_web.py aracıyla: --oyun tools/player/oyun_200.py).
İnsan gibi: yalnız ekranda görüneni kullanır, işareti göremezse parmağıyla etrafına bakar, düğmenin ortasını ıskalar.
Oyun durumunu (__dbg.S) karar için değil, "dokunuş işledi mi" ölçümü için okur.
Bekleme: telefonu bırakıp dönmüş gibi saat ileri alınır; toplamı TEMPO satırlarında yazılır.
Ortam: TIP=ozenli|acemi, GUN=200, KAYIT=kayit.json (o günden sürdürür)
"""
import json, os, re, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'gozcu'))
from temas import LIB, LOOK, EL, CANLI
from govde import YUZEY
from gorev import BEK
TIP = os.environ.get('TIP', 'ozenli'); GUN = int(os.environ.get('GUN', '200')); HIZ = os.environ.get('HIZ') == '1'   # HIZ=1: yalnız kart, metin ve düğme akışı; odalara ve işlere yakından bakmaz
IGNORE = [r'GPU stall', r'favicon', r'context lost', r'CONTEXT_LOST']
LOC = {k: v[0] for k, v in BEK.items()}; WHO = {k: v[1] for k, v in BEK.items()}   # iş listesi tek yerde: tools/gozcu/gorev.py
AD = dict(riza='Rıza', hamdi='Hamdi', yasar='Yaşar', levan='Levan', deniz='Deniz', nehir='Nehir', tarik='Tarık')
Z = dict(boot=False, day=1, taps=0, looks=0, wait=0, read=0, ads=0, days=[], find={}, aud=set(), last='', idle=0, done=set(), over=False)
JS = r"""()=>{ if(window.__o) return; let off=0; const n0=Date.now.bind(Date); Date.now=()=>n0()+off; window.__ileri=ms=>{off+=ms};
 const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>1&&r.height>1&&s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>.05&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth};
 const T='button,a.setrow,select,input,.vstick', nm=e=>(e.innerText||e.getAttribute('aria-label')||e.className||e.id||e.tagName).toString().trim().replace(/\s+/g,' ').slice(0,32);
 for(const P of [WebGL2RenderingContext.prototype]) for(const k of ["drawElements","drawArrays"]){const f=P[k];P[k]=function(){if(window.__ciz!==false)return f.apply(this,arguments)}}
 window.__o={vis,hit(sel,fx,fy){const L=[...document.querySelectorAll(sel)].filter(vis);if(!L.length)return null;const e=L[0],r=e.getBoundingClientRect(),x=r.left+r.width*fx,y=r.top+r.height*fy,h=document.elementFromPoint(x,y),k=h&&(h.closest(T)||h);
   return{x,y,ok:!!h&&(h===e||e.contains(h)||k===e),by:h?nm(k)+' <'+(k.className||k.tagName)+'>':'ekran dışı',dis:!!e.disabled,inn:x>0&&y>0&&x<innerWidth&&y<innerHeight}},
 cak(){const B=[...document.querySelectorAll(T)].filter(vis).filter(e=>{const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return h&&(e===h||e.contains(h))}),o=[];
   for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){if(B[i].contains(B[j])||B[j].contains(B[i]))continue;const p=B[i].getBoundingClientRect(),q=B[j].getBoundingClientRect(),w=Math.min(p.right,q.right)-Math.max(p.left,q.left),h=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top);if(w>4&&h>4&&w*h>.18*Math.min(p.width*p.height,q.width*q.height))o.push(nm(B[i])+' × '+nm(B[j]))}
   const t=document.body.innerText.split('\n').filter(x=>/undefined|NaN|\[object|\{\w+\}|\bnull\b/.test(x));return[o,t]}}}"""
def S(r, e): return r.page.evaluate("()=>{const S=window.__dbg&&window.__dbg.S;if(!S)return null;return " + e + "}")
def has(r, s): return r.page.evaluate("s=>[...document.querySelectorAll(s)].some(__o.vis)", s)
def txt(r, s):
    t = r.page.evaluate("s=>{const e=document.querySelector(s);return e?e.innerText:''}", s); Z['read'] += len(t); return t
def ciz(r, on):   # ekran kartı yok: 3D yalnız görüntü alınırken çizilir (oyun mantığı aynen işler)
    if Z['boot']: r.page.evaluate('v=>{window.__ciz=v}', on); r.wait(.9 if on else 0)
def shot(r, n): ciz(r, True); r.shot(n); ciz(r, False)
def bekle(r, sel, sn=3):
    for _ in range(int(sn * 5)):
        if has(r, sel): return True
        r.wait(.2)
    return False
def aud(r, n):
    if n in Z['aud']: return
    Z['aud'].add(n); ciz(r, True); r.wait(.3); r.audit(r.page.evaluate(CL)); r.shot('o_' + n); ciz(r, False); o, t = r.page.evaluate("()=>__o.cak()")
    if o: r.log('ÇAKIŞMA', n + ': ' + ' · '.join(o[:6]))
    if t: r.log('HATA', 'bozuk yazı, ' + n + ': ' + ' / '.join(t[:3]))
def tap(r, sel, what, chk=None):
    f = [sel, r.rng.uniform(.27, .73), r.rng.uniform(.3, .7)]; h = None
    for _ in range(8):      # insan, kayarak gelen karta durunca basar
        q = h; h = r.page.evaluate('([s,x,y])=>__o.hit(s,x,y)', f)
        if q and h and abs(q['y'] - h['y']) < 1 and abs(q['x'] - h['x']) < 1: break
        r.page.wait_for_timeout(70)
    if not h: r.log('YOK', 'düğme görünmüyor: ' + what); shot(r, 'yok_' + what); return False
    if not h['inn']: r.log('TAŞMA', 'düğme ekran dışında: ' + what)
    elif not h['ok'] and not h['dis']:
        Z.setdefault('ort', {}).setdefault(what + ' ← ' + h['by'], 0); Z['ort'][what + ' ← ' + h['by']] += 1; r.log('ÖRTÜLÜ', f"{what} düğmesinin üstünde: {h['by']}"); shot(r, 'ortulu_' + what)
    b = r.js(chk) if chk else None; r.tap(h['x'], h['y']); Z['taps'] += 1; r.wait(r.rng.uniform(.2, .4))
    if chk and h['ok'] and r.js(chk) == b:
        r.wait(.8)
        if r.js(chk) == b: Z.setdefault('olu', {}).setdefault(what, 0); Z['olu'][what] += 1; r.log('ÖLÜ', 'dokunuş işlemedi: ' + what); shot(r, 'olu_' + what); return False
    return True
def clear(r):
    for _ in range(8):
        if has(r, '.fakead'): Z['ads'] += 1; r.wait(3.2); tap(r, '.fakead button', 'reklamı kapat')
        elif has(r, '#coach .cok'):
            n = r.js("document.querySelector('#coach').dataset.id"); aud(r, 'rehber_' + n); txt(r, '#coach'); r.log('AKIŞ', f"rehber adımı: {n} ({Z['day']}. gün)"); tap(r, '#coach .cok', 'rehber Tamam ' + n); r.wait(.25)
        else: return
def tab(r, t):
    if not has(r, f'#tabbar [data-tab={t}].on'): tap(r, f'#tabbar [data-tab={t}]', 'sekme ' + t, "document.querySelector('#tabbar .on')?.dataset.tab"); r.wait(.15); clear(r)
    aud(r, 'sekme_' + t)
def go(r, l):
    if r.page.evaluate("l=>document.querySelector('#locbar .on')?.dataset.loc===l", l): return
    for _ in range(6):
        q = r.page.evaluate("l=>{const e=document.querySelector(`#locbar [data-loc=${l}]`);if(!e)return null;const r=e.getBoundingClientRect();return[r.left,r.right,r.top+r.height/2]}", l)
        if not q: return
        if q[0] >= 0 and q[1] <= r.w: break
        dx = -190 if q[1] > r.w else 190; r.swipe(r.w / 2 - dx / 2, q[2], r.w / 2 + dx / 2, q[2], .2); Z['looks'] += 1; r.wait(.5)
    tap(r, f'#locbar [data-loc={l}]', 'bölüm ' + l, '__dbg.scene.location'); r.wait(.3); clear(r); aud(r, 'oda_' + l)
def sc(r, sel): r.page.evaluate("s=>document.querySelector(s).scrollIntoView({block:'center'})", sel); r.wait(.1)
def give(r, ids):   # İşler düğmesi → kişi → işi seç → Başlat
    for who in ids:
        js = [j for j, w in WHO.items() if w == who and j not in ('rain', 'gen')]; r.rng.shuffle(js)
        if who == 'riza': js = ['gen'] + js
        if who == 'deniz': js = ['rain'] + js
        if who == 'levan' and TIP == 'ozenli': js = ['fish'] + [j for j in js if j != 'fish']
        ac = [j for j in js if j in ('wedge', 'lash', 'pallet', 'search')]; js = ac + [j for j in js if j not in ac]   # acil iş önce
        tab(r, 'deck')
        if not has(r, '#jobpill'): r.log('YOK', 'İşler düğmesi yok'); shot(r, 'isler_yok'); return
        if not tap(r, '#jobpill', 'İşler düğmesi') or not bekle(r, '#sheet.on .jrow'): r.log('ÖLÜ', 'İşler düğmesi listeyi açmadı'); shot(r, 'liste_yok'); clear(r); continue
        aud(r, 'isler_listesi'); txt(r, '#sheet'); q = f'#sheet [data-who={who}]'
        if not r.page.evaluate("s=>!!document.querySelector(s)", q): kapat(r); continue
        sc(r, q); tap(r, q, 'kişi ' + who)
        if not bekle(r, '#sheet.on [data-startjob]', 2): kapat(r); continue
        aud(r, 'is_secimi'); txt(r, '#sheet')
        for j in js:
            q = f'#sheet [data-startjob={j}]'
            if not r.page.evaluate("s=>{const e=document.querySelector(s);return !!e&&!e.disabled}", q): continue
            sc(r, q); r.wait(.15)
            if tap(r, q, 'işi başlat ' + j, '__dbg.S.jobs.length'): kapat(r); isine_bak(r, j); break
        kapat(r); clear(r)
def kapat(r):
    if has(r, '#sheet.on [data-act=close]'): tap(r, '#sheet [data-act=close]', 'kartı kapat'); r.wait(.2)
def isine_bak(r, j):   # başlattığı işin yanına gidip bakar: karakter kartta yazan işi, o işin aletiyle mi yapıyor
    l, w, _, al, _ = BEK[j]
    if HIZ or Z.setdefault('isg', {}).get(j, 0) >= 3: return
    r.page.evaluate("l=>{__dbg.scene.setLocation(l);__dbg.scene.setState(__dbg.S)}", l)
    for _ in range(200):
        r.page.wait_for_timeout(300)
        q = r.page.evaluate("([w,j,al])=>{const s=__dbg.scene,g=s._walk.crew[w],u=g.userData;if(!__dbg.S.jobs.some(x=>x.id===j))return 2;if(u.job!==j||u.loc!==s.location||u.path.length)return 0;if(j==='fish')return s._rod.visible?1:0;if(u.act?.job!==j)return 0;const n=new Set();g.traverse(o=>n.add(o.name));return al.every(a=>n.has(a))&&u.act.miss<.012?1:0}", [w, j, al])
        if q: break
    Z['isg'][j] = Z['isg'].get(j, 0) + 1
    if not q: r.log('GÖREV', f"{Z['day']}. gün {j}: {w} yazan işi yapmıyor ya da aleti yok " + str(r.page.evaluate("w=>{const s=__dbg.scene,g=s._walk.crew[w],u=g.userData,f=v=>v.x.toFixed(1)+','+v.y.toFixed(1)+','+v.z.toFixed(1);return [u.loc,s.location,u.job,u.mode,f(g.position),'→',f(u.target),u.path.length,'takılma',u.blkT,'yol verme',!!u.yield,'iş',u.act?.job,'kol',u.act?.miss,'kaptan',f(s._cam.eye)].join(' ')}", w))); shot(r, 'gorev_' + j); Z.setdefault('gor', {}).setdefault('görev ' + j, 0); Z['gor']['görev ' + j] += 1
    for _ in range(3): gozle(r); r.page.wait_for_timeout(200)
def tempo(r):
    r.log('GÖREV', 'yerinde bakılan işler: ' + ' '.join(f'{k}×{v}' for k, v in Z.get('isg', {}).items()))
    r.log('GÖZCÜ', f"{Z.get('bakis', 0)} kez etrafına baktı")
    for a, b in ((1, 30), (31, 80), (81, 140), (141, 200)):
        L = [Z.get('gen', {}).get(d, -1) for d in range(a, b + 1)]; L = [x for x in L if x >= 0]
        if L: r.log('JENERATÖR', f"{a}-{b}. gün: {len(L)} akşamın {sum(L)}'i ışıklı (%{100 * sum(L) / len(L):.0f}), en uzun karanlık {max(map(len, ''.join(map(str, L)).split('1')))} gün")
    for n, a, b in (('1. gün', 1, 1), ('2-3. gün', 2, 3), ('4-30. gün', 4, 30), ('31-140', 31, 140), ('141+', 141, 999)):
        L = [d for d in Z['days'] if a <= d['d'] <= b]
        if L:
            m = lambda k: sum(d[k] for d in L) / len(L)
            r.log('TEMPO', f"{n} ({len(L)} gün): dokunuş {m('taps'):.0f}, etrafa bakma {m('looks'):.1f}, bekleme {m('wait') / 60:.1f} dk, okuma {m('read'):.0f} harf, reklam {m('ads'):.1f}, elde ≈{(m('taps') * 1.6 + m('looks') * 1.2 + m('read') / 18) / 60:.1f} dk")
    for j, v in sorted(Z['find'].items(), key=lambda q: -sum(q[1]) / len(q[1])): r.log('ARAMA', f'"{j}" işareti: {len(v)} kez arandı, ortalama {sum(v) / len(v):.1f} kaydırma')
    for k, t in (('ort', 'ÖRTÜLÜ'), ('olu', 'ÖLÜ'), ('kayip', 'KAYIP'), ('gor', 'GÖZCÜ')):
        for m, n in sorted(Z.get(k, {}).items(), key=lambda q: -q[1])[:10]: r.log('TOPLAM', f'{n}× {t}: {m}')
CL = None
def gozle(r):   # oynarken etrafına da bakar: el-eşya teması, bakışlar, masaya giren beden (tools/gozcu/temas.py); üç kez üst üste görülen bildirilir
    if HIZ or not r.page.evaluate("()=>!!window.__dbg?.scene?._walk?.crew.yasar.userData.person"): return
    if not r.page.evaluate("()=>!!window.__tm"): r.page.evaluate(LIB); r.page.evaluate(YUZEY)
    L = set(r.page.evaluate(LOOK)[0]) | set(r.page.evaluate(EL)) | set(r.page.evaluate(CANLI)) | {x for x in r.page.evaluate('__govde()') if 'baldır' not in x and not ('yasar' in x or 'deniz' in x) or 'gövde' in x or 'baş' in x}; G = Z.setdefault('goz', {}); Z['bakis'] = Z.get('bakis', 0) + 1
    for k in list(G):
        if k not in {'|'.join(x.split('|')[:2]) for x in L}: G[k] = 0
    for x in L:
        k = '|'.join(x.split('|')[:2]); G[k] = G.get(k, 0) + 1
        if G[k] == 3: r.log('GÖZCÜ', f"{Z['day']}. gün, {S(r, 'S.phase')}, {S(r, 'S.nightCard')}: {x}"); Z.setdefault('gor', {}).setdefault(k, 0); Z['gor'][k] += 1; shot(r, 'goz_' + re.sub(r'[^a-z]', '', k.lower())[:24])
def play(r):
    global CL
    if 'w0' not in Z:   # 5. günden sonra düğmeler arası oyalanma kısalır (reklam süresi hariç), 200 gün makul sürede bitsin
        Z['w0'] = r.wait; r.wait = lambda sn: Z['w0'](sn * .2 if HIZ else sn if sn >= 3 or Z['day'] <= 5 else sn * .4)
    import __main__; CL = __main__.COLLECT; r.js(JS)
    if Z['over']: r.t0 = -1e9; return True            # bitti: ana döngü dursun
    if not Z['boot']:
        if os.environ.get('KAYIT'):
            r.page.evaluate("t=>localStorage.setItem('anchor120.save.v2',t)", open(os.environ['KAYIT']).read()); r.page.reload(); r.wait(2); r.js(JS)
            r.page.wait_for_function('()=>window.__dbg&&window.__dbg.scene&&window.__dbg.scene.ready', timeout=60000); r.wait(1.5); r.js(JS)
            Z['day'] = S(r, 'S.day'); Z['boot'] = True; Z['c0'] = {k: Z[k] for k in ('taps', 'looks', 'wait', 'read', 'ads')}; return True
        aud(r, 'giris')
        if r.a.dil.startswith('en') and not has(r, '[data-l=en].on'): r.log('HATA', 'telefon İngilizce ama oyun Türkçe açıldı')
        tap(r, '#cap', 'ad kutusu'); r.page.keyboard.type('Ermet', delay=50); r.page.keyboard.press('Enter'); tap(r, '#go', 'Başla')
        r.page.wait_for_function('()=>window.__dbg&&window.__dbg.scene&&window.__dbg.scene.ready', timeout=60000); r.wait(1.5); Z['boot'] = True; Z['c0'] = {k: Z[k] for k in ('taps', 'looks', 'wait', 'read', 'ads')}; return True
    if r.a.dil.startswith('en'):   # İngilizce oyunda Türkçe kalmış metin
        for t in r.page.evaluate("()=>[...document.querySelectorAll('body *')].filter(e=>e.offsetParent&&![...e.children].length).map(e=>e.innerText||'').filter(t=>/[ğışİĞŞçöüÇÖÜ]/.test(t.replace(/Yaşar|Rıza|Tarık|İstanbul|Türkçe/g,'')))"):
            if t not in Z.setdefault('tr', set()): Z['tr'].add(t); r.log('DİL', 'İngilizce oyunda Türkçe metin: ' + t[:120]); shot(r, f"dil_{len(Z['tr'])}")
    gozle(r); clear(r); st = S(r, "({d:S.day,p:S.phase,c:S.clock,e:S.events.length,j:S.jobs.length,n:S.nightCard,s:S.report&&S.report.seen,k:S.stats.cards})")
    if has(r, '.journalv'):
        aud(r, 'son_ekrani'); r.log('MAÇ', 'SON: ' + r.page.inner_text('.jhead').replace('\n', ' · ')[:230]); shot(r, 'son_ust'); r.page.evaluate("()=>document.querySelector('.journalv').scrollTo(0,9999)"); shot(r, 'son_alt'); tempo(r); Z['over'] = True; return True
    if st is None: return False
    if st['d'] != Z['day']:
        now = {k: Z[k] for k in Z['c0']}; Z['days'].append({k: now[k] - Z['c0'][k] for k in now} | dict(d=Z['day'])); Z['c0'] = now; Z['day'] = st['d']
        if st['d'] % 10 == 0 or st['d'] == 5: r.log('MAÇ', f"{st['d']}. gün " + S(r, "Object.entries(S.res).map(([k,v])=>k+Math.round(v)).join(' ')+' | '+Object.entries(S.crew).map(([k,p])=>k+(p.onboard?' '+[p.trust,p.morale,p.health].map(Math.round).join('/'):' GİTTİ')).join(', ')"))
        if os.environ.get('DOK'): open(os.environ['DOK'], 'w').write(r.page.evaluate("()=>JSON.stringify(__dbg.S)"))   # koşu yarıda kalırsa buradan sürdürülür
        if st['d'] > GUN: tempo(r); Z['over'] = True; return True
    key = json.dumps(st) + str(Z['wait']) + str(len(Z['done'])); Z['idle'] = Z['idle'] + 1 if key == Z['last'] else 0; Z['last'] = key
    if Z['idle'] == 8: r.log('HATA', 'oyun ilerlemiyor: ' + key); shot(r, f"takildi_{st['d']}")
    if Z['idle'] > 18: tempo(r); Z['over'] = True; return True
    d, one = st['d'], lambda n: (n, st['d']) not in Z['done'] and not Z['done'].add((n, st['d']))
    if not has(r, '#tabbar'): return False
    tab(r, 'deck')
    if not HIZ and one('goz_' + st['p']) and (st['p'] != 'day' or d % 2):   # her akşam ve gece salona, gün aşırı başka bir bölüme uğrayıp insanlara bakar
        was = S(r, '__dbg.scene.location'); r.page.evaluate("l=>{__dbg.scene.setLocation(l);__dbg.scene.setState(__dbg.S)}", 'mess' if st['p'] != 'day' else ['mess', 'bridge', 'engine', 'mess', 'hold'][d // 2 % 5])
        for _ in range(7): r.page.wait_for_timeout(350); gozle(r)
        r.page.evaluate("l=>{__dbg.scene.setLocation(l);__dbg.scene.setState(__dbg.S)}", was)
    if has(r, '#sheet.on'):
        txt(r, '#sheet')
        if has(r, '#sheet [data-act=report]'): aud(r, 'sabah_raporu'); tap(r, '#sheet [data-act=report]', 'rapor Tamam')
        elif has(r, '#sheet [data-side]'):
            aud(r, 'gece_karti' if st['p'] == 'night' else 'olay_karti'); sd = r.rng.choice(['left', 'right'])
            if r.page.evaluate("s=>document.querySelector(`#sheet [data-side=${s}]`).disabled", sd): sd = 'left' if sd == 'right' else 'right'
            o = 'left' if sd == 'right' else 'right'; q = r.page.evaluate("()=>Object.fromEntries([...document.querySelectorAll('#sheet [data-side]')].map(b=>[b.dataset.side,[b.innerText,b.disabled]]))")
            if TIP == 'ozenli' and re.search(r'biter|ayrılır|ends|leaves', q[sd][0]) or re.search(r'oyun.*biter|game ends', q[sd][0]):   # okuyan insan uyarıyı görür
                if not q[o][1]: sd = o
            tap(r, f'#sheet [data-side={sd}]', 'karar ' + sd, '__dbg.S.stats.cards')
        elif has(r, '#sheet [data-pass]'):
            aud(r, 'ne_yapalim'); a = r.rng.choice(['sit', 'walk', 'radio']); tap(r, f'#sheet [data-pass={a}]', 'vakit ' + a, '__dbg.S.clock'); r.wait(.4); x = txt(r, '#sheet'); aud(r, 'vakit_' + a); Z['gec'] = Z.get('gec', 0) + 1
            eksik = S(r, "(()=>{const e=document.querySelector('#sheet .txt');if(!e||__dbg.scene.location!=='mess')return [];return Object.entries({riza:'Rıza',hamdi:'Hamdi',yasar:'Yaşar',levan:'Levan',deniz:'Deniz',nehir:'Nehir',tarik:'Tarık'}).filter(([k,n])=>e.innerText.includes(n)&&!(__dbg.scene._walk.crew[k].userData.loc==='mess'&&__dbg.scene._walk.crew[k].visible)).map(q=>q[1])})()")
            if eksik: r.log('HATA', f'metinde adı geçen salonda yok: {eksik}'); shot(r, 'eksik_kisi')
            gozle(r); tap(r, '#sheet [data-act=passev],#sheet [data-act=close]', 'devam')
        elif has(r, '#sheet [data-m]'): aud(r, 'aksam_payi'); Z.setdefault('gen', {})[S(r, 'S.day')] = S(r, "S.crew.riza.onboard?+(S.gen==='on'):-1"); m = 'equal' if TIP == 'ozenli' else r.rng.choice(['equal', 'half', 'workers']); tap(r, f'#sheet [data-m={m}]', 'akşam payı', '__dbg.S.phase')
        elif has(r, '#sheet [data-act=testunlock]'): aud(r, 'satin_alma'); r.log('AKIŞ', f'satın alma ekranı {d}. günün akşamında'); tap(r, '#sheet [data-act=testunlock]', 'test kilidi')
        else: tap(r, '#sheet [data-act=close]', 'kartı kapat')
        return True
    if st['p'] == 'day' and st['s'] and TIP == 'ozenli' and one('konus'):
        tab(r, 'crew')
        for w in AD:
            q = f'[data-talk={w}]'
            if not r.page.evaluate("s=>!!document.querySelector(s)", q) or (d > 3 and r.rng.random() < .4): continue
            sc(r, q)
            if not tap(r, q, 'konuş'): continue
            bekle(r, '[data-topic]', 2); t = r.rng.choice(['ask', 'family', 'ask']); q = f'[data-topic={t}][data-who={w}]'
            if r.page.evaluate("s=>!!document.querySelector(s)", q): sc(r, q); aud(r, 'konusma'); r.wait(.2); tap(r, q, 'konu', 'JSON.stringify(__dbg.S.talks)'); aud(r, 'konusma_cevap'); txt(r, '.reply')
        tab(r, 'hold'); txt(r, '.scards')
        if d % 2 == 0 and has(r, '[data-boat]'): sc(r, '[data-boat]'); tap(r, '[data-boat]', 'erzak teknesi'); r.wait(.3); clear(r)
        return True
    if st['p'] == 'day' and (st['c'] or 0) >= 1080 and TIP == 'ozenli' and one('odul'):
        tab(r, 'log')
        for _ in range(6):
            if not r.page.evaluate("()=>!!document.querySelector('[data-claim],[data-gift]')"): break
            sc(r, '[data-claim],[data-gift]'); r.wait(.2); tap(r, '[data-claim],[data-gift]', 'ödülü al', 'JSON.stringify([__dbg.S.gifts,__dbg.S.log.length])')
        if d == 2: tab(r, 'settings')
        return True
    act = r.page.evaluate("()=>{const e=document.querySelector('#endday');return e&&__o.vis(e)?e.dataset.act:null}")
    if act == 'jobs':
        aud(r, 'bekleme'); q = re.findall(r'(?:(\d+):)?(\d+):(\d\d)', r.page.inner_text('#endday')); sec = (int(q[-1][0] or 0) * 3600 + int(q[-1][1]) * 60 + int(q[-1][2]) + 1) if q else 60
        if TIP == 'ozenli' and sec > 240 and one('hizli') and has(r, '#jobpill'):
            tap(r, '#jobpill', 'İşler düğmesi'); bekle(r, '#sheet.on [data-openjob]', 2)
            if not has(r, '#sheet [data-openjob]'): kapat(r); return True
            sc(r, '#sheet [data-openjob]'); tap(r, '#sheet [data-openjob]', 'süren iş')
            if has(r, '#sheet [data-act=boost]:not([disabled])'): aud(r, 'hizlandir'); tap(r, '#sheet [data-act=boost]', 'reklamla hızlandır'); r.wait(.2); clear(r)
            if has(r, '#sheet [data-act=close]'): tap(r, '#sheet [data-act=close]', 'kartı kapat')
            return True
        Z['wait'] += sec; r.page.evaluate('ms=>__ileri(ms)', sec * 1000); r.wait(1.1); return True
    if act == 'crew':
        aud(r, 'is_bekleyen'); t = r.page.inner_text('#endday'); ids = [k for k, v in AD.items() if v in t] if '+' not in t else r.js("__dbg.S?Object.keys(__dbg.S.crew):[]")
        if one('x') and d == 1: tap(r, '#endday', 'Görev bekliyor'); r.wait(.4); aud(r, 'gorev_bekliyor'); tab(r, 'deck')
        give(r, ids); return True
    if act == 'advance' and one('is'): give(r, list(AD)); return True
    if act: tap(r, '#endday', {'advance': 'Ne yapalım?', 'event': 'olay', 'evening': 'Akşam yemeği', 'sleep': 'Sabahı bekle'}.get(act, act)); r.wait(.25)
    else: r.wait(.5)
    return True

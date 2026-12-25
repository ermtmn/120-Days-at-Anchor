# Temas ve bakış gözcüsü: el tuttuğu şeye gerçekten değiyor mu, beden masaya giriyor mu, herkes doğru kişiye bakıyor mu.
# Ölçüm resimden değil, derinin gerçek köşelerinden yapılır; hareket evre evre dondurulup 5 kişi için ayrı ayrı bakılır. python3 tools/gozcu/temas.py [--masa | --is]
# Ölçüler gerçek santimetre (sahne birimi x 146).
import asyncio, sys
from collections import Counter
from playwright.async_api import async_playwright
LIB = """async()=>{const T=await import('three'),s=__dbg.scene,W=s._walk.crew,V=(x,y,z)=>new T.Vector3(x,y,z),CM=146;
 const verts=(p,re)=>{const o=[],v=V();p.root.updateMatrixWorld(true);p.root.traverse(m=>{if(!m.isMesh||!m.visible||!re.test(m.name))return;const n=m.geometry.attributes.position.count,J=m.geometry.attributes.skinIndex,w=m.geometry.attributes.skinWeight;for(let i=0;i<n;i++){m.getVertexPosition(i,v);m.localToWorld(v);let b='';if(J){let k=0;for(let q=1;q<4;q++)if(w.getComponent(i,q)>w.getComponent(i,k))k=q;b=m.skeleton.bones[J.getComponent(i,k)].name}o.push([v.x,v.y,v.z,b])}});return o};
 // masa tablası (tabla + kenar rayı) ve ayakları
 const TB={x0:1.3014-.685,x1:1.3014+.685,z0:.2397-.291,z1:.2397+.291,y0:.479,y1:.5089};
 const inTable=a=>{let d=0,c=0,B={};for(const [x,y,z,b] of a){if(x<TB.x0||x>TB.x1||z<TB.z0||z>TB.z1||y<TB.y0||y>TB.y1)continue;const e=Math.min(TB.y1-y,y-TB.y0,x-TB.x0,TB.x1-x,z-TB.z0,TB.z1-z);if(e>.003){c++;B[b]=(B[b]||0)+1;d=Math.max(d,e)}}return [c,+(d*CM).toFixed(1),B]};
 // bardak camı: yükseklik → yarıçap
 const PR=[[.005,.017],[.018,.02],[.034,.0148],[.06,.02]],rad=y=>{if(y<=PR[0][0])return PR[0][1];for(let i=1;i<PR.length;i++)if(y<=PR[i][0]){const [a,r]=PR[i-1],[b,q]=PR[i];return r+(q-r)*(y-a)/(b-a)}return .02};
 const toCup=(cup,a,side)=>{cup.updateWorldMatrix(true,false);const M=cup.matrixWorld.clone().invert(),v=V(),o={thumb:9,index:9,middle:9,all:9};for(const [x,y,z,b] of a){if(!b.endsWith('_'+side))continue;v.set(x,y,z).applyMatrix4(M);if(v.y<0||v.y>.066)continue;const d=Math.hypot(v.x,v.z)-rad(v.y),k=b.split('_')[0];if(k in o)o[k]=Math.min(o[k],d);o.all=Math.min(o.all,d)}for(const k in o)o[k]=+(o[k]*CM).toFixed(2);return o};
 window.__tm={T,V,CM,W,s,verts,inTable,toCup}}"""
SIT = """()=>{const s=__dbg.scene,S=__dbg.S;S.phase='day';S.clock=660;S.events=[];S.jobs=[];S.gen='on';S.nightCard=null;s.setLocation('mess');for(const [id,g] of Object.entries(s._walk.crew)){const u=g.userData;u.exiting=u.exitDone=false;u.wander={loc:'mess',pos:s._loc.mess.seats[id].clone(),face:0};u.nextWander=1e9}s.setState(S)}"""
MASA = """()=>{const {T,V,CM,W,s,verts,inTable,toCup}=__tm,o=[],rep=[];const F=[['rest',0],['reach',.3],['reach',.7],['reach',1],['grab',.5],['grab',1],['lift',.15],['lift',.4],['lift',.7],['sip',0],['sip',.5],['sip',1],['lower',.5],['lower',.9],['free',.5],['back',.5],['rest',0,'up',.3],['rest',0,'up',.7],['rest',0,'drag',.5],['rest',0,'down',.5]];
 const G={duz:0,sol:-1.3,sag:1.3};
 for(const [id,g] of Object.entries(W)){const u=g.userData,p=u.person,A=u.act;if(!A){o.push('masada ama çay hareketi yok|'+id);continue}const cup=s._loc.mess.tea[id].userData.cup;let wT=[0,0,{}],wA=0,cmax=-9,cmin=9,lip=0,wh={},gap=-9;
  for(const [gn,gy] of Object.entries(G))for(const [ph,k,m,mk] of F){if(m&&!A.smoking)continue;A.freeze(ph,k,m||'rest',mk||0);A.step(0,3,false);const h=p.bones.Head.getWorldPosition(V()),a=g.rotation.y+gy,tg=V(h.x+Math.sin(a)*2,h.y-.02,h.z+Math.cos(a)*2);for(let i=0;i<2;i++)p.update(3,9,tg,A);
   const a1=verts(p,/base|suit|kil|kapuson/i);if(a1.length<4000)throw 'köşe bulunamadı '+a1.length;const t=inTable(a1);if(t[1]>wT[1]){wT=t;wh=[gn,ph,k,m,mk]}
   if(ph==='rest'&&!m){for(const q of ['r','l']){if(A.smoking&&q!==A.side)continue;const lo=(Math.min(...a1.filter(e=>/^(hand|thumb|index|middle|ring|pinky)/.test(e[3])&&e[3].endsWith('_'+q)).map(e=>e[1]))-.511)*CM;gap=Math.max(gap,lo);if(lo>1)o.push('el masanın üstünde havada|'+id+'|'+lo.toFixed(1)+' cm')}}
   if(A.miss>.004)o.push('kol yetişmiyor|'+id+'|'+ph+' '+k+' '+(A.miss*CM).toFixed(1)+' cm');
   if(A.held||(ph==='grab'&&k===1)){const c=toCup(cup,a1,A.side);for(const f of ['thumb','index','middle']){cmax=Math.max(cmax,c[f]);cmin=Math.min(cmin,c[f]);if(c[f]>.6)o.push('parmak bardağa değmiyor|'+id+'|'+f+' '+ph+' '+c[f]+' cm');}if(c.all<-.7)o.push('el bardağın içinde|'+id+'|'+ph+' '+c.all+' cm')}
   else for(const q of ['r','l']){const c=toCup(cup,a1,q);if(c.all<-.3&&ph!=='grab'&&ph!=='free')o.push('duran el bardağa giriyor|'+id+'|'+ph+' '+c.all+' cm')}
   if(!A.held&&cup.position.length()>1e-6)o.push('bardak havada|'+id+'|'+ph);
   if(ph==='sip'){const M=cup.matrixWorld.clone();cup.updateWorldMatrix(true,false);const mo=p.root.localToWorld(p.poser.mouth()),v=V();let d=9;for(let q=0;q<40;q++){v.set(Math.cos(q/20*Math.PI)*.0175,.06,Math.sin(q/20*Math.PI)*.0175).applyMatrix4(cup.matrixWorld);d=Math.min(d,v.distanceTo(mo))}lip=Math.max(lip,d*CM);if(d*CM>1.2)o.push('bardak dudağa gelmiyor|'+id+'|'+(d*CM).toFixed(1)+' cm')}
   if(m==='drag'){const B=p.bones,s2=A.side==='l'?'r':'l',gp=B['index_02_'+s2].getWorldPosition(V()).add(B['middle_02_'+s2].getWorldPosition(V())).multiplyScalar(.5),d=gp.distanceTo(p.root.localToWorld(p.poser.mouth()))*CM;if(d>3)o.push('sigara ağza gelmiyor|'+id+'|'+d.toFixed(1)+' cm')}}
  if(wT[1]>.6&&wT[0]>2)o.push('beden masanın içinde|'+id+'|'+wT[1]+' cm '+JSON.stringify(wT[2])+' '+wh.join(' '));
  rep.push(id+': masaya giriş en çok '+wT[1]+' cm ('+JSON.stringify(wT[2])+'), parmak-bardak '+cmin+'..'+cmax+' cm, duran el-masa '+gap.toFixed(1)+' cm, bardak-dudak '+lip.toFixed(1)+' cm');A.frozen=false;A.home();{const h=V(),q=V(),c=V(),d=V();let mh=0,mc=0;const side='hand_'+A.side;for(let i=0;i<1800;i++){A.step(1/30,i/30,false);p.update(i/30,1/30,null,A);p.bones[side].getWorldPosition(h);cup.getWorldPosition(c);if(i>5){mh=Math.max(mh,h.distanceTo(q));mc=Math.max(mc,c.distanceTo(d))}q.copy(h);d.copy(c)}if(mh*CM>4.5||mc*CM>4.5)o.push('el/bardak sıçrıyor|'+id+'|bir karede el '+(mh*CM).toFixed(1)+' bardak '+(mc*CM).toFixed(1)+' cm');rep.push('   60 sn akış: bir karede en çok el '+(mh*CM).toFixed(1)+', bardak '+(mc*CM).toFixed(1)+' cm');A.home()}}
 return [o,rep]}"""
# Bakış: başın baktığı yön ile bakması gereken kişinin yüzü arasındaki açı; dinleyenler konuşana mı bakıyor
LOOK = """()=>{const {T,V,W}=__tm,cam=__dbg.scene._camera,o=[],out=[];const sp=Object.entries(W).filter(([,g])=>g.userData.speaking&&g.userData.loc===__dbg.scene.location).map(x=>x[0]);if(sp.length>1)o.push('iki kişi birden konuşuyor|'+sp);
 for(const [id,g] of Object.entries(W)){const u=g.userData;if(!u.look||u.loc!==__dbg.scene.location||!g.visible){u._bk=null;continue}if(!u._bk||u._bk[0]!==u.look)u._bk=[u.look,performance.now()];if(performance.now()-u._bk[1]<1500||u.act?.sipping||(u.act&&u.act.gazeK<.95))continue;
  const h=u.person.bones.Head.getWorldPosition(V());h.y+=.03;const f=V(0,0,1).applyQuaternion(g.getWorldQuaternion(new T.Quaternion()).multiply(u.person.poser.headD())),tg=u.gaze?u.gaze.clone():null;if(!tg)continue;const a=f.angleTo(tg.sub(h))*180/Math.PI;out.push(a);if(a>18)o.push('yanlış yere bakıyor|'+id+'→'+u.look+'|'+u.mode+' '+Math.round(a/10)*10+'°');if(!u.speaking&&u.look!=='kaptan'&&sp.length&&u.look!==sp[0])o.push('konuşana bakmıyor|'+id+'→'+u.look)}return [o,out]}"""
# Eldeki öbür eşyalar: olta, ayakta içilen sigara (oyunun kendi akışında, saniyede 5 kez)
EL = """()=>{const {V,W,CM}=__tm,s=__dbg.scene,o=[];window.__el=window.__el||{};for(const [id,g] of Object.entries(W)){const u=g.userData;if(!g.visible||u.loc!==s.location||!u.person)continue;const c=s._held(g);for(const [ad,cm] of c){const q=ad.split(' ').slice(0,2).join(' ')+' '+id,e=__el[q]||(__el[q]=[0,0]);e[0]++;e[1]=Math.max(e[1],+cm.toFixed(1))}for(const [ad,cm,mx] of c)if(cm>mx)o.push(ad+'|'+id+'|'+Math.round(cm)+' cm')}return o}"""
# Oynayan sanal oyuncu (tools/player/oyun_120.py) her adımda bunu çağırır: 120 gün boyunca oyunun kendi akışında bakar
CANLI = """()=>{const {V,W,CM,verts,inTable}=__tm,s=__dbg.scene,S=__dbg.S,o=[];if(!S)return o;window.__cn=(window.__cn||0)+1;const pill=document.querySelector('.daypill em');
 for(const [id,g] of Object.entries(W)){const u=g.userData;if(!g.visible||u.loc!==s.location||!u.person||u.path.length)continue;
  if(u.loc==='mess'&&u.seated&&!u.act)o.push('masada boş oturuyor|'+id);if(u.loc==='mess'&&u.mode==='idle'&&!u.job&&!S.nightCard&&Math.hypot(g.position.x-u.target.x,g.position.z-u.target.z)<.05)o.push('salonda ayakta bekliyor|'+id);
  if(u.act){if(u.act.miss>.006)o.push('kol yetişmiyor|'+id+'|'+u.act.ph);if(__cn%5===0){const t=inTable(verts(u.person,/base|suit|kil|kapuson/i));if(t[1]>.9&&t[0]>2)o.push('beden masanın içinde|'+id+'|'+t[1]+' cm '+Object.keys(t[2]))}}
  const N=u.loc!=='deck'&&!s._loc[u.loc].floors&&u.mode==='idle'?s._crewNav(s._loc[u.loc]):null;if(N&&!N.ok(g.position.x,g.position.z)){const n=N.near(g.position);if(Math.hypot(n.x-g.position.x,n.z-g.position.z)>.1)o.push('eşyanın içinde|'+id+'|'+u.loc)}
  if(S.crew[id]&&!S.crew[id].onboard)o.push('gemiden ayrılan sahnede|'+id)}
 if(s.location==='mess')for(const id in s._loc.mess.tea){const q=s._loc.mess.tea[id];if(q.visible&&!(W[id].visible&&W[id].userData.loc==='mess'))o.push('sahipsiz bardak|'+id)}
 return o}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await (await b.new_context(viewport={'width': 130, 'height': 220}, locale='tr-TR')).new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200])); bad = 0
        def yaz(ad, C, en=1):
            nonlocal bad; L = [(k, n) for k, n in C.most_common() if n >= en]; bad += len(L); print(ad, 'bulgu yok' if not L else '', flush=True)
            for k, n in L[:14]: print('  BULGU', k, n, flush=True)
        await pg.goto('http://localhost:8765/'); await pg.evaluate('localStorage.clear();localStorage.setItem("anchor120.prefs", JSON.stringify({tutOff:true,walkHint:1}))'); await pg.reload(); await pg.fill('#cap', 'E'); await pg.evaluate("document.querySelector('#go').click()"); await pg.wait_for_function('window.__dbg&&__dbg.scene._walk.crew.yasar.userData.person', timeout=120000); await pg.wait_for_timeout(1500)
        await pg.evaluate(LIB); await pg.evaluate(SIT); await pg.wait_for_function("()=>Object.values(__dbg.scene._walk.crew).every(g=>g.userData.act)", timeout=60000)
        o, rep = await pg.evaluate(MASA); print('\n'.join(rep)); yaz('masa', Counter(o))
        async def bak(ad, sn):
            C, A = Counter(), []
            for _ in range(sn * 4):
                q, a = await pg.evaluate(LOOK); C.update(q); C.update(await pg.evaluate(EL)); A += a; await pg.wait_for_timeout(250)
            print(ad, 'eşya ölçümü [kez, en çok cm]', await pg.evaluate('()=>{const e=__el;__el={};return JSON.stringify(e)}'))
            print(ad, 'bakış ölçümü', len(A), 'ortalama sapma %.0f°' % (sum(A) / max(1, len(A)))); yaz(ad, C, 3)
        
        if '--masa' in sys.argv: print(errs[:4]); await b.close(); return
        if '--is' not in sys.argv: await bak('salon sohbeti', 40)
        for i in [] if '--is' in sys.argv else ['n_feud', 'gn_talk_late', 's3n_memories', 'n_fight', 'n_bottle', 's2n_whisper2', 'gn_ship_lights', 'n_pact', 's1n_cold']:
            await pg.evaluate("""async id=>{const N=(await import('/js/nights.js')).NIGHT[id],S=__dbg.S;for(const g of Object.values(__dbg.scene._walk.crew))g.userData.wander=null;if(N.cast==='pair')S.pair={a:'riza',b:'levan'};S.phase='night';S.nightCard=id;S.clock=N.at;S.weather='clear';__dbg.scene.setLocation(N.loc);__dbg.scene.setState(S)}""", i); await pg.wait_for_timeout(2500); await bak('gece ' + i, 7)
        for j, l in [('fish', 'deck'), ('watch', 'bridge'), ('cook', 'mess'), ('radio', 'bridge'), ('paint', 'deck')]:
            await pg.evaluate("""([j,l])=>{const S=__dbg.S;S.phase='day';S.nightCard=null;S.clock=660;S.jobs=[{id:j,start:Date.now(),end:Date.now()+9e6}];__dbg.scene.setLocation(l);__dbg.scene.setState(S)}""", [j, l]); await pg.wait_for_timeout(5000); await bak('iş ' + j, 15 if j == 'fish' else 5)
        await pg.evaluate("""()=>{const S=__dbg.S,s=__dbg.scene,u=s._walk.crew.riza.userData;S.jobs=[];s.setLocation('deck');u.wander={loc:'deck',pos:s._smokeAt.clone(),face:Math.PI/2,smoke:0};u.nextWander=1e9;s._walk.crew.riza.position.copy(s._smokeAt);s.setState(S)}"""); await pg.wait_for_timeout(4000); await bak('kanatta sigara', 25)
        print('TOPLAM BULGU', bad, errs[:4]); await b.close()
if __name__ == '__main__': asyncio.run(main())

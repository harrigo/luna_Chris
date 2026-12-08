# for each boss: frames actually shown in 25s of a fight, how often Chris gets hit standing ~180px away (does it attack?),
# and what a stomp-farm does (drop Chris on its head over and over for 10s)
import http.server, socketserver, threading, sys
from playwright.sync_api import sync_playwright
import os
SITE = os.environ.get("LC_SITE", "/tmp/lc_site")   # built by tools/test/sync.sh
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=SITE,**k)
    def log_message(s,*a): pass
socketserver.TCPServer.allow_reuse_address=True
threading.Thread(target=socketserver.TCPServer(("127.0.0.1",9021),H).serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":870,"height":412}); errs=[]
    pg.on("pageerror",lambda e:errs.append((e.stack or str(e))[:300]))
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    pg.goto("http://127.0.0.1:9021/index.html?skipintro")
    pg.wait_for_function("()=>window.game && window.game.registry && window.game.registry.get('atlasBuilt')",timeout=120000)
    G="(a)=>{const g=window.game; g.scene.getScenes(true).forEach(s=>g.scene.stop(s.scene.key)); g.scene.start(a[0],a[1])}"
    S="game.scene.getScene('level1')"
    for L in [1,2,3,4,5,5.5,6,6.6,7,8,9,10]:
        try:
            pg.evaluate(G,['level1',{'level':L,'autostart':True,'direct':True}])
            pg.wait_for_function(f"()=>{S} && {S}.state==='play'", timeout=40000)
            pg.evaluate(f"()=>{{const s={S}; window.__hits=0; const h=s.hurt.bind(s); s.hurt=function(...a){{ if(s.pl.invuln<=0) window.__hits++; return h(...a); }}; window.__god=s.time.addEvent({{delay:100,loop:true,callback:()=>{{s.pl.hp=99; s.lives=9}}}}); s.enemies.forEach(e=>e.hp=0); s.queue=[]; s.waveIdx=s.waves.length-2;}}")
            pg.wait_for_function(f"()=>{S}.enemies.some(e=>e.type==='boss')", timeout=30000)
            pg.wait_for_timeout(5000)
            # phase A: 25s, Chris hovers ~180px from it, never shoots; record frames shown + hits taken + adds
            pg.evaluate(f"""()=>{{const s={S}; window.__fr=new Set(); window.__hits=0; window.__keep=s.time.addEvent({{delay:16,loop:true,callback:()=>{{ const e=s.enemies.find(e=>e.type==='boss'); if(!e) return; e.hp=Math.max(e.hp, e.maxHp*0.7); window.__fr.add(e.spr.texture.key.replace(/@d$/,'')); s.enemies.forEach(o=>{{ if(o.type!=='boss') o.hp=0 }}); }}}}); }}""")
            for k in range(10):
                pg.evaluate(f"()=>{{const s={S}, e=s.enemies.find(e=>e.type==='boss'); if(e && !s.pl.ob) {{ s.pl.theta=wrap(e.theta+({1 if k%2 else -1})*180/R); }} }}")
                pg.wait_for_timeout(2500)
            A=pg.evaluate("()=>[window.__hits, window.__fr.size, [...window.__fr].slice(0,30).join(' ')]")
            pg.evaluate("()=>window.__keep.remove()")
            # phase B: stomp farm for 10s
            B=pg.evaluate(f"""()=>new Promise(res=>{{const s={S}, e=s.enemies.find(e=>e.type==='boss'); const hp0=e.hp; window.__hits=0; let n=0;
               const top=()=> e.stompTop!==undefined ? e.h+e.stompTop : e.h+e.ch+e.r*0.6;
               const iv=setInterval(()=>{{ if(n>=16||e.hp<=0){{clearInterval(iv); res([Math.round(hp0-e.hp), window.__hits, n]); return;}} if(s.pl.ob) return; s.pl.theta=e.theta; s.pl.h=top()+50; s.pl.vh=-350; n++; }}, 620); }})""")
            print('L%-4s %-12s hits taken while 180px away (25s): %-3d frames shown: %-3d | stomp-farm 10s: boss lost %s hp (of %d), Chris hit %d times'%(L, pg.evaluate(f"()=>{S}.def.boss.ai"), A[0], A[1], B[0], pg.evaluate(f"()=>Math.round({S}.enemies.find(e=>e.type==='boss')?.maxHp||0)"), B[1]))
            print('       frames:', A[2][:200])
        except Exception as ex: print('L',L,'fail',str(ex)[:150])
    print(errs[:4]); b.close()

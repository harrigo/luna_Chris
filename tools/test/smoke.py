# smoke test: every level (play a bit, boss spawned, win), bonus scenes, menus. Prints errors + a state digest per level.
import http.server, socketserver, threading, sys, time, json
from playwright.sync_api import sync_playwright
import os
SITE = os.environ.get('LC_SITE', '/tmp/lc_site')   # built by tools/test/sync.sh
os.makedirs('smoke', exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=SITE,**k)
    def log_message(s,*a): pass
socketserver.TCPServer.allow_reuse_address=True
PORT=int(sys.argv[1])
threading.Thread(target=socketserver.TCPServer(("127.0.0.1",PORT),H).serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":870,"height":412}); errs=[]
    pg.on("pageerror",lambda e:errs.append((e.stack or str(e))[:500]))
    pg.on("console",lambda m: errs.append('C '+m.text[:300]) if m.type=='error' and '404' not in m.text and 'ERR_' not in m.text else None)
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    t0=time.time(); pg.goto(f"http://127.0.0.1:{PORT}/index.html?skipintro&fps")
    pg.wait_for_function("()=>window.game && window.game.registry && window.game.registry.get('atlasBuilt')",timeout=120000)
    print('boot %.1fs textures %d'%(time.time()-t0, pg.evaluate("()=>game.textures.getTextureKeys().length")))
    G="(a)=>{const g=window.game; g.scene.getScenes(true).forEach(s=>g.scene.stop(s.scene.key)); g.scene.start(a[0],a[1])}"
    S="game.scene.getScene('level1')"
    def chk(tag):
        if errs: print('  ERR', tag, errs[:3]); errs.clear()
    for sc in ['menu','select','shop','weapons','fruity','barroom','tent','trophies','runpick','zerog','freefall','centrifuge','diner','minecart','dv_whack','dv_punch','dv_claw']:
        try: pg.evaluate(G,[sc,{'level':1} if sc=='weapons' else {}]); pg.wait_for_timeout(2500); pg.screenshot(path=f'smoke/{sc}.png')
        except Exception as e: errs.append(str(e)[:200])
        chk(sc)
    for L in pg.evaluate("()=>typeof ARRIVALS!=='undefined' ? Object.keys(ARRIVALS).map(Number) : []"):   # the story cutscenes (arrival.js)
        pg.evaluate(G,['arrival',{'next':{'level':L,'direct':True,'autostart':True}}]); pg.wait_for_timeout(9000); pg.screenshot(path=f'smoke/arrival{L}.png'); chk('arrival %s'%L)
    for L in [1,2,3,4,5,5.5,6,6.6,7,8,9,10]:
        pg.evaluate(G,['level1',{'level':L,'autostart':True,'direct':True}]); pg.wait_for_timeout(5000)
        pg.evaluate(f"()=>{{const s={S}; s.pl.invuln=99999; s.pl.hp=99;}}")
        pg.keyboard.down('ArrowRight'); pg.keyboard.down('KeyX'); pg.wait_for_timeout(2500); pg.keyboard.up('ArrowRight'); pg.keyboard.up('KeyX')
        pg.screenshot(path=f'smoke/L{L}a.png')
        try: pg.evaluate(f"()=>{{const s={S}; s.enemies.forEach(e=>{{ if(e.type!=='boss') e.hp=0 }}); if(!s.enemies.some(e=>e.type==='boss')) s.enemies.push(s.makeEnemy('boss', s.pl.theta+0.5, 1)); s.pl.invuln=99999;}}")
        except Exception as e: errs.append('boss spawn '+str(e)[:200])
        pg.wait_for_timeout(4000); pg.screenshot(path=f'smoke/L{L}b.png')
        d=pg.evaluate(f"()=>{{const s={S}; return [s.state, s.enemies.length, s.children.list.length]}}")
        print(' L',L,d); chk(L)
    b.close()

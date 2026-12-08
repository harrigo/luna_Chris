# fire fight capture: PORT LEVEL OUTPREFIX [n]
import http.server, socketserver, threading, sys
from playwright.sync_api import sync_playwright
import os
SITE = os.environ.get("LC_SITE", "/tmp/lc_site")   # built by tools/test/sync.sh
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=SITE,**k)
    def log_message(s,*a): pass
socketserver.TCPServer.allow_reuse_address=True
PORT=int(sys.argv[1]); L=float(sys.argv[2]) if '.' in sys.argv[2] else int(sys.argv[2]); OUT=sys.argv[3]; N=int(sys.argv[4]) if len(sys.argv)>4 else 4
threading.Thread(target=socketserver.TCPServer(("127.0.0.1",PORT),H).serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":870,"height":412}); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:300]))
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    pg.goto(f"http://127.0.0.1:{PORT}/index.html?skipintro")
    pg.wait_for_function("()=>window.game && window.game.registry && window.game.registry.get('atlasBuilt')",timeout=120000)
    G="(a)=>{const g=window.game; g.scene.getScenes(true).forEach(s=>g.scene.stop(s.scene.key)); g.scene.start(a[0],a[1])}"
    pg.evaluate(G,['level1',{'level':L,'autostart':True,'direct':True}])
    pg.wait_for_function("()=>{const s=game.scene.getScene('level1'); return s && s.state==='play'}",timeout=40000)
    pg.evaluate("()=>{const s=game.scene.getScene('level1'); s.pl.invuln=1e9; s.pl.hp=99;}")
    pg.keyboard.down('KeyX'); pg.keyboard.down('Space')
    n=0
    for i in range(60):
        pg.wait_for_timeout(350)
        if i%6==0: pg.keyboard.down('ArrowRight' if (i//6)%2 else 'ArrowLeft')
        if i%6==3: pg.keyboard.up('ArrowRight'); pg.keyboard.up('ArrowLeft')
        pg.evaluate("()=>{const s=game.scene.getScene('level1'); s.pl.invuln=1e9; s.pl.hp=99;}")
        c=pg.evaluate("()=>{const s=game.scene.getScene('level1'); return [s.eBullets.length,(s.bullets||[]).length,s.lights.length]}")
        if c[0]>=2 or (i>12 and c[1]>0):
            pg.screenshot(path=f'{OUT}_{n}.png'); n+=1; print(c)
            if n>=N: break
    print(errs[:3])

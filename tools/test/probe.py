import http.server, socketserver, threading, sys, json
from playwright.sync_api import sync_playwright
import os
SITE = os.environ.get("LC_SITE", "/tmp/lc_site")   # built by tools/test/sync.sh
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=SITE,**k)
    def log_message(s,*a): pass
socketserver.TCPServer.allow_reuse_address=True
PORT=int(sys.argv[1]); L=float(sys.argv[2]) if '.' in sys.argv[2] else int(sys.argv[2]); EXPR=sys.argv[3]
threading.Thread(target=socketserver.TCPServer(("127.0.0.1",PORT),H).serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":870,"height":412}); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:300]))
    pg.on("console",lambda m: errs.append('C '+m.text[:300]) if m.type=='error' else None)
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    pg.goto(f"http://127.0.0.1:{PORT}/index.html?skipintro")
    pg.wait_for_function("()=>window.game && window.game.registry && window.game.registry.get('atlasBuilt')",timeout=120000)
    G="(a)=>{const g=window.game; g.scene.getScenes(true).forEach(s=>g.scene.stop(s.scene.key)); g.scene.start(a[0],a[1])}"
    pg.evaluate(G,['level1',{'level':L,'autostart':True,'direct':True}])
    pg.wait_for_function("()=>{const s=game.scene.getScene('level1'); return s && s.state==='play'}",timeout=40000)
    pg.wait_for_timeout(3000)
    print(json.dumps(pg.evaluate("()=>{const s=game.scene.getScene('level1'); return ("+EXPR+")(s)}"))[:3000])
    print(errs[:5])

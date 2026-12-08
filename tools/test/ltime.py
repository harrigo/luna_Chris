import http.server, socketserver, threading, sys, time
from playwright.sync_api import sync_playwright
DIR=sys.argv[2]
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=DIR,**k)
    def log_message(s,*a): pass
socketserver.TCPServer.allow_reuse_address=True
PORT=int(sys.argv[1])
threading.Thread(target=socketserver.TCPServer(("127.0.0.1",PORT),H).serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":870,"height":412})
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    pg.goto(f"http://127.0.0.1:{PORT}/index.html?skipintro")
    pg.wait_for_function("()=>window.game && window.game.registry && window.game.registry.get('atlasBuilt')",timeout=120000)
    G="(a)=>{const g=window.game; g.scene.getScenes(true).forEach(s=>g.scene.stop(s.scene.key)); window.__t0=performance.now(); g.scene.start(a[0],a[1])}"
    for L in [1,5,5.5,8,9,10]:
        pg.evaluate(G,['level1',{'level':L,'autostart':True,'direct':True}])
        pg.wait_for_function("()=>{const s=game.scene.getScene('level1'); return s && s.state==='play'}",timeout=60000)
        t=pg.evaluate("()=>performance.now()-__t0")
        pg.wait_for_timeout(2500)
        mp=pg.evaluate("()=>{let n=0; for(const k of game.textures.getTextureKeys()){ const t=game.textures.get(k); for(const s of t.source) n+=s.width*s.height;} return n/1e6}")
        print(f"L{L} to play {t:.0f}ms  texture Mpx {mp:.1f}")

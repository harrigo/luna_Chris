# record the game's music for a level: tap into everything that connects to the speakers, MediaRecorder it
import http.server, socketserver, threading, sys, base64
from playwright.sync_api import sync_playwright
import os
SITE = os.environ.get("LC_SITE", "/tmp/lc_site")   # built by tools/test/sync.sh
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=SITE,**k)
    def log_message(s,*a): pass
socketserver.TCPServer.allow_reuse_address=True
PORT=int(sys.argv[1]); TRACK=sys.argv[2]; SECS=int(sys.argv[3]); OUT=sys.argv[4]; INT=int(sys.argv[5]) if len(sys.argv)>5 else 1
threading.Thread(target=socketserver.TCPServer(("127.0.0.1",PORT),H).serve_forever,daemon=True).start()
INIT="""
(()=>{ const oc=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(d,...r){ const res=oc.call(this,d,...r);
    try{ if(d instanceof AudioDestinationNode){ const ctx=d.context; if(!ctx.__tap){ ctx.__tap=ctx.createMediaStreamDestination(); window.__tapCtx=ctx; } oc.call(this,ctx.__tap); } }catch(e){}
    return res; };
})();"""
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=swiftshader","--enable-unsafe-swiftshader","--autoplay-policy=no-user-gesture-required"])
    pg=b.new_page(viewport={"width":870,"height":412}); errs=[]
    pg.add_init_script(INIT)
    pg.on("pageerror",lambda e:errs.append(str(e)[:300]))
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    pg.goto(f"http://127.0.0.1:{PORT}/index.html?skipintro")
    pg.wait_for_function("()=>window.game && window.game.registry && window.game.registry.get('atlasBuilt')",timeout=120000)
    pg.keyboard.press('Shift'); pg.mouse.click(400,200); pg.wait_for_timeout(500)
    pg.evaluate("()=>{ const g=window.game; g.scene.getScenes(true).forEach(s=>g.scene.stop(s.scene.key)); }")
    pg.wait_for_function("()=>window.__tapCtx", timeout=10000)
    pg.evaluate(f"""()=>{{ Sound.intensity({INT}); Sound.music('{TRACK}'); const rec=new MediaRecorder(window.__tapCtx.__tap.stream, {{mimeType:'audio/webm'}}); window.__chunks=[]; rec.ondataavailable=e=>__chunks.push(e.data); rec.start(); window.__rec=rec; }}""")
    pg.wait_for_timeout(SECS*1000)
    data=pg.evaluate("""()=>new Promise(res=>{ __rec.onstop=async()=>{ const b=new Blob(__chunks,{type:'audio/webm'}); const r=new FileReader(); r.onload=()=>res(r.result); r.readAsDataURL(b); }; __rec.stop(); })""")
    open(OUT,'wb').write(base64.b64decode(data.split(',')[1]))
    print('saved', OUT, errs[:3]); b.close()

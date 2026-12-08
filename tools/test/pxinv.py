# pixel-size inventory: every visible textured object in a level, art px -> screen px, vs Chris (scene.zoom)
import http.server, socketserver, threading, sys, json
from playwright.sync_api import sync_playwright
import os
SITE = os.environ.get("LC_SITE", "/tmp/lc_site")   # built by tools/test/sync.sh
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=SITE,**k)
    def log_message(s,*a): pass
socketserver.TCPServer.allow_reuse_address=True
PORT=int(sys.argv[1]); OUTD=os.environ.get('LC_OUT','pxinv'); os.makedirs(OUTD, exist_ok=True); LVS=[float(x) if '.' in x else int(x) for x in sys.argv[2].split(',')]
threading.Thread(target=socketserver.TCPServer(("127.0.0.1",PORT),H).serve_forever,daemon=True).start()
INV="""()=>{ const s=game.scene.getScene('level1'), z=s.zoom, cam=s.cameras.main, out={};
  const walk=(list)=>{ for(const o of list){ if(!o.visible||o.alpha<=0.02) continue;
    if(o.list&&o.type==='Container'){ walk(o.list); continue; }
    if(!o.texture||!o.frame||o.texture.key==='__MISSING'||o.texture.key==='__DEFAULT') continue;
    if((o.depth||0)>=19) continue;
    let m; try{ m=o.getWorldTransformMatrix(); }catch(e){ continue; }
    let sx=Math.hypot(m.a,m.b), sy=Math.hypot(m.c,m.d);
    if(o.type==='TileSprite'){ sx*=o.tileScaleX; sy*=o.tileScaleY; }
    const res=o.frame.source.resolution||1; sx/=res; sy/=res;
    const r=sx*cam.zoom/z, w=o.displayWidth*Math.abs(m.a||1), key=o.texture.key+(o.type==='TileSprite'?'[tile]':'');
    const area=Math.round(Math.abs(o.displayWidth*o.displayHeight));
    const k=key+'@'+r.toFixed(2); if(!out[k]) out[k]={key, r:+r.toFixed(3), ry:+(sy*cam.zoom/z).toFixed(3), n:0, area:0, depth:o.depth, type:o.type, fw:o.frame.cutWidth, fh:o.frame.cutHeight};
    out[k].n++; out[k].area=Math.max(out[k].area,area); } };
  walk(s.children.list);
  return {zoom:z, W:s.scale.width, H:s.scale.height, items:Object.values(out).sort((a,b)=>b.area-a.area)}; }"""
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":870,"height":412}); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:300]))
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    pg.goto(f"http://127.0.0.1:{PORT}/index.html?skipintro")
    pg.wait_for_function("()=>window.game && window.game.registry && window.game.registry.get('atlasBuilt')",timeout=120000)
    G="(a)=>{const g=window.game; g.scene.getScenes(true).forEach(s=>g.scene.stop(s.scene.key)); g.scene.start(a[0],a[1])}"
    res={}
    for L in LVS:
        pg.evaluate(G,['level1',{'level':L,'autostart':True,'direct':True}])
        pg.wait_for_function("()=>{const s=game.scene.getScene('level1'); return s && s.state==='play'}",timeout=40000)
        pg.wait_for_timeout(3500)
        pg.evaluate("()=>{const s=game.scene.getScene('level1'); s.pl.invuln=1e9; s.pl.hp=99;}")
        pg.screenshot(path=f'{OUTD}/L{L}.png')
        res[str(L)]=pg.evaluate(INV)
    json.dump(res,open(f'{OUTD}/inv_{sys.argv[2].replace(",","_")}.json','w'),indent=0)
    print(errs[:3])

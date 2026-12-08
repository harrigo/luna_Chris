# generic boss test: frames sheet + a fight with screenshots per state (or a video). args: port level outdir frames(csv) stateexpr [vid] [hpstages]
import http.server, socketserver, threading, sys, base64, os
from playwright.sync_api import sync_playwright
import os
SITE = os.environ.get("LC_SITE", "/tmp/lc_site")   # built by tools/test/sync.sh
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=SITE,**k)
    def log_message(s,*a): pass
socketserver.TCPServer.allow_reuse_address=True
PORT=int(sys.argv[1]); LV=float(sys.argv[2]) if '.' in sys.argv[2] else int(sys.argv[2]); OUT=sys.argv[3]; FR=sys.argv[4].split(','); STX=sys.argv[5]; VID=len(sys.argv)>6 and sys.argv[6]=='vid'
os.makedirs(OUT, exist_ok=True)
threading.Thread(target=socketserver.TCPServer(("127.0.0.1",PORT),H).serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    ctx=b.new_context(viewport={"width":870,"height":412},**({'record_video_dir':OUT+'/v','record_video_size':{'width':870,'height':412}} if VID else {})); pg=ctx.new_page(); errs=[]
    pg.on("pageerror",lambda e:errs.append((e.stack or str(e))[:400]))
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    pg.goto(f"http://127.0.0.1:{PORT}/index.html?skipintro")
    pg.wait_for_function("()=>window.game && window.game.registry && window.game.registry.get('atlasBuilt')",timeout=120000)
    if not VID and FR[0]:
        pg.evaluate("""(keys)=>{ let mw=0, mh=0; keys.forEach(k=>{ if(!game.textures.exists(k)) return; const f=game.textures.getFrame(k); mw=Math.max(mw,f.cutWidth); mh=Math.max(mh,f.cutHeight); });
          const cw=mw+10, ch=mh+16, cols=Math.max(1,Math.floor(1800/(cw*2))); const c=document.createElement('canvas'); c.width=cols*cw*2; c.height=Math.ceil(keys.length/cols)*ch*2; const x=c.getContext('2d'); x.fillStyle='#2a3050'; x.fillRect(0,0,c.width,c.height); x.imageSmoothingEnabled=false;
          keys.forEach((k,i)=>{ if(!game.textures.exists(k)) return; const f=game.textures.getFrame(k); x.drawImage(f.source.image,f.cutX,f.cutY,f.cutWidth,f.cutHeight,(i%cols)*cw*2+8,(Math.floor(i/cols)*ch+14)*2,f.cutWidth*2,f.cutHeight*2); x.fillStyle='#fff'; x.font='18px monospace'; x.fillText(k,(i%cols)*cw*2+8,(Math.floor(i/cols)*ch+10)*2); });
          window.__sheet=c.toDataURL(); }""", FR)
        open(OUT+'/frames.png','wb').write(base64.b64decode(pg.evaluate("()=>__sheet").split(',')[1]))
    G="(a)=>{const g=window.game; g.scene.getScenes(true).forEach(s=>g.scene.stop(s.scene.key)); g.scene.start(a[0],a[1])}"
    S="game.scene.getScene('level1')"
    pg.evaluate(G,['level1',{'level':LV,'autostart':True,'direct':True}])
    pg.wait_for_function(f"()=>{S} && {S}.state==='play'", timeout=40000)
    pg.evaluate(f"()=>{{const s={S}; s.time.addEvent({{delay:100,loop:true,callback:()=>{{s.pl.hp=99; s.pl.invuln=1e9}}}}); s.enemies.forEach(e=>e.hp=0); s.queue=[]; s.waveIdx=s.waves.length-2;}}")
    pg.wait_for_function(f"()=>{S}.enemies.some(e=>e.type==='boss')", timeout=30000)
    seen=set(); shots=set()
    for k in range(80):
        if k%3==0:
            key='ArrowRight' if (k//9)%2 else 'ArrowLeft'; pg.keyboard.down(key); pg.wait_for_timeout(250); pg.keyboard.up(key)
        if k%10==4: pg.keyboard.down('KeyX'); pg.wait_for_timeout(600); pg.keyboard.up('KeyX')
        pg.wait_for_timeout(280)
        r=pg.evaluate(f"()=>{{const s={S}, e=s.enemies.find(e=>e.type==='boss'); if(!e) return null; if(window.__stage!==undefined && e.hp>e.maxHp*window.__stage) e.hp=e.maxHp*window.__stage; return ({STX})(e,s)}}")
        if r:
            for x in r.split('|'): seen.add(x)
            st=r.split('|')[0]
            if not VID and st not in shots: shots.add(st); pg.screenshot(path=f'{OUT}/s_{st}.png')
        if k==40: pg.evaluate("()=>window.__stage=0.45")
    print(sorted(seen))
    ctx.close(); b.close(); print(errs[:3])

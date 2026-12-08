# how often do enemies of the same kind sit on top of each other / move as one? per level, ~30s of play per wave mix
import http.server, socketserver, threading, sys, json, collections
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=sys.argv[2],**k)
    def log_message(s,*a): pass
socketserver.TCPServer.allow_reuse_address=True
threading.Thread(target=socketserver.TCPServer(("127.0.0.1",int(sys.argv[1])),H).serve_forever,daemon=True).start()
LV=[float(x) if '.' in x else int(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else [1,2,3,4,5,5.5,6,6.6,7,8,9,10]
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":870,"height":412}); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:300]))
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    pg.goto(f"http://127.0.0.1:{sys.argv[1]}/index.html?skipintro")
    pg.wait_for_function("()=>window.game && window.game.registry && window.game.registry.get('atlasBuilt')",timeout=120000)
    G="(a)=>{const g=window.game; g.scene.getScenes(true).forEach(s=>g.scene.stop(s.scene.key)); g.scene.start(a[0],a[1])}"
    for L in LV:
        pg.evaluate(G,['level1',{'level':L,'autostart':True,'direct':True}]); pg.wait_for_timeout(4000)
        # install a sampler inside the page: runs every 100ms of game time; Chris invulnerable, wanders left/right
        pg.evaluate("""()=>{const s=game.scene.getScene('level1'); s.pl.invuln=1e9; s.pl.hp=99; window.__C={pairs:{},n:{},sync:{},shots:[]};
          const add=s.addEBullet.bind(s); s.addEBullet=function(...a){ const r=add(...a); __C.shots.push(s.t); return r; };
          s.time.addEvent({delay:100,loop:true,callback:()=>{ s.pl.invuln=1e9; s.pl.hp=99; const E=s.enemies.filter(e=>e.type!=='boss'&&e.hp>0);
            for(const e of E){ const k=e.kind||e.type; __C.n[k]=(__C.n[k]||0)+1; }
            for(let i=0;i<E.length;i++) for(let j=i+1;j<E.length;j++){ const a=E[i],b=E[j], k=a.kind||a.type; if(k!==(b.kind||b.type)) continue;
              const d=Math.abs(angDiff(a.theta,b.theta))*R, dh=Math.abs((a.h||0)-(b.h||0)); const o=__C.pairs[k]||(__C.pairs[k]={near:0,on:0,lock:0,tot:0}); o.tot++;
              if(d<45&&dh<40){o.near++; if(Math.sign(a.vx||0)===Math.sign(b.vx||0) && Math.abs((a.vx||0)-(b.vx||0))<25 && Math.abs(a.vx||0)>10) o.lock++;}
              if(d<16&&dh<16)o.on++; } }});}""")
        for k in range(14):
            key='ArrowRight' if (k//3)%2==0 else 'ArrowLeft'
            pg.keyboard.down(key); pg.wait_for_timeout(1200); pg.keyboard.up(key); pg.wait_for_timeout(600)
            pg.evaluate("()=>{const s=game.scene.getScene('level1'); s.enemies.forEach(e=>{ if(e.type==='boss') e.hp=Math.max(e.hp, 50) })}")
        C=pg.evaluate("()=>__C")
        sh=sorted(C['shots']); burst=sum(1 for a,b in zip(sh,sh[1:]) if b-a<0.03)
        print('L',L,'shots',len(sh),'simultaneous',burst)
        for k,o in sorted(C['pairs'].items(), key=lambda x:-x[1]['near']/max(1,x[1]['tot'])):
            if o['tot']>20: print('   %-10s pair-samples %5d  near %4.0f%%  on-top %4.0f%%  moving-as-one %4.0f%%'%(k,o['tot'],100*o['near']/o['tot'],100*o['on']/o['tot'],100*o['lock']/o['tot']))
    print(errs[:3]); b.close()

import json,glob,re,sys
from PIL import Image
R={}
for f in glob.glob('inv_*.json'): R.update(json.load(open(f)))
agg={}
for L,d in R.items():
    for it in d['items']:
        if it['area']<4000 or abs(it['r']-1)<0.2: continue
        k=re.sub(r'\d+$','#',it['key'])
        a=agg.setdefault(k,{'area':0,'r':set(),'L':set(),'d':it['depth'],'sz':f"{it['fw']}x{it['fh']}"})
        a['area']=max(a['area'],it['area']); a['r'].add(round(it['r'],1)); a['L'].add(L)
for k,a in sorted(agg.items(),key=lambda x:-x[1]['area']):
    print(f"{k[:30]:30} area={a['area']:8} r={sorted(a['r'])[:8]} d={a['d']} {a['sz']} L={sorted(a['L'],key=float)}")
L=['1','2','3','4','5','5.5','6','6.6','7','8','9','10']
for g in range(3):
  im=Image.new('RGB',(870*2,412*2))
  for i,l in enumerate(L[g*4:g*4+4]): im.paste(Image.open(f'L{l}.png').convert('RGB'),((i%2)*870,(i//2)*412))
  im.save(f'sheet{g}.png')

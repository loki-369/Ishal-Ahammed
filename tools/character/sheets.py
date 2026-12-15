import json, os, sys
from PIL import Image
SRC='work/keyed'; OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True)
BOX=(396,42,952,720); S=0.72
W=round((BOX[2]-BOX[0])*S); H=round((BOX[3]-BOX[1])*S)
CLIPS={'thumbs':range(116,147,2),'point':range(149,184,2),'clap':range(184,219,2),'wave':range(220,241,2)}
POSTERS={'idle':240,'thumbs':138,'point':165,'clap':200,'wave':228}
import numpy as np
from scipy import ndimage as ndi
def clean(im):
    a=np.asarray(im).astype(np.float32)/255.;rgb,al=a[...,:3],a[...,3]
    # 1) choke: pull the matte in a little so no paper-coloured rim survives
    al2=np.clip((al-0.18)/0.82,0,1)
    # paper that survived inside narrow gaps (between arm and body): paper-coloured and close to the matte edge
    near=ndi.binary_dilation(al<0.5,iterations=5)
    paper=np.max(np.abs(rgb*255-np.array([228,225,212])),-1)<34
    al2=np.where(near&paper,0,al2)
    # 2) decontaminate: edge pixels take the colour of the solid body next to them
    w=(al>0.97).astype(np.float32)
    num=np.stack([ndi.gaussian_filter(rgb[...,c]*w,2.0) for c in range(3)],-1);den=ndi.gaussian_filter(w,2.0)[...,None]
    inner=np.where(den>1e-3,num/np.maximum(den,1e-3),rgb)
    edge=(al<0.97)[...,None]
    rgb2=np.where(edge,inner,rgb)
    out=np.dstack([rgb2,al2]);return Image.fromarray((np.clip(out,0,1)*255+.5).astype(np.uint8),'RGBA')
def fr(i): return clean(Image.open(f'{SRC}/k{i:03d}.png').crop(BOX).resize((W,H),Image.LANCZOS))
meta={'w':W,'h':H,'fps':12,'clips':{}}
for name,rng in CLIPS.items():
    fs=list(rng); cols=6; rows=-(-len(fs)//cols)
    sh=Image.new('RGBA',(W*cols,H*rows),(0,0,0,0))
    for k,i in enumerate(fs): sh.paste(fr(i),((k%cols)*W,(k//cols)*H))
    p=f'{OUT}/{name}.webp'; sh.save(p,'WEBP',quality=78,method=6,alpha_quality=90)
    meta['clips'][name]={'src':f'{name}.webp','frames':len(fs),'cols':cols,'srcFrames':[fs[0],fs[-1]]}
    print(name,len(fs),sh.size,os.path.getsize(p)//1024,'KB')
for name,i in POSTERS.items():
    for tag,s in (('',1),('-sm',0.5)):
        im=fr(i); im=im.resize((round(W*s),round(H*s)),Image.LANCZOS) if s!=1 else im
        p=f'{OUT}/pose-{name}{tag}.webp'; im.save(p,'WEBP',quality=82,method=6,alpha_quality=90)
        print(p.split('/')[-1],im.size,os.path.getsize(p)//1024,'KB')
print(json.dumps(meta))  # copy frame counts into CLIPS in assets/clips.js

import sys,numpy as np
from PIL import Image
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)));from key import key
a,b=int(sys.argv[1]),int(sys.argv[2])
box=[9999,9999,0,0]
for n in range(a,b+1):
    im=np.asarray(Image.open(f'work/frames/f{n:03d}.png').convert('RGB'))
    rgba,fg=key(im)
    Image.fromarray(rgba,'RGBA').save(f'work/keyed/k{n:03d}.png')
    ys,xs=np.nonzero(fg);box=[min(box[0],xs.min()),min(box[1],ys.min()),max(box[2],xs.max()),max(box[3],ys.max())]
print(box)

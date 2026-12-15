import numpy as np
from PIL import Image
from scipy import ndimage as ndi
def bg_model(im):
    # background = smooth: per-row median of the outer 120px columns, blended across x linearly
    L=np.median(im[:,10:130],axis=1);R=np.median(im[:,-260:-140],axis=1)   # right side avoids the watermark column
    w=im.shape[1];t=np.linspace(0,1,w)[None,:,None]
    return L[:,None,:]*(1-t)+R[:,None,:]*t
def key(im,lo=16,hi=40):
    im=im.astype(np.float32);B=bg_model(im)
    d=im-B
    lum=np.abs(d.mean(-1))
    yel=np.abs((im[...,0]-im[...,2])-(B[...,0]-B[...,2]))
    D=lum+2.2*yel+0.6*np.abs(d).max(-1)
    core_bg=D<lo
    # soft floor shadow: a little darker than the paper, same colour; never inside the feet zone
    lumI=im.mean(-1);lumB=B.mean(-1)
    shadow=(lumB-lumI>0)&(lumB-lumI<60)&(yel<7)&(lumI>165)
    H=im.shape[0]
    pants=(lumI<80)&(np.abs(im[...,0]-im[...,2])<14)
    rows=pants[int(H*.78):int(H*.9)]
    if rows.any():
        xs=np.nonzero(rows.any(0))[0];x0,x1=xs.min()-28,xs.max()+28
    shadow[:int(H*.7)]=False
    core_bg|=shadow
    lab,n=ndi.label(core_bg)
    edge=np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]]));edge=edge[edge>0]
    bg=np.isin(lab,edge)
    # background that is enclosed (between the legs, between arm and body) but clearly large
    big=np.isin(lab,[i for i,v in enumerate(ndi.sum(core_bg,lab,range(n+1))) if v>350 and i>0])
    bg|=big
    fg=~bg
    # keep the largest foreground blob (the character) + things attached to it
    lab2,n2=ndi.label(fg)
    if n2>1:
        sizes=ndi.sum(fg,lab2,range(1,n2+1));keep=np.argmax(sizes)+1;fg=lab2==keep
    holes=ndi.binary_fill_holes(fg)&~fg
    hl,hn=ndi.label(holes)
    if hn:
        hs=ndi.sum(holes,hl,range(1,hn+1));fg|=np.isin(hl,[i+1 for i,v in enumerate(hs) if v<160])
    # soft edge only in a thin band at the boundary
    band=fg&~ndi.binary_erosion(fg,iterations=2)
    a=fg.astype(np.float32)
    ramp=np.clip((D-lo)/(hi-lo),0,1)
    a[band]=np.maximum(ramp[band],0.0)
    a=ndi.gaussian_filter(a,0.6)*fg+0  # feather inward only
    a=np.clip(a,0,1)
    # unmix background colour from edge pixels
    m=(a>0.02)&(a<0.98)
    out=im.copy()
    out[m]=(im[m]-(1-a[m,None])*B[m])/a[m,None]
    out=np.clip(out,0,255)
    return np.dstack([out,a*255]).astype(np.uint8),fg

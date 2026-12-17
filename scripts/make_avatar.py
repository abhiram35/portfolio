"""Turn a square avatar image into the hero's particle data (src/fx/avatar.json).

Usage:  pip install opencv-python numpy
        python scripts/make_avatar.py path/to/avatar.png [src/fx/avatar.json]

Each particle is one cell of a 112x112 grid (72x72 on phones) coloured from the image,
quantised to a 256-colour palette so the canvas can batch draws by colour.
"""
import sys, json
import cv2, numpy as np

if len(sys.argv) < 2:
    sys.exit(__doc__)
OUT = sys.argv[2] if len(sys.argv) > 2 else 'src/fx/avatar.json'
AL='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
img=cv2.imread(sys.argv[1])
if img is None:
    sys.exit(f'Could not read {sys.argv[1]}')
h, w = img.shape[:2]; m = min(h, w)
img = img[(h - m) // 2:(h + m) // 2, (w - m) // 2:(w + m) // 2].astype(np.float32)  # centre-crop to square
img=np.clip(img*1.6-cv2.GaussianBlur(img,(0,0),2.2)*.6,0,255)          # unsharp so headphones/edges survive downsampling
BG=np.array([32,16,11],np.float32)
def prep(G):
    s=cv2.resize(img,(G,G),interpolation=cv2.INTER_AREA)/255
    s=s**0.85                                                       # gentle lift, darks stay dark for contrast
    hsv=cv2.cvtColor((s*255).astype(np.uint8),cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[...,1]=np.clip(hsv[...,1]*1.12,0,255)
    s=cv2.cvtColor(hsv.astype(np.uint8),cv2.COLOR_HSV2BGR).astype(np.float32)
    u=(np.arange(G)+.5)/G*2-1; X,Y=np.meshgrid(u,u); d=(np.abs(X)**6+np.abs(Y)**6)**(1/6)
    w=np.clip((1-d)/0.14,0,1); w=w*w*(3-2*w)
    return (s*w[...,None]+BG*(1-w[...,None])).reshape(-1,3)
lab=lambda v:cv2.cvtColor(v.reshape(-1,1,3).clip(0,255).astype(np.uint8),cv2.COLOR_BGR2LAB).reshape(-1,3).astype(np.float32)
A,B=prep(112),prep(72)
la,lb_=lab(A),lab(B)
_,lab_a,cen=cv2.kmeans(la,256,None,(cv2.TERM_CRITERIA_EPS+cv2.TERM_CRITERIA_MAX_ITER,40,.05),2,cv2.KMEANS_PP_CENTERS)
lab_a=lab_a.ravel()
lab_b=np.concatenate([np.argmin(((lb_[i:i+1000,None]-cen[None])**2).sum(2),1) for i in range(0,len(lb_),1000)])
cb=cv2.cvtColor(cen.reshape(-1,1,3).clip(0,255).astype(np.uint8),cv2.COLOR_LAB2BGR).reshape(-1,3)
pal=['#%02X%02X%02X'%(c[2],c[1],c[0]) for c in cb]
enc=lambda ix:''.join(AL[i>>6]+AL[i&63] for ix_ in [ix] for i in ix_)
out={'pal':pal,'g112':enc(lab_a),'g72':enc(lab_b)}
json.dump(out,open(OUT,'w'),separators=(',',':'))
print(f'Wrote {OUT}')

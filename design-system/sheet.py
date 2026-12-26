import sys,glob
from PIL import Image
name,cols,scale=sys.argv[1],int(sys.argv[2]),float(sys.argv[3])
fs=sorted(glob.glob(f'shots/{name}-*.png'))
if len(sys.argv)>4: a,b=map(int,sys.argv[4].split(':')); fs=fs[a:b]
ims=[Image.open(f).convert('RGB') for f in fs]
w,h=[int(x*scale) for x in ims[0].size]
rows=-(-len(ims)//cols)
S=Image.new('RGB',(cols*(w+8),rows*(h+8)),'#888')
for i,m in enumerate(ims): S.paste(m.resize((w,h),Image.LANCZOS),((i%cols)*(w+8),(i//cols)*(h+8)))
S.save(f'shots/_sheet_{name}.jpg',quality=82); print(S.size)

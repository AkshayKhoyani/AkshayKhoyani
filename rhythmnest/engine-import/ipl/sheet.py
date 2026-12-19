import sys,glob
from PIL import Image,ImageDraw
fs=sorted(glob.glob(sys.argv[1]+'/f_*.jpg'),key=lambda f:float(f.split('_')[-1][:-4]))
cols=3; w,h=640,360; rows=(len(fs)+cols-1)//cols
S=Image.new('RGB',(cols*w,rows*h))
for i,f in enumerate(fs):
    im=Image.open(f).resize((w,h)); d=ImageDraw.Draw(im); d.text((8,8),f.split('_')[-1][:-4],fill='yellow'); S.paste(im,((i%cols)*w,(i//cols)*h))
S.save(sys.argv[2],quality=85)

from PIL import ImageFont
FB="/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf"
FL="/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"
LAT=set("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz$•")
def runs(text):
    out=[]
    for c in text:
        k = 'L' if c in LAT else ('S' if c==' ' else 'D')
        if out and (out[-1][0]==k or k=='S'): out[-1][1]+=c
        else: out.append([k,c])
    return out
def width(d,text,size):
    fd,fl=ImageFont.truetype(FB,size),ImageFont.truetype(FL,size)
    return sum(d.textlength(t,font=fl if k=='L' else fd) for k,t in runs(text))
def draw(d,xy,text,size,fill,anchor_mid_y=True,**kw):
    fd,fl=ImageFont.truetype(FB,size),ImageFont.truetype(FL,size)
    x,y=xy
    for k,t in runs(text):
        f=fl if k=='L' else fd
        d.text((x,y),t,font=f,fill=fill,anchor="lm" if anchor_mid_y else "la",**kw)
        x+=d.textlength(t,font=f)

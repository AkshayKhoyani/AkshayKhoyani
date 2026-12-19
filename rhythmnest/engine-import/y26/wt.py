import json,sys
for k in sys.argv[1:]:
    a=json.load(open(f'vo/{k}.json'))
    ch=a['characters'];st=a['character_start_times_seconds']
    out=[];w='';t0=None
    for c,s in zip(ch,st):
        if c in ' \n':
            if w: out.append(f"{t0:.1f}:{w}"); w=''
        else:
            if not w: t0=s
            w+=c
    if w: out.append(f"{t0:.1f}:{w}")
    print('##',k,' '.join(out))

import json,base64,sys,os,urllib.request,concurrent.futures as cf,time
STYLE=". Cinematic documentary still, photorealistic, wide 16:9 landscape composition, dramatic moody lighting, subtle film grain. Absolutely no text, letters, captions, logos or watermark."
MODEL=os.environ.get("M","gemini-3.1-flash-image")
def gen(key,prompt):
    out=f"img/{key}.png"
    if os.path.exists(out): return key,"skip"
    body=json.dumps({"contents":[{"parts":[{"text":prompt+STYLE}]}],"generationConfig":{"responseModalities":["IMAGE"],"imageConfig":{"aspectRatio":"16:9"}}}).encode()
    url=f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"
    for attempt in range(3):
        req=urllib.request.Request(url,data=body,headers={"x-goog-api-key":"dummy","Content-Type":"application/json"})
        try:
            r=json.load(urllib.request.urlopen(req,timeout=300))
            for p in r["candidates"][0]["content"]["parts"]:
                if "inlineData" in p:
                    open(out,"wb").write(base64.b64decode(p["inlineData"]["data"]));return key,"ok"
            return key,"NOIMG "+str(r)[:300]
        except urllib.error.HTTPError as e:
            msg=e.read().decode()[:300]
            if e.code in (429,500,503): time.sleep(10*(attempt+1));continue
            return key,"ERR "+msg
        except Exception as e:
            err=str(e)[:200]; time.sleep(5)
    return key,"FAIL"
shots=json.load(open("shots.json"))
keys=sys.argv[1:] or list(shots)
with cf.ThreadPoolExecutor(int(os.environ.get("P","4"))) as ex:
    for k,s in ex.map(lambda k:gen(k,shots[k]),keys): print(k,s,flush=True)

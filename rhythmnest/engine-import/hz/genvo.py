import json,base64,sys,os,urllib.request
V="vIdhHAZdn1bGjKe1dFw8"
d=json.load(open("narration.json"))
for k in (sys.argv[1:] or list(d)):
    if os.path.exists(f"vo/{k}.mp3"): print(k,"skip");continue
    body=json.dumps({"text":d[k],"model_id":"eleven_multilingual_v2","voice_settings":{"stability":0.45,"similarity_boost":0.75,"style":0.2,"use_speaker_boost":True}}).encode()
    req=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_128",data=body,headers={"xi-api-key":"dummy","Content-Type":"application/json"})
    try: r=json.load(urllib.request.urlopen(req,timeout=300))
    except urllib.error.HTTPError as e: print(k,"ERR",e.read().decode()[:300]);continue
    open(f"vo/{k}.mp3","wb").write(base64.b64decode(r["audio_base64"]))
    json.dump(r.get("alignment"),open(f"vo/{k}.json","w"),ensure_ascii=False)
    print(k,"ok",flush=True)

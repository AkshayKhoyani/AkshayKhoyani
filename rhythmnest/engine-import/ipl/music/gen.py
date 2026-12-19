import json,sys,urllib.request
P={
"m1":("High-energy cinematic cricket stadium anthem for a sports documentary: thunderous Indian dhol and taiko drums, driving 128 bpm hybrid trap-orchestral beat, brass stabs, crowd-chant style synth hook, rising tension builds and big drops, epic and electrifying like a T20 league broadcast, instrumental only",180000),
"m2":("Suspenseful auction bidding-war underscore: ticking clock pulses, deep sub bass, tense staccato strings, heartbeat kick, gradually escalating ostinato, dark and dramatic, documentary thriller, instrumental only",150000),
"m3":("Epic emotional cinematic finale for a cricket documentary: soaring strings, big drums, inspiring Indian flute and choir pads, hopeful triumphant crescendo, then calm outro, instrumental only",150000),
}
for k in sys.argv[1:]:
    p,ms=P[k]
    body=json.dumps({"prompt":p,"music_length_ms":ms,"force_instrumental":True}).encode()
    req=urllib.request.Request("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192",data=body,headers={"xi-api-key":"dummy","Content-Type":"application/json"})
    try: open(k+".mp3","wb").write(urllib.request.urlopen(req,timeout=600).read()); print(k,"ok")
    except urllib.error.HTTPError as e: print(k,"ERR",e.read()[:300])

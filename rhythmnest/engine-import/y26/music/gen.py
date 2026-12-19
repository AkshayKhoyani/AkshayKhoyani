import json,sys,urllib.request
P={
"m1":("Explosive cinematic news-documentary year-in-review theme: huge hybrid trailer drums, deep braams, pulsing synth bass, ticking clock motif, urgent staccato strings, big hits and risers, powerful and dramatic, modern breaking-news energy, instrumental only",180000),
"m2":("Dark tense documentary underscore for war, crisis and cybercrime: low drones, heartbeat kick, distorted pulses, dissonant strings, glitchy electronic textures, slowly escalating suspense with impacts, instrumental only",180000),
"m3":("Uplifting epic Indian cinematic anthem: soaring strings, bansuri flute, dhol and big drums, choir pads, proud triumphant crescendo, hopeful and emotional, ending with a calm reflective outro, instrumental only",170000),
}
for k in sys.argv[1:]:
    p,ms=P[k]
    body=json.dumps({"prompt":p,"music_length_ms":ms,"force_instrumental":True}).encode()
    req=urllib.request.Request("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192",data=body,headers={"xi-api-key":"dummy","Content-Type":"application/json"})
    try: open(k+".mp3","wb").write(urllib.request.urlopen(req,timeout=600).read()); print(k,"ok",flush=True)
    except urllib.error.HTTPError as e: print(k,"ERR",e.read()[:300],flush=True)

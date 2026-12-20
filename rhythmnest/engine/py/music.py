"""ElevenLabs Music: video.json "music" के prompts से music/m1.mp3… (एक साथ अधिकतम 2)।"""
import json, sys, os, urllib.request, urllib.error
import cfg
P = cfg.load()["music"]["prompts"]; os.makedirs("music", exist_ok=True)
for k in (sys.argv[1:] or list(P)):
    if os.path.exists(f"music/{k}.mp3"): print(k, "skip"); continue
    p, ms = P[k]
    body = json.dumps({"prompt": p, "music_length_ms": ms, "force_instrumental": True}).encode()
    req = urllib.request.Request("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192", data=body,
                                 headers={"xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "dummy"), "Content-Type": "application/json"})
    try: open(f"music/{k}.mp3", "wb").write(urllib.request.urlopen(req, timeout=600).read()); print(k, "ok", flush=True)
    except urllib.error.HTTPError as e: print(k, "ERR", e.read()[:300], flush=True)

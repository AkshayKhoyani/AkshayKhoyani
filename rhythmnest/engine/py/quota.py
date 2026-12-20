"""ElevenLabs में कितने characters बचे हैं, और narration.json को कितने चाहिए।"""
import json, os, sys, urllib.request
r = json.load(urllib.request.urlopen(urllib.request.Request("https://api.elevenlabs.io/v1/user/subscription",
        headers={"xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "dummy")}), timeout=30))
left = r["character_limit"] - r["character_count"]
need = sum(len(v) for v in json.load(open("narration.json", encoding="utf-8")).values()) if os.path.exists("narration.json") else 0
print(f"plan={r.get('tier')} used={r['character_count']} limit={r['character_limit']} left={left} need~{need} reset={r.get('next_character_count_reset_unix')}")
sys.exit(0 if left >= need else 1)

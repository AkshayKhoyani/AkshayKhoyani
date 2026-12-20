"""वीडियो फ़ोल्डर (cwd) की video.json पढ़ता है। सारे py स्क्रिप्ट वीडियो फ़ोल्डर के अंदर से चलते हैं।"""
import json, os, subprocess
def load():
    if not os.path.exists("video.json"):
        raise SystemExit("video.json नहीं मिली — स्क्रिप्ट वीडियो फ़ोल्डर के अंदर से चलाएँ")
    return json.load(open("video.json", encoding="utf-8"))
def narration():
    return json.load(open("narration.json", encoding="utf-8"))
def order(c=None):
    """सीन का क्रम: video.json "order" या narration.json की keys + "gaps" (बिना आवाज़ वाले सीन)।"""
    c = c or load()
    if c.get("order"): return c["order"]
    keys = list(narration()) + list(c.get("gaps", {}))
    return sorted(set(keys), key=lambda k: int(k[1:]))
def dur(f):
    return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f]))
def timing():
    return json.load(open("timing.json"))

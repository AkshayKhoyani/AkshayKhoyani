import json,urllib.request
WP="https://toolkitforall.com/wp-json/wp/v2"; RD="https://toolkitforall.com/wp-json/redirection/v1"
def call(method,url,data=None):
  req=urllib.request.Request(url,data=json.dumps(data).encode() if data is not None else None,headers={'Content-Type':'application/json'},method=method)
  try: return json.loads(urllib.request.urlopen(req,timeout=120).read())
  except urllib.error.HTTPError as e: return {'_err':e.code,'body':e.read().decode()[:300]}
SID=json.load(open('slugid.json'))
def redirect(src,dst):
  return call('POST',RD+'/redirect',{"url":src,"match_type":"url","action_type":"url","action_code":301,"group_id":1,"action_data":{"url":dst},"regex":False})
def trash(slug):
  return call('DELETE',f"{WP}/tool/{SID[slug]}")

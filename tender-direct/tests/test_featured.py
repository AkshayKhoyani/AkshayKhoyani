import json
from PIL import Image
import spec
import featured
from test_spec import BASE


def test_featured_image_size(tmp_path):
    d = json.loads(json.dumps(BASE))
    s = spec.normalise(d)
    out = tmp_path / "x.jpg"
    featured.featured_image(s, str(out))
    im = Image.open(out)
    assert im.size == (1536, 1024) and im.format == "JPEG"


def test_image_data_chips_and_accent():
    s = spec.normalise(json.loads(json.dumps(BASE)))
    d = featured.image_data(s)
    assert d["chips"][-1][0] == "LAST DATE" and d["chips"][-1][2] is True
    assert d["accent"] == featured.ACCENT["PSU"]
    assert d["headline"] and len(d["headline"]) <= 73


def test_template_data_cannot_close_script_tag():
    s = spec.normalise(json.loads(json.dumps(dict(BASE, org_name="X </script><script>alert(1)</script>"))))
    out = featured.template_json(featured.image_data(s))
    assert "</script" not in out

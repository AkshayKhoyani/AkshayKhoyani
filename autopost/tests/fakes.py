"""नेटवर्क के बिना tests के लिए नकली requests session।"""
from __future__ import annotations

import json as _json
from typing import Any


class FakeResponse:
    def __init__(self, status: int = 200, body: Any = None, headers: dict | None = None):
        self.status_code = status
        self._body = body if body is not None else {}
        self.headers = headers or {}
        self.text = _json.dumps(self._body)

    def json(self):
        return self._body


class FakeSession:
    """हर कॉल के लिए (method, url-में-मिलने-वाला-हिस्सा) → response की कतार।"""

    def __init__(self, routes: list[tuple[str, str, Any]]):
        self.routes = list(routes)
        self.calls: list[dict[str, Any]] = []

    def _handle(self, method: str, url: str, **kw):
        self.calls.append({"method": method, "url": url, **kw})
        for i, (m, frag, resp) in enumerate(self.routes):
            if m == method and frag in url:
                self.routes.pop(i)
                return resp(kw) if callable(resp) else resp
        raise AssertionError(f"अनपेक्षित कॉल: {method} {url}")

    def get(self, url, **kw):
        return self._handle("GET", url, **kw)

    def post(self, url, **kw):
        return self._handle("POST", url, **kw)

    def put(self, url, **kw):
        return self._handle("PUT", url, **kw)

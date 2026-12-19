"""साझा HTTP मदद: retries और साफ़ error मैसेज।"""
from __future__ import annotations

import time
from typing import Any, Callable

import requests

RETRY_STATUSES = {429, 500, 502, 503, 504}


class UploadError(RuntimeError):
    pass


def describe(resp: requests.Response) -> str:
    try:
        data = resp.json()
    except ValueError:
        return f"HTTP {resp.status_code}: {resp.text[:500]}"
    err = data.get("error", data) if isinstance(data, dict) else data
    if isinstance(err, str) and isinstance(data, dict) and data.get("error_description"):
        return f"HTTP {resp.status_code}: {err} — {data['error_description']}"
    if isinstance(err, dict):
        msg = err.get("message") or err.get("error_description") or err
        return f"HTTP {resp.status_code}: {msg}"
    return f"HTTP {resp.status_code}: {err}"


def with_retries(call: Callable[[], requests.Response], attempts: int = 4,
                 ok: Callable[[requests.Response], bool] | None = None,
                 sleep: Callable[[float], Any] = time.sleep) -> requests.Response:
    """नेटवर्क या 5xx/429 गड़बड़ी पर backoff के साथ दोबारा कोशिश।"""
    ok = ok or (lambda r: r.status_code < 400)
    last_exc: Exception | None = None
    resp: requests.Response | None = None
    for attempt in range(attempts):
        try:
            resp = call()
        except (requests.ConnectionError, requests.Timeout) as exc:
            last_exc = exc
        else:
            if ok(resp) or resp.status_code not in RETRY_STATUSES:
                return resp
        if attempt < attempts - 1:
            sleep(2 ** attempt)
    if resp is not None:
        return resp
    raise UploadError(f"नेटवर्क गड़बड़ी: {last_exc}")


PROXY_TOKEN = "proxy-injected"


def is_proxy(value: str) -> bool:
    """Cloud environment में token proxy अपने-आप जोड़ता है; script के पास असली token नहीं होता।"""
    return value.strip().lower() == PROXY_TOKEN


def bearer(token: str) -> dict[str, str]:
    """Graph API को token header में भेजें (URL/body में नहीं) — proxy भी इसी header को बदलता है।"""
    return {"Authorization": f"Bearer {token}"}

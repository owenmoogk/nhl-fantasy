"""
The NHL's public web API (api-web.nhle.com): no key, but unofficial and undocumented, with
no published rate limit. Every request goes through get_json(), which:

- times out instead of hanging (a stuck connection used to stall a refresh forever),
- retries 429 and 5xx responses with exponential backoff, honouring Retry-After,
- waits REQUEST_DELAY between requests, so a full refresh (~850 requests) is spread out
  rather than sent as fast as the API answers.
"""

import time

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

NHL_WEB_API_BASE = "https://api-web.nhle.com/v1"

# (connect, read) seconds.
TIMEOUT = (5, 30)

# Pause before each request.
REQUEST_DELAY = 0.25

_retry = Retry(
    total=4,
    backoff_factor=2,  # waits ~2, 4, 8, 16 s between attempts
    status_forcelist=(429, 500, 502, 503, 504),
    allowed_methods=("GET",),
    respect_retry_after_header=True,
)

_session = requests.Session()
_session.mount("https://", HTTPAdapter(max_retries=_retry))
_session.headers["User-Agent"] = "nhl-fantasy-tracker (daily stats refresh)"


def get_json(path):
    """GET {NHL_WEB_API_BASE}{path} and return the JSON. Raises requests.RequestException."""
    time.sleep(REQUEST_DELAY)
    response = _session.get(f"{NHL_WEB_API_BASE}{path}", timeout=TIMEOUT)
    response.raise_for_status()
    return response.json()


def localized(value):
    """Return the English value used by the NHL Web API's localized fields."""
    if isinstance(value, dict):
        return value.get("default", next(iter(value.values()), ""))
    return value

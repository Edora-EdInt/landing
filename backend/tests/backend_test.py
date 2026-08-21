"""Backend API tests for Edora (health, admin auth, pilot applications)."""
import os
import re
import uuid
from pathlib import Path

import pytest
import requests

BASE_URL = "https://0136cf02-39a4-496d-8c31-f52a5c5b00ef.preview.emergentagent.com"


def _creds():
    p = Path("/app/memory/test_credentials.md")
    if not p.exists():
        pytest.skip("missing /app/memory/test_credentials.md")
    c = p.read_text()
    e = re.search(r'(?im)^\s*-\s*Email:\s*`?([^`\s]+)', c)
    pw = re.search(r'(?im)^\s*-\s*Password:\s*`?([^`\s]+)', c)
    if not e or not pw:
        pytest.skip("credentials not parseable")
    return {"email": e.group(1), "password": pw.group(1)}


@pytest.fixture(scope="session")
def creds():
    return _creds()


@pytest.fixture(scope="session")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def token(api, creds):
    r = api.post(f"{BASE_URL}/api/auth/login", json=creds, timeout=30)
    if r.status_code != 200:
        pytest.fail(f"login failed {r.status_code}: {r.text[:300]}")
    t = r.json().get("token")
    assert t and isinstance(t, str)
    return t


# ---- health
def test_health(api):
    r = api.get(f"{BASE_URL}/api/", timeout=30)
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


# ---- auth
def test_login_success(api, creds):
    r = api.post(f"{BASE_URL}/api/auth/login", json=creds, timeout=30)
    assert r.status_code == 200
    d = r.json()
    assert d["email"] == creds["email"].lower()
    assert len(d["token"].split(".")) == 3


def test_login_wrong_password(api, creds):
    r = api.post(f"{BASE_URL}/api/auth/login", json={"email": creds["email"], "password": "wrong-pass"}, timeout=30)
    assert r.status_code == 401
    assert "detail" in r.json()


def test_login_wrong_email(api, creds):
    r = api.post(f"{BASE_URL}/api/auth/login", json={"email": "nope@example.com", "password": creds["password"]}, timeout=30)
    assert r.status_code == 401


def test_login_email_case_insensitive(api, creds):
    r = api.post(f"{BASE_URL}/api/auth/login",
                 json={"email": creds["email"].upper(), "password": creds["password"]}, timeout=30)
    assert r.status_code == 200


def test_login_missing_fields(api):
    r = api.post(f"{BASE_URL}/api/auth/login", json={"email": "a@b.com"}, timeout=30)
    assert r.status_code == 422


def test_brute_force_lockout(api, creds):
    """Playbook check: repeated bad passwords should be rate limited/locked out."""
    codes = []
    for _ in range(6):
        r = api.post(f"{BASE_URL}/api/auth/login",
                     json={"email": creds["email"], "password": "bad-pass"}, timeout=30)
        codes.append(r.status_code)
    assert 429 in codes or 423 in codes, f"no lockout after 6 failures, codes={codes}"


# ---- pilot applications (protected GET)
def test_list_requires_auth(api):
    r = requests.get(f"{BASE_URL}/api/pilot-applications", timeout=30)
    assert r.status_code == 401


def test_list_invalid_token(api):
    r = requests.get(f"{BASE_URL}/api/pilot-applications",
                     headers={"Authorization": "Bearer not.a.token"}, timeout=30)
    assert r.status_code == 401


def test_list_with_token(api, token):
    r = requests.get(f"{BASE_URL}/api/pilot-applications",
                     headers={"Authorization": f"Bearer {token}"}, timeout=30)
    assert r.status_code == 200
    d = r.json()
    assert isinstance(d["count"], int)
    assert isinstance(d["applications"], list)
    for a in d["applications"]:
        assert "_id" not in a, "raw Mongo _id leaked in response"
        assert "id" in a


def test_create_and_verify_persistence(api, token):
    marker = uuid.uuid4().hex[:8]
    payload = {
        "name": f"TEST_{marker}",
        "school": f"TEST School {marker}",
        "board": "CBSE",
        "email": f"test_{marker}@example.com",
        "message": "TEST message",
    }
    r = api.post(f"{BASE_URL}/api/pilot-applications", json=payload, timeout=60)
    assert r.status_code == 200, r.text[:300]
    body = r.json()
    assert body["status"] == "received"
    assert isinstance(body["id"], str) and len(body["id"]) == 24

    g = requests.get(f"{BASE_URL}/api/pilot-applications",
                     headers={"Authorization": f"Bearer {token}"}, timeout=30)
    assert g.status_code == 200
    apps = g.json()["applications"]
    match = [a for a in apps if a["id"] == body["id"]]
    assert match, "created application not returned by GET"
    a = match[0]
    assert a["name"] == payload["name"]
    assert a["school"] == payload["school"]
    assert a["board"] == payload["board"]
    assert a["email"] == payload["email"]
    assert a["message"] == payload["message"]
    assert a["created_at"]


def test_create_missing_required_fields(api):
    r = api.post(f"{BASE_URL}/api/pilot-applications", json={"name": "x"}, timeout=30)
    assert r.status_code == 422


def test_create_invalid_email_rejected(api):
    """Input validation: malformed email should not be accepted."""
    r = api.post(f"{BASE_URL}/api/pilot-applications",
                 json={"name": "TEST_bad", "school": "TEST_bad", "email": "not-an-email"}, timeout=30)
    assert r.status_code == 422, f"invalid email accepted (status {r.status_code})"


def test_create_blank_name_rejected(api):
    r = api.post(f"{BASE_URL}/api/pilot-applications",
                 json={"name": "   ", "school": "  ", "email": "a@b.com"}, timeout=30)
    assert r.status_code == 422, f"blank name/school accepted (status {r.status_code})"

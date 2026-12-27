"""Run only against a disposable migrated PostgreSQL database."""
import os
from uuid import uuid4

import pytest

pytestmark = pytest.mark.skipif(os.getenv("ENVIRONMENT") != "testing", reason="requires test DB")
base = "/api/v1"


@pytest.fixture
def client():
    from fastapi.testclient import TestClient
    from app.main import app

    with TestClient(app, base_url="http://testserver" + base + "/") as test_client:
        yield test_client


def credentials():
    return dict(email=f"{uuid4()}@example.org", password="test-pass-123")


def register(client, data):
    response = client.post("auth/register", json=dict(data, confirmPassword=data["password"], consent=True))
    assert response.status_code == 201, response.text
    return {"Authorization": "Bearer " + response.json()["access_token"]}


def test_auth_profile(client):
    data = credentials()
    payload = dict(data, confirmPassword=data["password"], consent=True)
    for change in [dict(consent=False), dict(confirmPassword="wrong"), dict(email="bad")]:
        response = client.post("auth/register", json=payload | change)
        assert response.status_code == 422
        assert data["password"] not in response.text
    auth = register(client, data)
    assert client.post("auth/register", json=payload).status_code == 409
    assert client.post("auth/login", json=dict(data, password="wrong")).status_code == 401
    profile = "account/profile"
    assert client.get(profile).status_code == 401
    fields = dict(name="Анна", birthYear=1991, diagnosis="Уточняется")
    assert client.patch(profile, headers=auth, json=fields).status_code == 200
    assert client.patch(profile, headers=auth, json={"birthYear": 9999}).status_code == 422
    assert client.post("auth/logout", headers=auth).status_code == 204
    assert client.get(profile, headers=auth).status_code == 401
    login = client.post("auth/login", json=dict(data, email=data["email"].upper()))
    assert login.status_code == 200
    saved = client.get(profile, headers={"Authorization": "Bearer " + login.json()["access_token"]})
    assert saved.json() == dict(fields, sex=None)
    assert saved.headers["cache-control"] == "no-store"


def test_medications(client):
    owner, other = register(client, credentials()), register(client, credentials())
    path = "account/medications"
    data = dict(name="Тест", dosage="1", frequency="ежедневно", time="после завтрака", reminder=True)
    item = client.post(path, headers=owner, json=data).json()
    url = f"{path}/{item['id']}"
    assert client.get(path, headers=other).json() == []
    assert client.put(url, headers=other, json=data).status_code == 404
    assert client.delete(url, headers=other).status_code == 404
    assert client.put(url, headers=owner, json=dict(data, reminder=False)).json()["reminder"] is False
    assert client.delete(url, headers=owner).status_code == 204
    assert client.get(path, headers=owner).json() == []


def test_claim(client):
    owner, other = register(client, credentials()), register(client, credentials())
    guest = client.post("screening/sessions").json()
    token = guest["session_token"]
    headers = {"Authorization": "Bearer " + token}
    path = "screening/sessions/" + guest["id"]
    url = "account/screenings/" + guest["id"]
    claim = {"session_token": token}
    assert client.post(url + "/claim", headers=owner, json=claim).status_code == 404
    form = client.get("questionnaires/" + guest["questionnaire_id"]).json()
    for block in form["blocks"]:
        for question in block["questions"]:
            answer = "no" if question["code"] == "V4" else question["options"][0]["value"]
            response = client.put(path + "/answers/" + question["code"], headers=headers, json={"answer": answer})
            assert response.status_code == 200, response.text
    result = client.post(path + "/complete", headers=headers)
    assert result.status_code == 200, result.text
    assert client.post(url + "/claim", headers=other, json={"session_token": str(uuid4())}).status_code == 404
    assert client.post(url + "/claim", headers=owner, json=claim).status_code == 204
    assert client.post(url + "/claim", headers=other, json=claim).status_code == 404
    assert client.get(path + "/result", headers=headers).status_code == 404
    assert client.get("account/screenings", headers=other).json() == []
    assert client.get("account/screenings", headers=owner).json()[0]["id"] == guest["id"]
    assert client.get(url, headers=other).status_code == 404
    assert client.get(url, headers=owner).json() == result.json()
    assert client.get(url + "/report.pdf", headers=owner).content.startswith(b"%PDF")

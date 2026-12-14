from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
import api


def test_api(tmp_path, monkeypatch):
    monkeypatch.setattr(api, "engine", create_engine(f"sqlite:///{tmp_path}/test.db"))
    command.upgrade(Config("alembic.ini"), "head")
    client = TestClient(api.app)
    url = "/api/solves"
    data = dict(at=1, ms=1500, sequence="R U'")
    assert client.post(url, json={**data, "ms": -1}).status_code == 422
    assert client.post(url, json={**data, "sequence": "bad"}).status_code == 422
    result = client.post(url, json=data)
    assert result.status_code == 201
    assert client.get(url).json() == [result.json()]
    assert client.delete(url + "/1").status_code == 204
    assert client.delete(url + "/1").status_code == 404
    assert client.get(url).json() == []
    api.engine.dispose()

def test_resources(tmp_path, monkeypatch):
    monkeypatch.setattr(api, "engine", create_engine(f"sqlite:///{tmp_path}/resources.db"))
    command.upgrade(Config("alembic.ini"), "head")
    client = TestClient(api.app)
    state = "UUFUUFUUF"+"R"*9+"FFDFFDFFD"+"DDBDDBDDB"+"L"*9+"UBBUBBUBB"
    data = {"state": state}
    scan = client.post("/api/cube-scans", json=data)
    assert scan.status_code == 201, scan.text
    assert client.post("/api/cube-scans/1/validate").status_code == 200
    assert client.patch("/api/cube-scans/1", json=data).json()["version"] == 2
    solve = client.post("/api/solve", json=data)
    assert solve.json()["verified"]
    assert client.post("/api/solve/verify", json=dict(**data, moves=solve.json()["moves"])).status_code == 200
    assert client.post("/api/solve/verify", json=dict(**data, moves="U")).status_code == 422
    assert client.post("/api/solve/analyze", json=dict(moves="U R2", ms=1000)).json()["tps"] == 2
    assert len(client.get("/api/lessons").json()) == 24
    assert client.post("/api/lessons/1/complete").status_code == 201
    assert client.post("/api/recordings", json=dict(name="test", mime="video/mp4", size=200000000, ms=100)).status_code == 422
    assert client.delete("/api/user/data").status_code == 204
    assert client.get("/api/cube-scans/1").status_code == 404
    api.engine.dispose()

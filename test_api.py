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

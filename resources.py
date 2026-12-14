"""Single-user, metadata-only API. Browser data does not sync automatically."""
import json
from pathlib import Path
import subprocess
from time import time
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import BigInteger, JSON, String, delete, select
from sqlalchemy.orm import Mapped, Session, mapped_column

import api

router = APIRouter(prefix="/api")
root = Path(__file__).parent
lessons = json.loads((root / "src/lessons.json").read_text(encoding="utf-8"))
cases = json.loads((root / "src/cases.json").read_text(encoding="utf-8"))


class Record(api.Base):
    __tablename__ = "records"
    id: Mapped[int] = mapped_column(primary_key=True)
    kind: Mapped[str] = mapped_column(String(30))
    created_ms: Mapped[int] = mapped_column(BigInteger)
    version: Mapped[int]
    payload: Mapped[dict] = mapped_column(JSON)


class Output(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    version: int
    created_ms: int
    kind: str
    payload: dict


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Cube(Input):
    state: str = Field(pattern="^[URFDLB]{54}$")


class Scan(Cube):
    source: Literal["camera", "manual"] = "manual"
    confidence: float | None = Field(default=None, ge=0, le=1)


class Verification(Cube):
    moves: str = Field(max_length=2000)


class Analysis(Input):
    moves: str = Field(min_length=1, max_length=2000, pattern=r"\S")
    ms: int = Field(gt=0, le=86400000)


class Clip(Input):
    name: str = Field(min_length=1, max_length=100)
    mime: Literal["video/webm", "video/mp4"]
    size: int = Field(gt=0, le=157286400)
    ms: int = Field(gt=0, le=86400000)


class Attempt(Input):
    name: str = Field(min_length=1, max_length=100)
    recognition_ms: int = Field(ge=0)
    execution_ms: int = Field(gt=0)
    correct: bool


def invoke(action, **data):
    try:
        result = subprocess.run(["node", str(root / "scripts/engine.mjs")],
                                input=json.dumps(dict(action=action, **data)), text=True,
                                capture_output=True, timeout=45, check=True)
        output = json.loads(result.stdout)
    except (OSError, subprocess.SubprocessError, ValueError):
        raise HTTPException(503, "Local solver unavailable. Check Node 24 installation.")
    if "error" in output:
        raise HTTPException(422, output["error"])
    return output


def insert(kind, payload):
    with Session(api.engine) as db:
        item = Record(kind=kind, created_ms=int(time()*1000), version=1, payload=payload)
        db.add(item)
        db.commit()
        return Output.model_validate(item)


def find(db, kind, key):
    item = db.get(Record, key)
    if not item or item.kind != kind:
        raise HTTPException(404, "Record not found")
    return item


@router.post("/cube-scans", status_code=201)
def create_scan(body: Scan) -> Output:
    invoke("validate", state=body.state)
    return insert("scan", body.model_dump())


@router.get("/cube-scans/{scan_id}")
def scan(scan_id: int) -> Output:
    with Session(api.engine) as db:
        return Output.model_validate(find(db, "scan", scan_id))


@router.post("/cube-scans/{scan_id}/validate")
def check(scan_id: int) -> dict:
    return invoke("validate", state=scan(scan_id).payload["state"])


@router.patch("/cube-scans/{scan_id}")
def correct(scan_id: int, body: Cube) -> Output:
    invoke("validate", state=body.state)
    with Session(api.engine) as db:
        row = find(db, "scan", scan_id)
        row.payload = dict(state=body.state, source="manual", corrected=True)
        row.version += 1
        db.commit()
        return Output.model_validate(row)


@router.post("/solve")
def solve(body: Cube) -> dict:
    return invoke("solve", state=body.state)


@router.post("/solve/verify")
def verify(body: Verification) -> dict:
    return invoke("verify", **body.model_dump())


@router.post("/solve/analyze")
def analyze(body: Analysis) -> dict:
    return invoke("analyze", **body.model_dump())


@router.get("/solves/{solve_id}")
def single(solve_id: int) -> api.Result:
    with Session(api.engine) as db:
        row = db.get(api.Solve, solve_id)
        if not row:
            raise HTTPException(404, "Solve not found")
        return api.Result.model_validate(row)


@router.post("/recordings", status_code=201)
def save_metadata(body: Clip) -> Output:
    return insert("recording", body.model_dump())


@router.get("/recordings/{recording_id}")
def recording(recording_id: int) -> Output:
    with Session(api.engine) as db:
        return Output.model_validate(find(db, "recording", recording_id))


@router.delete("/recordings/{recording_id}", status_code=204)
def remove_clip(recording_id: int):
    with Session(api.engine) as db:
        db.delete(find(db, "recording", recording_id))
        db.commit()


@router.get("/statistics")
def statistics() -> dict:
    with Session(api.engine) as db:
        rows = db.scalars(select(api.Solve).order_by(api.Solve.at.desc())).all()
        times = [r.ms + 2000*(r.penalty == "+2") for r in rows if r.penalty != "DNF"]
        return dict(count=len(rows), best_ms=min(times, default=None),
                    mean_ms=sum(times)/len(times) if times else None)


@router.get("/algorithms")
def algorithms() -> list[dict]:
    return cases


@router.post("/algorithm-attempts", status_code=201)
def attempt(body: Attempt) -> Output:
    return insert("attempt", body.model_dump())


@router.get("/lessons")
def catalog() -> list[dict]:
    return [dict(id=i+1, title=row[0]) for i, row in enumerate(lessons)]


@router.get("/lessons/{lesson_id}")
def lesson(lesson_id: int) -> dict:
    if not 1 <= lesson_id <= len(lessons):
        raise HTTPException(404, "Lesson not found")
    return dict(zip("title concept moves exercise mistake quiz answer distractor".split(),
                    lessons[lesson_id-1]))


@router.post("/lessons/{lesson_id}/complete", status_code=201)
def complete(lesson_id: int) -> Output:
    lesson(lesson_id)
    return insert("lesson", dict(lesson_id=lesson_id))


@router.get("/coaching/recommendations")
def recommendations() -> dict:
    stats = statistics()
    if stats["mean_ms"] is None:
        return {"message": "No completed solves available."}
    return dict(evidence=stats, target_ms=round(stats["mean_ms"]*.98),
                message="Try to reduce your mean time by 2% over the next five solves.")


@router.delete("/user/data", status_code=204)
def erase():
    with Session(api.engine) as db:
        db.execute(delete(Record))
        db.execute(delete(api.Solve))
        db.commit()

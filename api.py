import os
from typing import Literal

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field, ConfigDict
from sqlalchemy import create_engine, select, BigInteger, String
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, Session

engine = create_engine(os.getenv("DATABASE_URL", "sqlite:///ruby.db"))
app = FastAPI(title="RubyCube local API", version="0.1")


class Base(DeclarativeBase):
    pass


class Solve(Base):
    __tablename__ = "solves"
    id: Mapped[int] = mapped_column(primary_key=True)
    at: Mapped[int] = mapped_column(BigInteger)
    ms: Mapped[int]
    sequence: Mapped[str] = mapped_column(String(2000))
    penalty: Mapped[str] = mapped_column(String(3))


class Entry(BaseModel):
    model_config = ConfigDict(extra="forbid")
    ms: int = Field(gt=0, le=86400000)
    at: int = Field(ge=0, le=2**63 - 1, description="Unix milliseconds")
    sequence: str = Field(max_length=2000, pattern=r"^([URFDLBMESxyzurfdlb]['2]?( [URFDLBMESxyzurfdlb]['2]?)*)?$")
    penalty: Literal["OK", "+2", "DNF"] = "OK"


class Result(Entry):
    model_config = ConfigDict(from_attributes=True)
    id: int


@app.post("/api/solves", status_code=201)
def create(entry: Entry) -> Result:
    with Session(engine) as db:
        row = Solve(**entry.model_dump())
        db.add(row)
        db.commit()
        return Result.model_validate(row)


@app.get("/api/solves")
def recent() -> list[Result]:
    with Session(engine) as db:
        query = select(Solve).order_by(Solve.at.desc(), Solve.id.desc()).limit(100)
        return [Result.model_validate(row) for row in db.scalars(query)]


@app.delete("/api/solves/{solve_id}", status_code=204)
def remove(solve_id: int):
    with Session(engine) as db:
        row = db.get(Solve, solve_id)
        if row is None:
            raise HTTPException(404, "Solve not found")
        db.delete(row)
        db.commit()

from resources import router
app.include_router(router)

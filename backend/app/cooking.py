"""Preview and record confirmed usage. A receipt and its stock changes commit together."""
import time
from collections import Counter
from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import JSON, Column, ForeignKey, Integer, String, Table, or_, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert

from . import inventory as inv

router = APIRouter(prefix="/api/cook", dependencies=[Depends(inv.protect)])
receipts = Table(
    "cooking_history", inv.schema,
    Column("owner", ForeignKey(inv.users.c.id), primary_key=True),
    Column("request_id", String(36), primary_key=True),
    Column("meal", JSON, nullable=False),
    Column("used", JSON, nullable=False),
    Column("created", Integer, nullable=False),
)
VIETNAM = timezone(timedelta(hours=7))


class Meal(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    dish: str = Field(min_length=1, max_length=120)
    items: list[inv.Quantity] = Field(min_length=1, max_length=80)

    def normalized(self):
        totals = Counter()
        for item in self.items:
            totals[item.name, item.unit] += item.amount
        return {"dish": self.dish, "items": [
            dict(name=name, unit=unit, amount=n)
            for (name, unit), n in sorted(totals.items())
        ]}


class Confirmation(Meal):
    request_id: UUID


def allocate(db, owner, meal, *, lock=False):
    lot = inv.lots.c
    today = datetime.now(VIETNAM).date()
    remaining = {(i["name"], i["unit"]): i["amount"] for i in meal["items"]}
    query = select(inv.lots).where(
        lot.owner == owner, lot.name.in_([n for n, _ in remaining]),
        or_(lot.expiry.is_(None), lot.expiry >= today),
    ).order_by(lot.expiry.asc().nulls_last(), lot.id)
    if lock:
        query = query.with_for_update()
    used = []
    for row in db.execute(query).mappings():
        key = row["name"], row["unit"]
        amount = min(row["amount"], remaining.get(key, 0))
        if amount:
            remaining[key] -= amount
            used.append(dict(lot_id=row["id"], name=key[0], unit=key[1],
                             amount=amount, left=row["amount"]-amount))
    missing = [dict(name=n, unit=u, amount=a) for (n,u),a in remaining.items() if a]
    return {"used": used, "missing": missing}


@router.post("/preview")
def preview(data: Meal, user=Depends(inv.identify)):
    with inv.engine.connect() as db:
        return allocate(db, user.id, data.normalized())


@router.post("")
def confirm(data: Confirmation, user=Depends(inv.identify)):
    meal = data.normalized()
    key = dict(owner=user.id, request_id=str(data.request_id))
    target = receipts.c
    predicate = (target.owner == user.id) & (target.request_id == key["request_id"])
    with inv.engine.begin() as db:
        # First statement claims the key and serializes SQLite writers.
        insert = pg_insert if db.dialect.name == "postgresql" else sqlite_insert
        claim = insert(receipts).values(**key, meal=meal, used=[], created=int(time.time()))
        # psycopg can report -1 for rowcount even when the key already exists.
        claim = claim.on_conflict_do_nothing()
        if db.dialect.name == "postgresql":
            claimed = db.execute(claim.returning(target.request_id)).scalar_one_or_none() is not None
        else:
            claimed = db.execute(claim).rowcount == 1
        if not claimed:
            saved = db.execute(select(receipts).where(predicate)).one()
            if saved.meal != meal:
                raise HTTPException(409, "Mã xác nhận đã dùng cho nội dung khác.")
            return {"request_id": saved.request_id, "used": saved.used}
        plan = allocate(db, user.id, meal, lock=True)
        if plan["missing"]:
            raise HTTPException(409, {"missing": plan["missing"]})
        for item in plan["used"]:
            lots = inv.lots
            change = lots.update().values(amount=item["left"]) if item["left"] else lots.delete()
            db.execute(change.where(lots.c.owner == user.id, lots.c.id == item["lot_id"]))
        db.execute(receipts.update().where(predicate).values(used=plan["used"]))
        return {"request_id": key["request_id"], "used": plan["used"]}


@router.get("/history")
def history(user=Depends(inv.identify)):
    c = receipts.c
    with inv.engine.connect() as db:
        query = select(c.request_id, c.meal, c.used, c.created).where(
            c.owner == user.id).order_by(c.created.desc(), c.request_id).limit(50)
        return [dict(row) for row in db.execute(query).mappings()]

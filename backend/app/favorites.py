from fastapi import Depends
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import Column, ForeignKey, Integer, String, Table, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert

from . import inventory as inv

favorites = Table("favorites", inv.schema,
                  Column("owner", Integer, ForeignKey(inv.users.c.id), primary_key=True),
                  Column("dish", String, primary_key=True))


class Preference(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid", str_strip_whitespace=True)
    dish: str = Field(min_length=1, max_length=120)
    favorite: bool


@inv.router.get("/favorites")
def list_favorites(user=Depends(inv.identify)):
    with inv.engine.connect() as db:
        return db.scalars(select(favorites.c.dish).where(
            favorites.c.owner == user.id).order_by(favorites.c.dish)).all()


def update(user, data):
    with inv.engine.begin() as db:
        if data.favorite:
            insert = pg_insert if db.dialect.name == "postgresql" else sqlite_insert
            db.execute(insert(favorites).values(owner=user.id, dish=data.dish).on_conflict_do_nothing())
        else:
            db.execute(favorites.delete().where(favorites.c.owner == user.id,
                                                favorites.c.dish == data.dish))
    return data

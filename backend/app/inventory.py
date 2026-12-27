from uuid import UUID
from sqlalchemy import JSON
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert

import hashlib
import os
import secrets
import time
from datetime import date
from pathlib import Path

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, EmailStr, Field, ConfigDict, model_validator
from sqlalchemy import (Column, Date, ForeignKey, Integer, MetaData, String,
                        Table, create_engine, select)
from sqlalchemy.engine import make_url
from sqlalchemy.exc import IntegrityError

url = os.environ.get('DATABASE_URL')
if url:
    engine = create_engine(make_url(url).set(drivername='postgresql+psycopg'), pool_pre_ping=True)
else:
    engine = create_engine(f"sqlite:///{Path(__file__).resolve().parents[1] / 'kitchen.db'}")

schema = MetaData()
users = Table('kitchen_users', schema, Column('id', Integer, primary_key=True),
              Column('email', String, unique=True, nullable=False),
              Column('password_hash', String, nullable=False))
sessions = Table('kitchen_sessions', schema, Column('digest', String, primary_key=True),
                 Column('owner', ForeignKey(users.c.id), nullable=False),
                 Column('expires', Integer, nullable=False))
lots = Table('inventory', schema, Column('id', Integer, primary_key=True),
             Column('owner', ForeignKey(users.c.id), index=True, nullable=False),
             Column('name', String, nullable=False), Column('amount', Integer, nullable=False),
             Column('unit', String, nullable=False), Column('expiry', Date))
hasher = PasswordHasher()
cookie = 'sk_session'
ttl = 7 * 86400


def protect(request: Request):
    if request.method != 'GET' and request.headers.get('X-Kitchen') != '1':
        raise HTTPException(403, 'Yêu cầu không hợp lệ.')


router = APIRouter(prefix='/api', dependencies=[Depends(protect)])


class Credentials(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


def canonical_name(name: str) -> str:
    aliases = {'khổ qua':'Mướp đắng','đậu que':'Đậu cô ve','súp lơ xanh':'Bông cải xanh','bông cải trắng':'Súp lơ trắng','thịt heo': 'Thịt lợn', 'đậu hũ': 'Đậu phụ', 'hành hoa': 'Hành lá'}
    aliases.update({'thơm': 'Dứa', 'khóm': 'Dứa', 'dưa leo': 'Dưa chuột', 'giá sống': 'Giá đỗ', 'bún tươi': 'Bún'})
    return aliases.get(name.lower(), name.capitalize())


class Quantity(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra='forbid')
    name: str = Field(min_length=1, max_length=60)
    amount: int = Field(gt=0, le=1000000, strict=True)
    unit: str = Field(pattern='^(g|ml|quả|củ|bó|hộp)$')

    @model_validator(mode='after')
    def canonical(self):
        self.name = canonical_name(self.name)
        return self


class Lot(Quantity):
    expiry: date | None = None


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def identify(request: Request):
    key = digest(request.cookies.get(cookie, ''))
    with engine.connect() as db:
        user = db.execute(select(users.c.id, users.c.email).select_from(users.join(sessions))
                          .where(sessions.c.digest == key, sessions.c.expires > time.time())).first()
    if not user:
        raise HTTPException(401, 'Vui lòng đăng nhập lại.')
    return user


def start_session(db, uid, response):
    token = secrets.token_urlsafe(32)
    db.execute(sessions.delete().where(sessions.c.expires <= int(time.time())))
    db.execute(sessions.insert().values(digest=digest(token), owner=uid, expires=int(time.time())+ttl))
    response.set_cookie(cookie, token, max_age=ttl, httponly=True, samesite='lax',
                        secure=os.getenv('COOKIE_SECURE') == '1', path='/api')


@router.post('/auth/register', status_code=201)
def register(data: Credentials, response: Response):
    email = data.email.lower()
    password_hash = hasher.hash(data.password)
    try:
        with engine.begin() as db:
            uid = db.execute(users.insert().values(email=email, password_hash=password_hash)).inserted_primary_key[0]
            start_session(db, uid, response)
    except IntegrityError:
        raise HTTPException(409, 'Email đã đăng ký.')
    return {'email': email}


@router.post('/auth/login')
def login(data: Credentials, response: Response):
    with engine.connect() as db:
        user = db.execute(select(users).where(users.c.email == data.email.lower())).first()
    try:
        if not user or not hasher.verify(user.password_hash, data.password):
            raise VerifyMismatchError()
    except VerifyMismatchError:
        raise HTTPException(401, 'Email hoặc mật khẩu chưa đúng.')
    with engine.begin() as db:
        start_session(db, user.id, response)
    return {'email': user.email}


@router.post('/auth/logout')
def logout(request: Request, response: Response):
    with engine.begin() as db:
        db.execute(sessions.delete().where(sessions.c.digest == digest(request.cookies.get(cookie,''))))
    response.delete_cookie(cookie, path='/api')
    return {'ok': True}


@router.get('/auth/me')
def me(user=Depends(identify)):
    return {'email': user.email}


@router.get('/inventory')
def inventory(user=Depends(identify)):
    with engine.connect() as db:
        return [dict(row) for row in db.execute(select(lots.c.id, lots.c.name, lots.c.amount,
                lots.c.unit, lots.c.expiry).where(lots.c.owner == user.id)
                .order_by(lots.c.expiry.asc().nulls_last(), lots.c.id)).mappings()]


@router.post('/inventory', status_code=201)
def add(data: Lot, user=Depends(identify)):
    with engine.begin() as db:
        result = db.execute(lots.insert().values(owner=user.id, **data.model_dump()))
        return {'id': result.inserted_primary_key[0]}


def change(statement, uid, lot_id):
    with engine.begin() as db:
        result = db.execute(statement.where(lots.c.id == lot_id, lots.c.owner == uid))
        if not result.rowcount:
            raise HTTPException(404, 'Không tìm thấy lô này.')
    return {'ok': True}


@router.put('/inventory/{lot_id}')
def edit(lot_id: int, data: Lot, user=Depends(identify)):
    return change(lots.update().values(**data.model_dump()), user.id, lot_id)


@router.delete('/inventory/{lot_id}')
def remove(lot_id: int, user=Depends(identify)):
    return change(lots.delete(), user.id, lot_id)


# A whole tray is confirmed at once. Retries of the same submission never add it twice.
imports = Table('inventory_imports', schema,
                Column('owner', ForeignKey(users.c.id), primary_key=True),
                Column('request_id', String(36), primary_key=True),
                Column('items', JSON, nullable=False))


class ImportRequest(BaseModel):
    model_config = ConfigDict(extra='forbid')
    request_id: UUID
    items: list[Lot] = Field(min_length=1, max_length=60)


@router.post('/inventory/import')
def import_lots(data: ImportRequest, user=Depends(identify)):
    key = dict(owner=user.id, request_id=str(data.request_id))
    items = [item.model_dump(mode="json") for item in data.items]
    with engine.begin() as db:
        insert = pg_insert if db.dialect.name == "postgresql" else sqlite_insert
        claim = insert(imports).values(**key, items=items).on_conflict_do_nothing()
        if db.dialect.name == "postgresql":
            created = db.scalar(claim.returning(imports.c.request_id)) is not None
        else:
            created = db.execute(claim).rowcount == 1
        if created:
            db.execute(lots.insert(), [dict(owner=user.id, **item.model_dump()) for item in data.items])
        elif db.scalar(select(imports.c['items']).filter_by(**key)) != items:
            raise HTTPException(409, 'Lần nhập này đã được lưu. Hãy kiểm tra lại tủ lạnh.')
    return {"count": len(items)}

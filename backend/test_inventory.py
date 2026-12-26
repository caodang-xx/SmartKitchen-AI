"""Integration checks using a temporary SQLite file or an isolated PostgreSQL schema."""
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.schema import CreateSchema, DropSchema

with patch.dict(os.environ, DATABASE_URL=""):
    from app import inventory, main


class InventoryTests(unittest.TestCase):
    def setUp(self):
        url = os.getenv("TEST_DATABASE_URL")
        if url:
            name = "sk_test_" + uuid4().hex
            base = create_engine(make_url(url).set(drivername="postgresql+psycopg"))
            self.addCleanup(base.dispose)
            with base.begin() as db:
                db.execute(CreateSchema(name))

            def remove_schema():
                with base.begin() as db:
                    db.execute(DropSchema(name, cascade=True))

            self.addCleanup(remove_schema)
            engine = base.execution_options(schema_translate_map={None: name})
        else:
            tmp = self.enterContext(tempfile.TemporaryDirectory())
            engine = create_engine(f"sqlite:///{Path(tmp) / 'test.db'}")
        self.enterContext(patch.object(inventory, "engine", engine))
        self.enterContext(patch.object(main, "engine", engine))
        self.egg = dict(name="Trứng", unit="quả", amount=4, expiry="2027-01-02")

    def client(self):
        return TestClient(main.app, base_url="https://testserver", headers={"X-Kitchen": "1"})

    def account(self, c, name="lan", action="register"):
        data = {"email": name+"@example.org", "password": "test-only-example"}
        res = c.post("/api/auth/"+action, json=data)
        self.assertEqual(res.status_code, 201 if action == "register" else 200)
        self.assertEqual(c.get("/api/auth/me").json(), {"email": data["email"].lower()})

    def add(self, c, lot):
        res = c.post("/api/inventory", json=lot)
        self.assertEqual(res.status_code, 201)
        return res.json()["id"]

    def test_two_independent_kitchens(self):
        with self.client() as c:
            self.account(c)
            self.add(c, self.egg)
            self.assertTrue(c.post("/api/auth/logout").json()["ok"])
            self.assertEqual(c.get("/api/auth/me").status_code, 401)
            self.account(c, "minh")
            self.assertEqual(c.get("/api/inventory").json(), [])
            self.add(c, dict(name="Tỏi", amount=20, unit="g"))
        with self.client() as c:
            self.account(c, "LAN", "login")
            self.assertEqual([row["name"] for row in c.get("/api/inventory").json()], ["Trứng"])

    def test_expiry_order_aliases_and_restart(self):
        with self.client() as c:
            self.account(c)
            meat = self.add(c, dict(name=" thịt heo ", unit="g", amount=500))
            self.add(c, self.egg)
            first = self.add(c, dict(self.egg, expiry="2027-01-01", amount=2))
            updated = dict(self.egg, amount=1, expiry="2027-01-01")
            self.assertEqual(c.put(f"/api/inventory/{first}", json=updated).status_code, 200)
        with self.client() as c:
            self.account(c, action="login")
            rows = c.get("/api/inventory").json()
            self.assertEqual(rows[0], dict(updated, id=first))
            self.assertEqual([r["name"] for r in rows], ["Trứng", "Trứng", "Thịt lợn"])
            self.assertEqual(c.delete(f"/api/inventory/{meat}").status_code, 200)
            self.assertEqual(len(c.get("/api/inventory").json()), 2)

    def test_bad_lots_are_not_saved(self):
        with self.client() as c:
            self.account(c)
            for change in (dict(amount=0), dict(amount=-1), dict(amount=1.2),
                           dict(unit=""), dict(name="   "), dict(expiry="2027-02-30")):
                with self.subTest(change=change):
                    res = c.post("/api/inventory", json=dict(self.egg, **change))
                    self.assertEqual(res.status_code, 422)
            self.assertEqual(c.get("/api/inventory").json(), [])

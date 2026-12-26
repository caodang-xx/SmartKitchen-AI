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
        self.recipe_url = ""
        if url:
            from psycopg.conninfo import make_conninfo
            name = "sk_test_" + uuid4().hex
            base = create_engine(make_url(url).set(drivername="postgresql+psycopg"))
            self.addCleanup(base.dispose)
            with base.begin() as db:
                db.execute(CreateSchema(name))

            def remove_schema():
                with base.begin() as db:
                    db.execute(DropSchema(name, cascade=True))

            self.addCleanup(remove_schema)
            self.recipe_url = make_conninfo(url, options=f"-c search_path={name}")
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

    def test_confirm_once_and_expiry(self):
        with self.client() as c:
            self.account(c)
            eggs = dict(name="Trứng", unit="quả", amount=2)
            last = self.add(c, eggs)
            first = self.add(c, dict(eggs, expiry="2099-01-01"))
            old = self.add(c, dict(eggs, expiry="2001-01-01"))
            meal = dict(dish="Trứng chiên", items=[eggs, dict(eggs, amount=1)])
            plan = c.post("/api/cook/preview", json=meal).json()
            self.assertEqual([x["lot_id"] for x in plan["used"]], [first, last])
            self.assertEqual(len(c.get("/api/inventory").json()), 3)
            meal["request_id"] = str(uuid4())
            result = c.post("/api/cook", json=meal)
            self.assertEqual(result.json()["used"], plan["used"])
            self.assertEqual(c.post("/api/cook", json=meal).json(), result.json())
            meal["dish"] = "Món khác"
            self.assertEqual(c.post("/api/cook", json=meal).status_code, 409)
            self.assertEqual([(x["id"], x["amount"]) for x in c.get("/api/inventory").json()],
                             [(old, 2), (last, 1)])
            self.assertEqual(len(c.get("/api/cook/history").json()), 1)
            c.post("/api/auth/logout")
            self.account(c, "minh")
            self.assertEqual(c.get("/api/cook/history").json(), [])

    def test_shortage_rolls_back_and_allows_retry(self):
        with self.client() as c:
            self.account(c)
            meat = dict(name="thịt heo", unit="g", amount=200)
            garlic = dict(name="Tỏi", unit="g", amount=5)
            self.add(c, meat)
            self.add(c, dict(garlic, unit="củ"))
            body = dict(dish="Thịt rang", request_id=str(uuid4()), items=[meat, garlic])
            res = c.post("/api/cook", json=body)
            self.assertEqual(res.status_code, 409)
            self.assertEqual(res.json()["detail"]["missing"], [garlic])
            self.assertEqual(c.get("/api/cook/history").json(), [])
            self.assertEqual(len(c.get("/api/inventory").json()), 2)
            self.add(c, garlic)
            self.assertEqual(c.post("/api/cook", json=body).status_code, 200)
            self.assertEqual(len(c.get("/api/inventory").json()), 1)

    def test_parallel_confirmations(self):
        from concurrent.futures import ThreadPoolExecutor
        from threading import Barrier

        with self.client() as phone:
            self.account(phone)
            eggs = dict(name="Trứng", unit="quả", amount=4)
            self.add(phone, eggs)
            with self.client() as laptop:
                self.account(laptop, action="login")

                def submit(client, key):
                    body = dict(request_id=key, dish="Trứng chiên",
                                items=[dict(eggs, amount=2)])
                    barrier.wait(timeout=10)
                    return client.post("/api/cook", json=body).status_code

                with ThreadPoolExecutor(2) as pool:
                    barrier = Barrier(2)
                    same = str(uuid4())
                    clients = [phone, laptop]
                    self.assertEqual(list(pool.map(submit, clients, [same, same])), [200, 200])
                    self.assertEqual(phone.get("/api/inventory").json()[0]["amount"], 2)
                    keys = [str(uuid4()), str(uuid4())]
                    self.assertEqual(sorted(pool.map(submit, clients, keys)), [200, 409])
                    self.assertEqual(phone.get("/api/inventory").json(), [])
                    self.assertEqual(len(phone.get("/api/cook/history").json()), 2)

    def test_plan_is_private_and_read_only(self):
        path = "/api/meal-plans"
        with self.client() as c, patch.dict(os.environ, DATABASE_URL=""):
            self.assertEqual(c.post(path, json={}).status_code, 401)
            self.account(c)
            self.add(c, {**self.egg, "expiry": None})
            before = c.get("/api/inventory").json()
            for days in (1, 3, 7):
                response = c.post(path, json={"days": days})
                self.assertEqual(response.status_code, 200)
                data = response.json()
                self.assertEqual(len({m["dish"] for m in data["meals"]}), days)
                self.assertEqual(sum(i["cost"] for i in data["shopping"]), data["estimated_vnd"])
            self.assertEqual(before, c.get("/api/inventory").json())
            for invalid in ({"days": True}, {"days": 2}, {"budget": -1}, {"avoid": [" "]},
                            {"avoid": ["a"*61]}, {"people": 0}):
                self.assertEqual(c.post(path, json=invalid).status_code, 422)


    def test_plan_to_confirm(self):
        import runpy

        with patch.dict(os.environ, DATABASE_URL=self.recipe_url), self.client() as c:
            if self.recipe_url:
                # Exercise the real seed and recipe query inside this test schema only.
                script = Path(__file__).with_name("seed.py")
                runpy.run_path(str(script))
                runpy.run_path(str(script))
                with patch.dict(os.environ, DATABASE_URL=""):
                    expected = main.recipes()
                actual = c.get("/api/recipes").json()
                self.assertCountEqual(actual, expected)

            self.account(c)
            response = c.post("/api/meal-plans", json={"days": 3})
            self.assertEqual(response.status_code, 200)
            plan = response.json()
            for line in plan["shopping"]:
                self.add(c, {k: line[k] for k in ("name", "amount", "unit")})
            for day in plan["meals"]:
                items = [{k: item[k] for k in ("name", "amount", "unit")}
                         for item in day["items"]]
                meal = dict(dish=day["dish"], items=items)
                preview = c.post("/api/cook/preview", json=meal).json()
                self.assertEqual(preview["missing"], [])
                meal["request_id"] = str(uuid4())
                receipt = c.post("/api/cook", json=meal)
                self.assertEqual(receipt.status_code, 200)
                self.assertEqual(receipt.json()["used"], preview["used"])
                self.assertEqual(c.post("/api/cook", json=meal).json(), receipt.json())
            self.assertEqual(c.get("/api/inventory").json(), [])
            self.assertEqual(len(c.get("/api/cook/history").json()), 3)


    def test_detection_review(self):
        from app.review import MODEL
        path = "/api/detections/review"
        egg = dict(class_id=0, confidence=0.73)
        body = dict(model_sha256=MODEL["best_sha256"], detections=[
            egg, dict(egg, confidence=0.91), dict(egg, class_id=18)])
        with self.client() as c, patch.dict(os.environ, DATABASE_URL=""):
            self.assertEqual(c.post(path, json=body).status_code, 401)
            self.account(c)
            result = c.post(path, json=body).json()
            self.assertTrue(result["needs_confirmation"])
            first, second = result["suggestions"]
            self.assertEqual((first["name"], first["boxes"], first["top_confidence"]),
                             ("Trứng", 2, 0.91))
            self.assertIsNone(first["amount"])
            self.assertEqual(first["unit_hint"], "quả")
            self.assertEqual(second["name"], "Đậu cô ve")
            self.assertEqual(second["validation_images"], 86)
            self.assertEqual(second["validation_ap50_percent"], 3.25)
            self.assertEqual(c.get("/api/inventory").json(), [])
            self.assertEqual(c.post(path, json=dict(body, detections=[])).json()["suggestions"], [])
            self.assertEqual(c.post(path, json=dict(body, model_sha256="0"*64)).status_code, 409)
            for bad in (dict(egg, class_id=30), dict(egg, confidence=1.1), dict(egg, amount=3)):
                self.assertEqual(c.post(path, json=dict(body, detections=[bad])).status_code, 422)
            self.add(c, dict(name=first["name"], unit=first["unit_hint"], amount=6))
            self.assertEqual(c.get("/api/inventory").json()[0]["amount"], 6)


    def test_photo(self):
        from app import photos
        from io import BytesIO
        from PIL import Image
        from unittest.mock import MagicMock

        buf = BytesIO()
        Image.new("RGB", (20, 20)).save(buf, format="JPEG")
        path = "/api/detections/photo"
        with self.client() as c, patch.dict(os.environ, DATABASE_URL="", KITCHEN_WEIGHTS="missing.pt"):
            self.account(c)

            def send(body):
                return c.post(path, content=body, headers={"Content-Type": "image/jpeg"})

            self.assertEqual(send(b"x").status_code, 422)
            self.assertEqual(send(b"x" * (photos.LIMIT+1)).status_code, 413)
            self.assertEqual(send(buf.getvalue()).status_code, 503)
            model = MagicMock()
            boxes = model.predict.return_value[0].boxes
            boxes.cls.tolist.return_value = [0.]
            boxes.conf.tolist.return_value = [0.8]
            with patch.object(photos, "load_model", return_value=model):
                result = send(buf.getvalue())
            self.assertEqual(result.json()["suggestions"][0]["name"], "Trứng")
            self.assertIsNone(model.predictor)
            self.assertEqual(c.get("/api/inventory").json(), [])

    def test_favorites(self):
        path = "/api/favorites"
        with self.client() as c, patch.dict(os.environ, DATABASE_URL=""):
            self.account(c)
            dish = main.recipes()[0]["name"]
            for _ in range(2):
                self.assertEqual(c.put(path, json=dict(dish=dish, favorite=True)).status_code, 200)
            self.assertEqual(c.get(path).json(), [dish])
            c.post("/api/auth/logout")
            self.account(c, "minh")
            self.assertEqual(c.get(path).json(), [])
            c.post("/api/auth/logout")
            self.account(c, action="login")
            c.put(path, json=dict(dish=dish, favorite=False))
            self.assertEqual(c.get(path).json(), [])


    def test_import_lots(self):
        with self.client() as c:
            self.account(c)
            url = "/api/inventory/import"
            body = dict(request_id=str(uuid4()), items=[self.egg, dict(self.egg, amount=0)])
            self.assertEqual(c.post(url, json=body).status_code, 422)
            self.assertEqual(c.get("/api/inventory").json(), [])
            body["items"][1]["amount"] = 2
            for _ in range(2):
                self.assertEqual(c.post(url, json=body).json(), {"count": 2})
            body["items"].pop()
            self.assertEqual(c.post(url, json=body).status_code, 409)
            self.assertEqual(len(c.get("/api/inventory").json()), 2)
            c.post("/api/auth/logout")
            self.account(c, "minh")
            self.assertEqual(c.post(url, json=body).json(), {"count": 1})


class PlannerTests(unittest.TestCase):
    def solve(self, recipes, lots=(), **params):
        from datetime import date
        from app.planning import PlanRequest, plan
        return plan(PlanRequest(**params), recipes, lots, date(2027, 1, 1))

    def dish(self, item, amount=2):
        return dict(name=item, items=[item], amounts=[amount], servings=2, time=15)

    def test_shared_stock_and_exact_budget(self):
        from fastapi import HTTPException
        lots = [dict(id=1, name="Trứng", unit="quả", amount=3, expiry=None)]
        args = [self.dish("Trứng", 3)], lots
        result = self.solve(*args, max_repeats=3, budget=18000)
        self.assertEqual([m["items"][0]["buy"] for m in result["meals"]], [0, 3, 3])
        self.assertEqual(result["shopping"], [dict(name="Trứng", unit="quả", amount=6, cost=18000)])
        self.assertEqual(lots[0]["amount"], 3)
        with self.assertRaises(HTTPException) as exc:
            self.solve(*args, max_repeats=3, budget=17999)
        self.assertEqual(exc.exception.status_code, 409)

    def test_expiry_changes_order(self):
        from datetime import date
        egg = dict(name="Trứng", unit="quả", amount=1)
        lots = [dict(egg, id=1, expiry=None), dict(egg, id=2, expiry=date(2027, 1, 1)),
                dict(egg, id=3, expiry=date(2026, 12, 31)), dict(egg, id=4, expiry=None, unit="g")]
        result = self.solve([self.dish(n) for n in ("Tỏi", "Trứng", "Gừng")], lots, budget=250)
        first = result["meals"][0]
        self.assertEqual(first["dish"], "Trứng")
        self.assertEqual([l["lot_id"] for l in first["items"][0]["lots"]], [2, 1])
        self.assertEqual(result["ignored_lot_ids"], [3, 4])

    def test_unpriced_and_filters(self):
        from fastapi import HTTPException
        rice = self.dish("Cơm")
        result = self.solve([rice], days=1)
        self.assertIsNone(result["estimated_vnd"])
        self.assertIsNone(result["shopping"][0]["cost"])
        for params in (dict(days=1, budget=99999), dict(days=1, max_minutes=14), dict(days=3)):
            with self.assertRaises(HTTPException) as exc:
                self.solve([rice], **params)
            self.assertEqual(exc.exception.status_code, 409)
        result = self.solve([self.dish("Thịt lợn"), self.dish("Trứng", 3)],
                            days=1, people=1, avoid=[" THỊT HEO "])
        self.assertEqual(result["estimated_vnd"], 6000)

    def test_personalization_only_breaks_ties(self):
        from app.planning import PlanRequest, plan
        from datetime import date
        first = self.dish("Trứng")
        second = dict(first, name="Trứng hấp")
        request = PlanRequest(days=1, personalize=True)
        for amount, expected in [(2, "Trứng hấp"), (3, "Trứng")]:
            second["amounts"] = [amount]
            result = plan(request, [first, second], [], date.today(), ["Trứng hấp"])
            self.assertEqual(result["meals"][0]["dish"], expected)

    def test_expiry_breaks_cost_ties_before_favorites(self):
        from datetime import date
        from app.planning import PlanRequest, plan
        today = date(2027, 1, 1)
        lots = [dict(id=1, name="Trứng", amount=2, unit="quả", expiry=today),
                dict(id=2, name="Tỏi", amount=5, unit="g", expiry=None)]
        dishes = [self.dish("Tỏi"), self.dish("Trứng")]
        req = PlanRequest(days=1, personalize=True, budget=0)
        default = plan(req, dishes, lots, today, ["Tỏi"])
        self.assertEqual(default["meals"][0]["dish"], "Tỏi")
        self.assertEqual(default["expiring_unused"][0]["remaining"], 2)
        req.prioritize_expiry = True
        result = plan(req, dishes, lots, today, ["Tỏi"])
        self.assertEqual(result["meals"][0]["dish"], "Trứng")
        self.assertEqual(result["expiring_unused"], [])
        self.assertEqual(lots[0]["amount"], 2)

    def test_expiry_never_overrides_cost_or_avoid(self):
        from datetime import date
        lots = [dict(id=1, name="Trứng", amount=1, unit="quả", expiry=date(2027,1,1))]
        for avoid in ([], ["Trứng"]):
            result = self.solve([self.dish("Tỏi"), self.dish("Trứng")], lots,
                                days=1, prioritize_expiry=True, avoid=avoid)
            self.assertEqual(result["estimated_vnd"], 140)
            self.assertEqual(result["expiring_unused"][0]["lot_id"], 1)

    def test_unused_lots_follow_deadlines_and_units(self):
        from datetime import date
        lots = [dict(id=i, name="Tỏi", amount=3, unit="ml" if i == 4 else "g",
                     expiry=date(2027,1,day)) for i,day in enumerate([3,1,4,2,1])]
        result = self.solve([self.dish("Tỏi")], lots, max_repeats=3, prioritize_expiry=True)
        self.assertEqual([(x["lot_id"], x["remaining"]) for x in result["expiring_unused"]],
                         [(1,1),(3,1),(0,1)])
        self.assertEqual(result["ignored_lot_ids"], [4])

    def test_multiple_deadlines_require_early_use(self):
        from datetime import date
        lots = [dict(id=i, name="Tỏi", amount=2, unit="g", expiry=date(2027,1,i))
                for i in (1,3)]
        lots.append(dict(id=4, name="Gừng", amount=2, unit="g", expiry=None))
        dishes = [self.dish("Tỏi"), dict(self.dish("Tỏi"), name="Tỏi nướng"), self.dish("Gừng")]
        result = self.solve(dishes, lots, budget=0, prioritize_expiry=True)
        self.assertEqual(result["meals"][0]["items"][0]["lots"][0]["lot_id"], 1)
        self.assertEqual(result["expiring_unused"], [])

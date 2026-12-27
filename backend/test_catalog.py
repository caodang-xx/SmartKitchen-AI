import os
import unittest
from datetime import date
from unittest.mock import patch

from app.main import recipes
from app.planning import PRICE, PlanRequest, plan


@patch.dict(os.environ, DATABASE_URL="")
class CatalogTest(unittest.TestCase):
    def test_data(self):
        data = recipes()
        self.assertGreaterEqual(len(data), 100)
        self.assertEqual(len({d['name'] for d in data}), len(data))
        for dish in data:
            self.assertEqual(dish['servings'], 2)
            self.assertEqual(len(set(dish['items'])), len(dish['items']))
            for item, amount in zip(dish['items'], dish['amounts'], strict=True):
                self.assertGreater(amount, 0)
                self.assertTrue(item in PRICE or item == 'Cơm', item)
            meal = plan(PlanRequest(days=1, people=4), [dish], [], date.today())['meals'][0]
            expected = dict(zip(dish['items'], dish['amounts']))
            for item in meal['items']:
                self.assertEqual(item['amount'], 2 * expected[item['name']])

    def test_week(self):
        avoid = ['Thịt lợn', 'Thịt gà', 'Thịt bò', 'Cá', 'Tôm', 'Trứng']
        req = PlanRequest(days=7, avoid=avoid, max_minutes=30, budget=250000)
        result = plan(req, recipes(), [], date.today())
        self.assertEqual(len({m['dish'] for m in result['meals']}), 7)
        self.assertLessEqual(result['estimated_vnd'], req.budget)
        for meal in result['meals']:
            self.assertLessEqual(meal['minutes'], 30)
            self.assertFalse(set(avoid).intersection(i['name'] for i in meal['items']))

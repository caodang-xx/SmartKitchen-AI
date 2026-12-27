"""One dish per day, with shared stock and a single shopping trip."""
from collections import Counter, defaultdict
from datetime import date, timedelta
from typing import Annotated

from fastapi import HTTPException
from ortools.sat.python import cp_model
from pydantic import BaseModel, ConfigDict, Field, field_validator

from .inventory import canonical_name

PRICE = {
    "Cá": 100, "Sả": 35, "Dứa": 25, "Giá đỗ": 22, "Bún": 18, "Dưa chuột": 22,
    "Bầu": 18, "Mướp đắng": 32, "Củ cải": 20, "Cà tím": 24, "Chanh": 40, "Đậu cô ve": 35, "Thịt bò": 250, "Hành tây": 30, "Bông cải xanh": 55, "Súp lơ trắng": 40, "Khoai tây": 27,
    "Trứng": 3000, "Cà chua": 20, "Thịt lợn": 120, "Thịt gà": 90, "Tôm": 180,
    "Hành lá": 40, "Đậu phụ": 35, "Tỏi": 70, "Cà rốt": 25, "Bắp cải": 16,
    "Cải xanh": 25, "Rau muống": 24, "Bí đỏ": 18, "Gừng": 55, "Nấm": 85,
}


class PlanRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, str_strip_whitespace=True)
    days: int = 3
    personalize: bool = False
    prioritize_expiry: bool = False
    people: int = Field(default=2, ge=1, le=20)
    budget: int | None = Field(default=None, ge=0, le=100_000_000)
    max_minutes: int = Field(default=60, ge=1, le=240)
    max_repeats: int = Field(default=1, ge=1, le=7)
    avoid: list[Annotated[str, Field(min_length=1, max_length=60)]] = Field(
        default_factory=list, max_length=100)

    @field_validator("days")
    @classmethod
    def duration(cls, value):
        if value not in (1, 3, 7):
            raise ValueError("Chọn 1, 3 hoặc 7 ngày.")
        return value


def unit(name):
    return "quả" if name == "Trứng" else "g"


def plan(req, recipes, lots, today, liked=()):
    avoid = {canonical_name(n) for n in req.avoid}
    dishes = [r for r in recipes if r["time"] <= req.max_minutes
              and avoid.isdisjoint(r["items"])]
    if len(dishes) * req.max_repeats < req.days:
        raise HTTPException(409, "Không đủ món. Thử tăng thời gian nấu hoặc số lần lặp.")
    needs = []
    for dish in dishes:
        size = dish["servings"]
        needs.append({n: (q * req.people + size - 1) // size
                      for n, q in zip(dish["items"], dish["amounts"], strict=True)})
    stock = defaultdict(list)
    ignored = []
    for lot in lots:
        expiry = lot["expiry"] or date.max
        if expiry < today or lot["unit"] != unit(lot["name"]):
            ignored.append(lot["id"])
        else:
            stock[lot["name"]].append([expiry, lot["id"], lot["amount"]])
    for batches in stock.values():
        batches.sort()

    model = cp_model.CpModel()
    dates = [today + timedelta(days=d) for d in range(req.days)]
    picks = [[model.new_bool_var(f"d{d}_{i}") for i in range(len(dishes))]
             for d in range(req.days)]
    for row in picks:
        model.add_exactly_one(row)
    for column in zip(*picks):
        model.add(sum(column) <= req.max_repeats)

    costs, unknown, rescued = [], [], []
    for name in sorted(set().union(*needs)):
        amounts = [r.get(name, 0) for r in needs]
        demand = [sum(x*q for x, q in zip(row, amounts)) for row in picks]
        buy = model.new_int_var(0, max(amounts)*req.days, name)
        # Every suffix must be covered by purchases and stock still valid at its start.
        deficits = [sum(demand[d:]) - sum(q for exp, _, q in stock[name] if exp >= day)
                    for d, day in enumerate(dates)]
        model.add_max_equality(buy, [0, *deficits])
        if req.prioritize_expiry:
            deadlines = sorted({exp for exp, _, _ in stock[name] if exp <= dates[-1]})
            if deadlines:
                # FEFO finishes all expiring lots iff every deadline is met.
                saved = model.new_bool_var("saved_" + name)
                for deadline in deadlines:
                    due = sum(q for exp, _, q in stock[name] if exp <= deadline)
                    through = (deadline - today).days + 1
                    model.add(sum(demand[:through]) >= due).only_enforce_if(saved)
                rescued.append(saved)
        if name in PRICE:
            costs.append(buy * PRICE[name])
        elif req.budget is not None:
            model.add(buy == 0)
        else:
            missing = model.new_bool_var("missing_" + name)
            model.add(buy == 0).only_enforce_if(~missing)
            model.add(buy >= 1).only_enforce_if(missing)
            unknown.append(missing)
    if req.budget is not None:
        model.add(sum(costs) <= req.budget)
    bound = req.days * max(sum(PRICE.get(n, 0)*q for n, q in r.items()) for r in needs)
    # Favorites break ties only, never increasing the grocery bill.
    preferred = sum(x for row in picks for x, dish in zip(row, dishes)
                    if req.personalize and dish["name"] in liked)
    expense = sum(unknown)*(bound + 1) + sum(costs)
    model.minimize((expense*(len(rescued) + 1) - sum(rescued))*(req.days + 1) - preferred)
    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 2
    solver.parameters.num_search_workers = 1
    status = solver.solve(model)
    if status == cp_model.INFEASIBLE:
        raise HTTPException(409, "Không đủ ngân sách hoặc có nguyên liệu thiếu giá.")
    if status not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        raise HTTPException(503, "Chưa tìm được phương án trong thời gian cho phép.")

    meals, cart = [], Counter()
    for day, row in zip(dates, picks):
        i = next(i for i, x in enumerate(row) if solver.value(x))
        items = []
        for name, amount in needs[i].items():
            left, used = amount, []
            for batch in stock[name]:
                if batch[0] < day or not batch[2]:
                    continue
                take = min(left, batch[2])
                used.append(dict(lot_id=batch[1], amount=take))
                batch[2] -= take
                left -= take
                if not left:
                    break
            if left:
                cart[name] += left
            items.append(dict(name=name, unit=unit(name), amount=amount, buy=left, lots=used))
        meals.append(dict(date=day, dish=dishes[i]["name"], minutes=dishes[i]["time"], items=items))
    shopping = [dict(name=n, unit=unit(n), amount=q, cost=PRICE[n]*q if n in PRICE else None)
                for n, q in sorted(cart.items())]
    total = sum(PRICE[n]*q for n, q in cart.items()) if cart.keys() <= PRICE.keys() else None
    expiring = [
        dict(lot_id=lot_id, name=name, unit=unit(name), remaining=qty, expiry=expiry)
        for name, batches in stock.items()
        for expiry, lot_id, qty in batches if qty and expiry <= dates[-1]
    ]
    expiring.sort(key=lambda item: (item["expiry"], item["lot_id"]))
    return dict(meals=meals, shopping=shopping, expiring_unused=expiring,
                estimated_vnd=total, ignored_lot_ids=ignored,
                optimal=status == cp_model.OPTIMAL, price_source="sample")

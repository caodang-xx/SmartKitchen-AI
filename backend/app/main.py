from .review import Review, suggestions
from datetime import datetime
from fastapi import Depends
from . import inventory as inv
from .cooking import VIETNAM
from .planning import PlanRequest, plan
import json
import os
from pathlib import Path
from fastapi import FastAPI

from contextlib import asynccontextmanager
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from .inventory import router, schema, engine
from .cooking import router as cooking_router


@asynccontextmanager
async def lifespan(app):
    schema.create_all(engine)
    yield
    engine.dispose()


app = FastAPI(title="SmartKitchen", version="0.4.0", lifespan=lifespan)
app.include_router(router)
app.include_router(cooking_router)


@app.exception_handler(RequestValidationError)
async def invalid_input(request, exc):
    return JSONResponse(status_code=422, content={"detail": "Kiểm tra lại các trường đã nhập."})


@app.get("/api/health")
def health():
    return {"status":"ok","service":"smartkitchen"}


@app.get("/api/recipes")
def recipes():
    url = os.getenv("DATABASE_URL")
    if not url:
        source = Path(__file__).resolve().parents[2]/"frontend/src/dishes.json"
        return json.loads(source.read_text(encoding="utf8"))
    import psycopg
    from psycopg.rows import dict_row
    with psycopg.connect(url, row_factory=dict_row, connect_timeout=5) as db:
        return db.execute("""
            SELECT r.name, r.minutes AS time, r.servings, r.steps,
                   array_agg(i.ingredient ORDER BY i.position) AS items,
                   array_agg(i.amount ORDER BY i.position) AS amounts
            FROM recipes r JOIN recipe_items i ON r.name=i.recipe
            GROUP BY r.name ORDER BY r.name
        """).fetchall()


@app.post("/api/meal-plans", dependencies=[Depends(inv.protect)])
def meal_plans(data: PlanRequest, user=Depends(inv.identify)):
    return plan(data, recipes(), inv.inventory(user), datetime.now(VIETNAM).date())


@app.post("/api/detections/review", dependencies=[Depends(inv.protect)])
def review_detections(data: Review, user=Depends(inv.identify)):
    return suggestions(data, recipes())

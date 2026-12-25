import json
import os
from pathlib import Path
from fastapi import FastAPI

app = FastAPI(title="SmartKitchen", version="0.3.0")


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

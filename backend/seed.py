"""Apply the initial schema and synchronize sample recipes in one transaction."""
import json
import os
from pathlib import Path
import psycopg

root = Path(__file__).resolve().parent
data = json.loads((root.parent/'frontend/src/dishes.json').read_text(encoding='utf8'))
aliases = {'Thịt heo':'Thịt lợn','Hành hoa':'Hành lá','Đậu hũ':'Đậu phụ'}
aliases.update({'Khổ qua': 'Mướp đắng', 'Đậu que': 'Đậu cô ve', 'Súp lơ xanh': 'Bông cải xanh', 'Bông cải trắng': 'Súp lơ trắng'})
aliases.update({'Thơm': 'Dứa', 'Khóm': 'Dứa', 'Dưa leo': 'Dưa chuột', 'Giá sống': 'Giá đỗ', 'Bún tươi': 'Bún'})
with psycopg.connect(os.environ['DATABASE_URL']) as db:
    db.execute((root/'schema.sql').read_text())
    for d in data:
        db.execute("""INSERT INTO recipes VALUES (%s,%s,%s,%s)
            ON CONFLICT(name) DO UPDATE SET minutes=excluded.minutes,
            servings=excluded.servings, steps=excluded.steps""",
            (d['name'],d['time'],d['servings'],d['steps']))
        db.execute('DELETE FROM recipe_items WHERE recipe=%s',(d['name'],))
        for pos,(item,amount) in enumerate(zip(d['items'],d['amounts'],strict=True)):
            db.execute('INSERT INTO ingredients VALUES (%s,%s) ON CONFLICT DO NOTHING',
                       (item,'quả' if item=='Trứng' else 'g'))
            db.execute('INSERT INTO recipe_items VALUES (%s,%s,%s,%s)',
                       (d['name'],item,pos,amount))
    for alias,name in aliases.items():
        db.execute('INSERT INTO aliases VALUES (%s,%s) ON CONFLICT(alias) DO UPDATE SET ingredient=excluded.ingredient',(alias,name))

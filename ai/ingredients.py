"""Stable detector IDs. V1 remains the default for the sample and local editor."""
from dataset import CLASSES

BASE = "egg tomato carrot potato onion garlic cucumber cabbage corn lemon".split()
EXTRA = {
    "beef": "Thịt bò", "salmon": "Cá hồi", "tuna": "Cá ngừ", "shrimp": "Tôm",
    "oyster": "Hàu", "eggplant": "Cà tím", "bell pepper": "Ớt chuông",
    "chilli": "Ớt", "green beans": "Đậu cô ve", "mushroom": "Nấm",
    "broccoli": "Bông cải xanh", "cauliflower": "Súp lơ trắng", "ginger": "Gừng",
    "apple": "Táo", "milk": "Sữa", "bread": "Bánh mì", "cheese": "Phô mai",
    "noodle": "Mì sợi", "strawberry": "Dâu tây", "yogurt": "Sữa chua",
}
EXPANDED = CLASSES + list(EXTRA.values())
ALIASES = {"brinjal": "eggplant", "capsicum": "bell pepper", "green chilly": "chilli",
           "stawberry": "strawberry", "green pepper": "bell pepper", "jalepeno": "chilli",
           "cheddar cheese": "cheese", "brie cheese": "cheese", "mozarella cheese": "cheese",
           "parmesan cheese": "cheese", "stilton cheese": "cheese"}


def zip_ids(expanded=False):
    ids = {name: i for i, name in enumerate(BASE)}
    if expanded:
        ids.update({name: i for i, name in enumerate(EXTRA, len(BASE))})
        ids.update({source: ids[target] for source, target in ALIASES.items()})
    return ids


def video_ids(expanded=False):
    ids = {3: 7, 5: 2, 8: 6, 14: 9, 15: 3, 20: 1}
    if expanded:
        names = zip_ids(True)
        ids.update({4: names["capsicum"], 6: names["cauliflower"],
                    9: names["eggplant"], 12: names["chilli"]})
    return ids

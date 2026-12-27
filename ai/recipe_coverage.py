"""Count catalog labels, never infer actual accuracy from label coverage."""
from collections import Counter
from itertools import combinations
from dataset import ROOT, read
from compare_scan import MAP, V3


def coverage(recipes, names):
    ingredients = Counter(n for r in recipes for n in set(r["items"]))
    return {
        "supported": len(names & ingredients.keys()),
        "occurrences": sum(ingredients[n] for n in names),
        "complete": sum(set(r["items"]) <= names for r in recipes),
        "missing": dict(sorted(((n, k) for n,k in ingredients.items() if n not in names),
                               key=lambda x: (-x[1], x[0]))),
    }


def shortlist(recipes, names, size=3):
    """Maximize newly complete recipes, then occurrences, for a fixed labeling budget."""
    missing = sorted(coverage(recipes,names)["missing"])
    gaps = [set(r["items"])-names for r in recipes]
    options = []
    for combo in combinations(missing, min(size,len(missing))):
        gain = sum(bool(g) and g <= set(combo) for g in gaps)
        instances = sum(len(g.intersection(combo)) for g in gaps)
        options.append((gain, instances, combo))
    return max(options)


def main():
    dishes = read(ROOT.parent/"frontend/src/dishes.json")
    v5 = set(read(ROOT/"v4-report.json")["train"]["per_class"])
    if len(set(r["name"] for r in dishes)) != len(dishes):
        raise ValueError("Duplicate dish")
    gain, instances, labels = shortlist(dishes,v5)
    print("Món",len(dishes),"· lượt nguyên liệu",sum(len(d["items"]) for d in dishes))
    for name,classes in [("v3",set(V3)),("YOLO11m",set(MAP.values())),("v5A",v5),
                         ("v5A + 3 nhãn",v5.union(labels))]:
        print(name,coverage(dishes,classes))
    print(labels,gain,instances)


if __name__ == "__main__":
    main()

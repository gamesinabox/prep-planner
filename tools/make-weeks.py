"""Writes weeks 3 to 10 of the two-cook plan. Week 3 starts on Tuesday 29 Dec 2026 (cooks Tue and Fri);
weeks 4 to 10 (Sundays 3 Jan to 14 Feb 2027) cook on Sunday and Wednesday.
Run from the repo root: python3 tools/make-weeks.py. It overwrites those week files."""
import json, math
from datetime import date, timedelta

FIRST, FIRST_NO, COUNT = date(2027, 1, 3), 4, 7
BOWL = "Beef rice bowl"
PAP = "Garlic paprika chicken, crispy potatoes, salad"
BBQ = "BBQ pulled chicken, jacket potato, slaw"

# What is left after week 3: rice 1000-360 g, no eggs, mayo 535-80 g, BBQ sauce 560-60 g, 24-5 Zooper Doopers
stock = {"rice": 640, "eggs": 0, "mayo": 455, "bbq": 500, "zd": 19}

def buy(key, need, pack):
    """Buy only the shortfall, in whole packs. Returns packs bought and what was already there."""
    had = stock[key]
    n = max(0, math.ceil((need - had) / pack))
    stock[key] = had + n * pack - need
    return n, had

def week(i, dry=False):
    global stock
    saved = dict(stock)
    start = FIRST + timedelta(days=7 * i)
    shop, total = [], 0.0

    def add(item, qty, price, note=None, store="Aldi"):
        nonlocal total
        p = f"About ${price:.2f}"
        shop.append({"store": store, "item": item, "qty": qty, "note": f"{p}. {note}" if note else p})
        if store == "Aldi":
            total += price

    add("Extra lean beef mince", "2 x 500 g", 17.98, "Freeze one pack for Wednesday")
    add("Chicken breast fillets, value pack", "about 1.4 kg", 15.17, "Freeze half for Wednesday")
    add("Yoguri plain strained yoghurt", "2 x 900 g", 12.98, "The high-protein one. Snacks and creamy sauce")
    n, had = buy("eggs", 21, 12)
    add("Barn laid eggs, 700 g", f"{n} dozen", 5.19 * n, "21 used" + (f". {had} left from last week: use them first" if had else ""))
    add("Wholemeal bread, 750 g", "1 loaf", 3.69)
    n, had = buy("rice", 630, 1000)
    if n:
        add("Sushi rice", "1 kg bag", 3.49, "630 g used" + (f". {had} g left from last week: use it first" if had else ""))
    rice_left = had if not n else None
    add("Teriyaki stir fry sauce, 275 g", "1 jar", 3.99, "Use the opened half jar first. None there? Per 500 g of mince: 3 tbsp soy sauce, 1½ tbsp honey, 1 tsp garlic powder")
    add("Brushed potatoes", "2 kg bag", 5.99)
    add("Avocados", "2", 5.98)
    add("Cucumbers", "2", 1.98)
    add("Carrots", "1 kg bag", 0.99)
    add("Cabbage", "half", 3.49, "For Wednesday's slaw")
    add("Iceberg blend salad mix, 300 g", "1 bag", 2.49)
    add("Bananas", "7", 4.19)
    add("Mandarins", "1 kg", 3.99)
    kiwi = i % 2 == 1
    if kiwi:
        add("Green kiwifruit", "8 pack", 7.99, "Apples next week")
    else:
        add("Apples", "1 kg", 6.99, "Kiwis next week")
    if buy("mayo", 100, 535)[0]:
        add("Light squeeze mayonnaise, 535 g", "1", 2.89, "Lasts about 5 weeks")
    if buy("bbq", 90, 560)[0]:
        add("BBQ sauce, 500 ml", "1", 1.75, "Lasts about 6 weeks")
    if buy("zd", 7, 24)[0]:
        add("Zooper Doopers", "24 pack", 5.49, "One a day lasts about 3 weeks", "Treats (optional)")
    add("Pepsi Max", "2 L bottle", 3.79, None, "Treats (optional)")

    notes = [f"About ${total:.0f} at Aldi, not counting treats."]
    if i == 0:
        notes.insert(0, "Two cooks from here: Sunday and Wednesday.")
        notes.append("Any frozen mince, 230 g of frozen chicken and white rice still left are spares.")
    if rice_left:
        notes.append(f"{rice_left} g of sushi rice left, so buy none.")
    notes.append("Eat rice bowls within 2 days of cooking and chicken dinners within 3. The third rice bowl from each cook is frozen.")

    if dry:                       # only borrowing the recipe text: leave the stock alone
        stock = saved
    fruit = "1 kiwi" if kiwi else "1 apple (or a leftover kiwi)" if i == 0 else "1 apple"
    return {
        "weekStart": start.isoformat(),
        "title": f"Week {FIRST_NO + i}",
        "notes": " ".join(notes),
        "meals": {
            "sun": {"lunch": BOWL + ", fresh", "dinner": "At your girlfriend's"},
            "mon": {"lunch": BOWL, "dinner": PAP},
            "tue": {"lunch": BOWL, "dinner": PAP},
            "wed": {"lunch": BOWL + " (thawed)", "dinner": PAP},
            "thu": {"lunch": BOWL, "dinner": BBQ},
            "fri": {"lunch": BOWL, "dinner": BBQ},
            "sat": {"lunch": BOWL + " (thawed)", "dinner": BBQ},
        },
        "daily": [
            f"Breakfast: 3 eggs, 2 slices of wholemeal toast, {fruit}",
            "Snacks: 200 g yoghurt, 1 banana, 1 mandarin",
            "About 2,150 cal and 155 g protein a day, before treats.",
        ],
        "treats": [
            "Keep treats to about 150 cal a day.",
            "Zooper Dooper: about 43 cal. No Sugar ones: about 14 cal.",
            "Pepsi Max: basically zero. One or two cans' worth a day, not late at night.",
            "Banana ice cream: freeze your daily banana, then blend it with some of your yoghurt. Nothing extra.",
            "Two squares of dark chocolate: about 100 cal.",
        ],
        "reheat": [
            "Beef and rice: splash of water, cover, microwave 2 to 3 minutes until steaming. Reheat once only.",
            "Then top the bowl with ¼ avocado, cucumber, carrot and 1 tbsp creamy sauce.",
            "Chicken: cover and microwave on medium until steaming, so it stays juicy.",
            "Potatoes: air fry at 180°C for 6 to 8 minutes to crisp them again.",
            "Add salad or slaw and 1 tbsp creamy sauce to the chicken dinners.",
        ],
        "shop": shop,
        "pantry": ["Cooking oil", "Salt", "Garlic powder", "Sweet paprika (not hot)", "Milk for coffee"],
        "reminders": [
            {"day": "tue", "text": "Move the frozen chicken (690 g), mince (500 g) and Wednesday's beef bowl to the fridge in the evening."},
            {"day": "fri", "text": "Move Saturday's frozen beef bowl to the fridge in the evening."},
        ],
        "cook": {
            "sun": {
                "title": "Batch 1",
                "makes": "4 beef rice bowls and 3 garlic paprika chicken dinners",
                "feeds": "Sun to Wed lunch, Mon to Wed dinner",
                "minutes": 75,
                "before": [
                    "Freeze one 500 g pack of mince for Wednesday.",
                    "Freeze half the chicken (about 690 g) for Wednesday, laid flat in a bag so it thaws faster.",
                ],
                "need": [
                    "Chicken breast 690 g", "Beef mince 500 g", "Potatoes 1 kg", "Dry sushi rice 360 g",
                    "Teriyaki sauce, half the jar", "Yoghurt 200 g", "Light mayo 5 tbsp", "Oil 2 tbsp",
                    "Sweet paprika 2 tsp", "Garlic powder 1 tsp, plus a pinch", "Salt",
                    "To top today's bowl: ¼ avocado, cucumber, carrot",
                ],
                "steps": [
                    "Potatoes: oven to 200°C fan. Cut 1 kg into 2.5 cm chunks, toss in 2 tbsp oil and salt, and roast 35 to 40 minutes until golden.",
                    "Rice: rinse 360 g sushi rice until the water runs mostly clear. Cook in the rice cooker, then rest 10 minutes.",
                    "Chicken: slice 690 g into even, thinner fillets. Coat with 2 tsp paprika, 1 tsp garlic powder and salt. Bake in a dish covered with foil for 20 to 25 minutes, to 75°C in the thickest part.",
                    "Mince: cook 500 g over medium heat for 8 minutes, breaking it up. Drain, add half the teriyaki jar and simmer 2 to 3 minutes.",
                    "Creamy sauce: stir 200 g yoghurt with 5 tbsp light mayo and a pinch of garlic powder and salt. This covers the whole week.",
                ],
                "after": [
                    "Portion 4 beef and rice bowls: eat one now, 2 in the fridge (Mon, Tue), 1 in the freezer (Wed).",
                    "Portion 3 chicken and potato dinners into the fridge (Mon, Tue, Wed).",
                    "Use shallow containers, and get the rice into the fridge or freezer within an hour.",
                ],
            },
            "wed": {
                "title": "Batch 2",
                "makes": "3 beef rice bowls and 3 BBQ chicken dinners",
                "feeds": "Thu to Sat lunch, Thu to Sat dinner",
                "minutes": 50,
                "before": ["Tuesday night: move the frozen chicken and mince to the fridge. Cook both today."],
                "need": [
                    "Chicken breast 690 g (thawed)", "Beef mince 500 g (thawed)", "Potatoes 1 kg", "Dry sushi rice 270 g",
                    "Teriyaki sauce, the other half", "BBQ sauce 5 tbsp", "Cabbage, half", "Carrots 3",
                ],
                "steps": [
                    "Rice: rinse 270 g sushi rice until the water runs mostly clear. Cook in the rice cooker, then rest 10 minutes.",
                    "Chicken: cover 690 g with cold water, bring to a gentle simmer and cook 12 to 15 minutes, to 75°C in the thickest part. Shred and stir through 5 tbsp BBQ sauce.",
                    "Potatoes: prick 1 kg, microwave 8 to 10 minutes until nearly soft, then air fry at 190°C for 10 to 12 minutes.",
                    "Mince: cook 500 g over medium heat for 8 minutes, breaking it up. Drain, add the rest of the teriyaki and simmer 2 to 3 minutes.",
                    "Slaw: shred the cabbage and grate 3 carrots. Keep it undressed and add creamy sauce when you eat.",
                ],
                "after": [
                    "Portion 3 beef and rice bowls: 2 in the fridge (Thu, Fri), 1 in the freezer (Sat).",
                    "Portion 3 BBQ chicken and potato dinners into the fridge (Thu, Fri, Sat). Keep the slaw separate.",
                    "Use shallow containers, and get the rice into the fridge or freezer within an hour.",
                ],
            },
        },
    }

def first_week():
    """Week 3, starting Tuesday night: one full batch on Tuesday, a quick BBQ chicken cook on Friday."""
    w = week(0, dry=True)
    sun, wed = w["cook"]["sun"], w["cook"]["wed"]
    A = lambda item, qty, price, note="": {"store": "Aldi", "item": item, "qty": qty, "note": f"About ${price:.2f}" + (f". {note}" if note else "")}
    items = [
        ("Extra lean beef mince", "1 x 500 g", 8.99),
        ("Chicken breast fillets, value pack", "about 1.4 kg", 15.17, "690 g tonight, freeze 460 g for Friday and the rest as a spare"),
        ("Yoguri plain strained yoghurt", "1 x 900 g", 6.49, "The high-protein one. Snacks and creamy sauce"),
        ("Barn laid eggs, 700 g", "1 dozen", 5.19, "Breakfasts Wed to Sat"),
        ("Wholemeal bread, 750 g", "1 loaf", 3.69, "Freeze what you don't use"),
        ("Sushi rice", "1 kg bag", 3.49, "360 g used, the rest is for next week"),
        ("Teriyaki stir fry sauce, 275 g", "1 jar", 3.99, "Half used. None there? 3 tbsp soy sauce, 1½ tbsp honey, 1 tsp garlic powder"),
        ("Brushed potatoes", "2 kg bag", 5.99),
        ("Avocado", "1", 2.99),
        ("Cucumbers", "2", 1.98),
        ("Carrots", "1 kg bag", 0.99),
        ("Cabbage", "half", 3.49, "For Friday's slaw"),
        ("Iceberg blend salad mix, 300 g", "1 bag", 2.49),
        ("Bananas", "4", 2.40),
        ("Mandarins", "1 kg", 3.99),
        ("Green kiwifruit", "8 pack", 7.99),
        ("Light squeeze mayonnaise, 535 g", "1", 2.89, "Lasts about 5 weeks"),
        ("BBQ sauce, 500 ml", "1", 1.75, "Lasts about 6 weeks"),
    ]
    shop = [A(*x) for x in items]
    treats = "Treats (optional)"
    shop += [{"store": treats, "item": "Zooper Doopers", "qty": "24 pack", "note": "About $5.49. One a day lasts about 3 weeks"},
             {"store": treats, "item": "Pepsi Max", "qty": "2 L bottle", "note": "About $3.79"}]
    daily = ["Breakfast from Wednesday: 3 eggs, 2 slices of wholemeal toast, 1 kiwi",
             "Snacks: 190 g yoghurt, 1 banana, 1 mandarin"] + w["daily"][2:]
    steps = list(sun["steps"])
    steps[-1] = "Creamy sauce: stir 140 g yoghurt with 4 tbsp light mayo and a pinch of garlic powder and salt. This lasts to Saturday."
    need = [n.replace("Yoghurt 200 g", "Yoghurt 140 g").replace("Light mayo 5 tbsp", "Light mayo 4 tbsp") for n in sun["need"] if not n.startswith("To top")]
    need.append("With tonight's dinner: salad mix, cucumber, carrot")
    return {
        "weekStart": "2026-12-27", "title": "Week 3", "shopDay": "tue", "rev": 2,
        "notes": f"The new plan starts Tuesday night: shop, then cook. A quick second cook on Friday sees you to Saturday. "
                 f"About ${sum(x[2] for x in items):.0f} at Aldi, not counting treats. Already have chicken, mince, eggs or fruit from the old plan? Use those first and buy less. "
                 "Eat rice bowls within 2 days of cooking and chicken dinners within 3.",
        "meals": {
            "tue": {"dinner": PAP + " (fresh)"},
            "wed": {"lunch": BOWL, "dinner": PAP},
            "thu": {"lunch": BOWL, "dinner": PAP},
            "fri": {"lunch": BOWL + " (thawed)", "dinner": BBQ + " (fresh)"},
            "sat": {"lunch": BOWL + " (thawed)", "dinner": BBQ},
        },
        "daily": daily, "treats": w["treats"], "reheat": w["reheat"], "shop": shop, "pantry": w["pantry"],
        "reminders": [
            {"day": "tue", "text": "New plan starts in the evening. Do the Aldi shop first, then the Tue cook (about 75 minutes)."},
            {"day": "thu", "text": "Move the 460 g bag of frozen chicken and Friday's beef bowl to the fridge in the evening."},
            {"day": "fri", "text": "Move Saturday's frozen beef bowl to the fridge in the evening."},
        ],
        "cook": {
            "tue": {
                "title": "Batch 1", "makes": sun["makes"], "feeds": "Wed to Sat lunch, Tue to Thu dinner", "minutes": 75,
                "before": ["Split the raw chicken: 690 g for tonight, 460 g in a flat freezer bag for Friday, and freeze the rest (about 230 g) as a spare."],
                "need": need, "steps": steps,
                "after": [
                    "Eat one chicken dinner now with salad. Put the other 2 in the fridge (Wed, Thu).",
                    "Portion 4 beef and rice bowls: 2 in the fridge (Wed, Thu), 2 in the freezer (Fri, Sat).",
                    "Use shallow containers, and get the rice into the fridge or freezer within an hour.",
                ],
            },
            "fri": {
                "title": "Batch 2, quick", "makes": "2 BBQ chicken dinners", "feeds": "Fri dinner, Sat dinner", "minutes": 35,
                "before": ["Thursday night: move the 460 g bag of chicken to the fridge. Cook it today."],
                "need": ["Chicken breast 460 g (thawed)", "Potatoes 670 g", "BBQ sauce 3 tbsp", "Cabbage, a quarter", "Carrots 2"],
                "steps": [
                    wed["steps"][1].replace("690 g", "460 g").replace("5 tbsp", "3 tbsp"),
                    "Potatoes: prick 670 g, microwave 6 to 8 minutes until nearly soft, then air fry at 190°C for 10 to 12 minutes.",
                    "Slaw: shred the cabbage and grate 2 carrots. Keep it undressed and add creamy sauce when you eat.",
                ],
                "after": ["Eat one dinner now. Put the other in the fridge for Saturday, with the slaw separate."],
            },
        },
    }

for w in [first_week()] + [week(i) for i in range(COUNT)]:
    with open(f"docs/weeks/{w['weekStart']}.json", "w", encoding="utf-8") as f:
        json.dump(w, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(w["title"], w["weekStart"], w["notes"])

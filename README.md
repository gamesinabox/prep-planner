# Prep

An installable phone web app. It opens on the right page for today, works offline, and shows each week's own shopping, freezing, fridge and cooking instructions. Plain HTML, CSS and JavaScript: no build step, no backend, no accounts.

Same look as the Aldi Prep Planner.

## Install on the iPhone

1. Open the site in **Safari** (not Chrome).
2. Tap Share, then **Add to Home Screen**.
3. Open it once while online. After that it works in airplane mode.

## What opens when

| Today is | Opens on |
| --- | --- |
| The week's shop day (Sunday unless the file sets `shopDay`) | Shop |
| A day with cook notes in this week's file | That day's cook |
| Any other day | Week |

The cook tabs come from the week file, so weeks 1 and 2 show Sun, Tue and Thu, week 3 shows Tue and Fri, and weeks 4 onwards show Sun and Wed.

Tap any tab to override that for the day. The arrows in the header preview other weeks. Dates use the Australia/Sydney time zone. Add `?date=2026-12-15` to the address to test another day.

## Adding a new week

1. Copy any file in `docs/weeks/` to `docs/weeks/YYYY-MM-DD.json`, where the date is that week's **Sunday**.
2. Edit the content (format below).
3. Add the date to `docs/weeks/index.json`, oldest first.
4. In `docs/sw.js`, bump `VERSION` (for example `prepapp-v1` to `prepapp-v2`). This makes phones fetch the new files and show the "Updated, reload" notice.
5. Commit and push. GitHub Pages deploys in about a minute.

No code change is needed.

Weeks 1 to 10 are already in the repo. Weeks 3 to 10 are the two-cook plan (100 kg to 90 kg, about 2,150 cal a day), written by `tools/make-weeks.py`. They assume nothing goes wrong with stock, so check the cupboard before each shop. Prices are Aldi prices from December 2026.

## Week file format

Only `weekStart` and `title` are required. A missing section is hidden.

```json
{
  "weekStart": "2026-12-13",
  "title": "Week 1",
  "notes": "Nothing in stock: first full shop.",
  "meals": { "sun": { "lunch": "Beef bowl", "dinner": "Out" } },
  "daily": ["Breakfast: 1 slice of bread, 3 eggs"],
  "treats": ["Zooper Dooper: about 43 cal"],
  "reheat": ["Chicken and rice: 2 minutes, stir, 1 more minute"],
  "shop": [{ "store": "Aldi", "item": "Extra lean mince", "qty": "2 x 500 g", "note": "Freeze 400 g after Sunday" }],
  "pantry": ["Olive oil"],
  "reminders": [{ "day": "mon", "text": "Move Tuesday's chicken and mince to the fridge" }],
  "cook": {
    "sun": { "title": "Batch 1", "makes": "", "feeds": "", "minutes": 45, "before": [], "need": [], "steps": [], "after": [] },
    "wed": {}
  }
}
```

- `shopDay` (optional, `sun` to `sat`) moves the shop. Week 3 shops on Tuesday.
- `rev` (optional) starts a fresh set of ticks. Bump it if you rewrite a week whose lists were already ticked.
- `cook` keys are any of `sun` to `sat`. Each one with content gets its own tab.
- `meals` keys are `sun` to `sat`. A day with no entry shows as Free.
- `shop`, `pantry`, `before`, `need`, `steps` and `after` are tick lists. `store` groups the shop list in the order stores first appear.
- A reminder due today or tomorrow is pinned to the top of every tab.
- Ticks are saved on the phone under `ticks:<weekStart>` (plus `:<rev>` if set), one key per week. "Reset this week" clears only that week.

## Files

```
docs/index.html  app.js  styles.css  sw.js  manifest.webmanifest
docs/icons/      docs/weeks/index.json  docs/weeks/<sunday>.json
tools/make-icons.js   redraws the icons (node tools/make-icons.js)
tools/make-weeks.py   rewrites weeks 3 to 10 (python3 tools/make-weeks.py)
```

## Hosting

GitHub Pages, served from the `docs/` folder on `main`. All paths are relative, so it works under a project path like `/prep-planner/`.

The previous Aldi Prep Planner is kept on the `aldi-planner-old` branch.

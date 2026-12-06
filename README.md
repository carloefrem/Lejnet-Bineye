# Lejnet Bineye – building committee manager

A web app for Lebanese residential building committees (لجنة البناية): units and households, shared fees (generator, water, elevator, concierge), USD/LBP payments with receipts, and announcements.

GIN446 – Web Programming final project.

## Team

| Member | ID | Main contributions |
|---|---|---|
| Gaelle Makdissi | 202301219 | |
| Carlo Efrem | 202400150 | |

## Links

- Live site (Render): _add after first deploy_
- Requirements: _link to requirements doc_

## Tech stack

HTML5 + Jinja2 · CSS3 (Flexbox, Grid) · JavaScript · Python 3 + Flask · Flask-SQLAlchemy + Flask-Migrate · PostgreSQL (SQLite locally) · gunicorn · Render

## Run locally (Windows)

```
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
flask --app app db upgrade
flask --app app run --debug
```

Open http://127.0.0.1:5000/ · Health check: http://127.0.0.1:5000/health

macOS / Linux: use `source .venv/bin/activate` and `cp .env.example .env`.

## Tests

```
python -m pytest
```

## Project structure

```
app.py               entry point (gunicorn app:app)
config.py            settings from environment variables
bineye/              the application package
  __init__.py        create_app(): extensions, blueprints, error pages
  extensions.py      db (SQLAlchemy), migrate (Flask-Migrate)
  i18n.py            Arabic / English, t("key") in templates
  models/            database tables (from Step 2)
  main/              home page, /health
  templates/         layout.html + pages
  static/            css, js
  translations/      en.json, ar.json
migrations/          database migrations (Flask-Migrate)
tests/               pytest tests
```

## Deploy on Render

1. Create a **PostgreSQL** database on Render and copy its *Internal Database URL*.
2. Create a **Web Service** from this repo (branch `main`):
   - Build command: `pip install -r requirements.txt && flask --app app db upgrade`
   - Start command: `gunicorn app:app`
   - Environment variables: `SECRET_KEY` (long random string), `DATABASE_URL` (the URL from step 1)
3. Check `https://<your-app>.onrender.com/health` returns `"database": "ok"`.

## Testing checklist

- [ ] 375 px, 768 px, 1280–1440 px, no horizontal scroll
- [ ] 200 % zoom
- [ ] Tab navigation with visible focus, skip link works
- [ ] Arabic (RTL) and English both display correctly
- [ ] No console errors

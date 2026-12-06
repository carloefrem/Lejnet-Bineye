# binaCom. – everything between neighbours

A web app for Lebanese residential buildings (بينكم): residents, owners, tenants and their committee share fees (generator, water, elevator, concierge), USD/LBP payments with receipts, and announcements.

GIN446 – Web Programming final project.

## Team

| Member | ID | Main contributions |
|---|---|---|
| Gaelle Makdissi | 202301219 | Flask starter and layout; accounts (register, login, CSRF, validators); payments in USD/LBP, receipts, proof uploads, balances; building statement with fetch + CSV |
| Carlo Efrem | 202400150 | Arabic/English and RTL; buildings, units, roles, switcher; fee templates, splits, monthly charges, opening balances; announcements |

## Links

- Live site (Render): _add after first deploy_
- Requirements: _link to requirements doc_

## Features

- Accounts with phone (Lebanese format) or email and a password; one account can belong to several buildings
- Roles per building: admin, treasurer, committee, owner, tenant; a building switcher
- Units with generator ampere tiers; each owner decides if their tenant may see the building's books
- Monthly fees in USD, split equally, as a fixed amount per unit, or by generator amperes
- Monthly charges (button or `flask --app app finance generate-charges`), one-off charges and opening balances
- Payments in USD or LBP (the day's rate is saved), Whish/OMT and bank transfers, printable receipts, proof uploads
- Each resident sees only their own balance; the committee sees every unit in the building statement
- Announcements with pinning, shown on the home page
- Arabic (RTL) and English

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
  security.py        CSRF token for every form
  validators.py      server-side validation (regex + allow-lists)
  models/            database tables
  main/              home page, /health
  auth/              register, login, logout
  buildings/         buildings, units, members, roles, switcher
  finance/           fees, charges, payments, receipts, balances
  reports/           building statement (+ JSON API, CSV)
  announcements/     committee announcements
  templates/         layout.html + pages
  static/            css, js
  translations/      en.json, ar.json + one <feature>.<lang>.json per feature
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
4. Optional: a Render **Cron Job** on the 1st of each month running `flask --app app finance generate-charges` creates that month's charges automatically. Without it, the treasurer clicks **Generate charges** on the Charges page.

## Testing checklist

- [ ] 375 px, 768 px, 1280–1440 px, no horizontal scroll
- [ ] 200 % zoom
- [ ] Tab navigation with visible focus, skip link works
- [ ] Arabic (RTL) and English both display correctly
- [ ] No console errors

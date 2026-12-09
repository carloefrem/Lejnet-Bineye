# binaCom. – everything between neighbours

A web app for Lebanese residential buildings (بينكم): residents, owners, tenants and their committee share the building's bills (generator, maintenance, water, elevator, cleaning, natour), USD/LBP payments with receipts, and announcements.

GIN446 – Web Programming final project.

## Team

| Member | ID |
|---|---|
| Gaelle Makdissi | 202301219 |
| Carlo Efrem | 202400150 |

## Links

- Live site (Render): https://binacom.onrender.com/
- Requirements: _link to requirements doc_

## Features

- Accounts with a Lebanese phone number (confirmed with a 6-digit code) or email and a password; one account can belong to several buildings
- Create a building, or join one with its building code (the committee approves each request) or with a WhatsApp invite link
- Roles per building: admin, treasurer, committee, owner, tenant, plus custom roles with their own permissions; a building switcher
- Units with their generator subscription (5A, 10A, ...); buildings can be deleted and restored within 30 days
- The building's bills in USD:
  - generator: one price per subscription size
  - maintenance, water, elevator, cleaning, natour, or any bill you name: split equally between the apartments that are lived in
  - empty apartments are left out; a live table shows what each apartment pays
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

Locally, the 6-digit phone code is shown on screen (`PHONE_SENDER=log`), so you can sign up with any number.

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
  phone.py           6-digit phone codes (shown on screen locally, Twilio in production)
  models/            database tables
  main/              home page, /health
  auth/              register, login, logout
  buildings/         buildings, units, neighbours, roles, invites, join requests, switcher
  finance/           bills, charges, payments, receipts, balances
  reports/           building statement (+ JSON API, CSV)
  announcements/     committee announcements
  templates/         layout.html + pages
  static/            css, js, img
  translations/      en.json, ar.json + one <feature>.<lang>.json per feature
migrations/          database migrations (Flask-Migrate)
tests/               pytest tests
```

## Deploy on Render

1. Create a **PostgreSQL** database on Render in the **same region** as the web service (we use Frankfurt) and copy its *Internal Database URL*.
2. Create a **Web Service** from this repo (branch `main`):
   - Build command: `pip install -r requirements.txt`
   - Start command: `flask --app app db upgrade && gunicorn app:app`
     (the database is updated when the site starts, because the build step can't reach the database's internal address)
   - Environment variables:
     - `DATABASE_URL`: the Internal Database URL from step 1
     - `SECRET_KEY`: a long random string (Render's **Generate** button)
     - `PHONE_VERIFICATION`: `0` while testing. For real users, keep it on and set `PHONE_SENDER=twilio` with the `TWILIO_*` settings (see `.env.example`), otherwise the code is shown on screen.
3. Check `https://<your-app>.onrender.com/health` returns `"database": "ok"`.
4. Optional: a Render **Cron Job** on the 1st of each month running `flask --app app finance generate-charges` creates that month's charges automatically. Without it, the treasurer clicks **Generate charges** on the Charges page.

Every merge into `main` deploys again automatically. On the free plan the site sleeps after about 15 minutes without visitors, so the first visit after that is slow.

## Testing checklist

- [ ] 375 px, 768 px, 1280–1440 px, no horizontal scroll
- [ ] 200 % zoom
- [ ] Tab navigation with visible focus, skip link works
- [ ] Arabic (RTL) and English both display correctly
- [ ] No console errors

"""Entry point for Flask and gunicorn.

Local:      flask --app app run --debug
Production: gunicorn app:app
"""
from bineye import create_app

app = create_app()

"""Small helpers for the illustrated building pages ("rooms"). No Flask here, so it is easy to test."""
import calendar
from decimal import Decimal

from .models import Charge, Payment

# Months as they are said in Lebanon (Syriac names), for the calendar on the fridge.
ARABIC_MONTHS = ["كانون الثاني", "شباط", "آذار", "نيسان", "أيار", "حزيران",
                 "تموز", "آب", "أيلول", "تشرين الأول", "تشرين الثاني", "كانون الأول"]
ENGLISH_MONTHS = ["January", "February", "March", "April", "May", "June",
                  "July", "August", "September", "October", "November", "December"]
ARABIC_DIGITS = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")


def month_calendar(day, marks=None):
    """A month grid starting on Monday: blanks before the 1st, then {"n", "mark"} for each day.
    marks maps a day number to "due" or "paid"."""
    marks = marks or {}
    first_weekday, days = calendar.monthrange(day.year, day.month)   # Monday = 0
    cells = [None] * first_weekday + [{"n": n, "mark": marks.get(n, "")} for n in range(1, days + 1)]
    return {
        "en": ENGLISH_MONTHS[day.month - 1], "year": day.year,
        "ar": f"{ARABIC_MONTHS[day.month - 1]} {str(day.year).translate(ARABIC_DIGITS)}",
        "cells": cells,
    }


def open_charges(unit_id):
    """Each charge of a unit, oldest first, with what was paid towards it.
    Payments are applied to the oldest charges first, the way the committee counts them.
    Returns (charges, credit): charges is a list of dicts with charge, paid, left and receipt numbers;
    credit is what was paid beyond all charges."""
    charges = Charge.query.filter_by(unit_id=unit_id).order_by(Charge.due_date, Charge.id).all()
    payments = Payment.query.filter_by(unit_id=unit_id).order_by(Payment.paid_on, Payment.receipt_no).all()
    pool = [{"no": p.receipt_no, "left": Decimal(p.amount_usd)} for p in payments]
    rows = []
    for c in charges:
        need = Decimal(c.amount_usd)
        used = []
        for p in pool:
            if need <= 0:
                break
            if p["left"] > 0:
                take = min(need, p["left"])
                p["left"] -= take
                need -= take
                used.append(p["no"])
        amount = Decimal(c.amount_usd)
        rows.append({"charge": c, "amount": amount, "paid": amount - need, "left": need, "receipts": used,
                     "pct": int((amount - need) / amount * 100) if amount else 100})
    credit = sum((p["left"] for p in pool), Decimal("0"))
    return rows, credit

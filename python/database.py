"""
database.py - everything about the SQLite database (insurance.db)
Creates the tables, runs SQL, and sets the automatic policy status.
"""

import sqlite3
from datetime import date, timedelta

DB_FILE = "insurance.db"
POLICY_TYPES = ["Life", "Health", "Vehicle", "Property"]
CANCEL_AFTER_DAYS = 60   # no payment for this many days -> policy is Cancelled automatically


def db_run(sql, params=(), fetch=False):
    """Run one SQL command. Returns rows if fetch=True."""
    con = sqlite3.connect(DB_FILE)
    cur = con.cursor()
    cur.execute(sql, params)
    rows = cur.fetchall() if fetch else None
    con.commit()
    con.close()
    return rows


def setup_database():
    db_run("""CREATE TABLE IF NOT EXISTS clients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL, birthdate TEXT, phone TEXT, address TEXT)""")
    db_run("""CREATE TABLE IF NOT EXISTS policies (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        client_id INTEGER NOT NULL, type TEXT NOT NULL,
        coverage REAL NOT NULL, premium REAL NOT NULL,
        start_date TEXT, end_date TEXT, status TEXT NOT NULL)""")
    db_run("""CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        policy_id INTEGER NOT NULL, amount REAL NOT NULL, pay_date TEXT)""")
    db_run("""CREATE TABLE IF NOT EXISTS claims (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        policy_id INTEGER NOT NULL, amount REAL NOT NULL,
        reason TEXT, claim_date TEXT, status TEXT NOT NULL)""")


def update_policy_status():
    """
    Automatic policy status (no one types it):
      - a new policy starts as Active
      - Active -> Expired   when its end date has passed
      - Active -> Cancelled when there was no payment for CANCEL_AFTER_DAYS days
        (the days are counted from the last payment, or from the start date if none)
    """
    today = date.today().isoformat()
    limit = (date.today() - timedelta(days=CANCEL_AFTER_DAYS)).isoformat()
    db_run("UPDATE policies SET status='Expired' WHERE status='Active' AND end_date < ?", (today,))
    db_run("""UPDATE policies SET status='Cancelled' WHERE status='Active'
              AND COALESCE((SELECT MAX(pay_date) FROM payments WHERE policy_id = policies.id),
                           start_date) < ?""", (limit,))


def active_policy_choices():
    """Dropdown text for every Active policy, for example: '3 - Maria Santos - Life'"""
    rows = db_run("""SELECT p.id, c.name, p.type FROM policies p
                     JOIN clients c ON c.id = p.client_id WHERE p.status='Active' ORDER BY p.id""", fetch=True)
    return [f"{r[0]} - {r[1]} - {r[2]}" for r in rows]
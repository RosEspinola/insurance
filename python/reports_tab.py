"""
reports_tab.py - The Reports tab: totals counted straight from the database.
"""

from tkinter import ttk

from database import db_run, POLICY_TYPES
from helpers import peso, make_tree


class ReportsTab(ttk.Frame):
    """The Reports tab: totals counted straight from the database."""

    def __init__(self, parent, app):
        super().__init__(parent)
        self.app = app
        tab = self
        ttk.Label(tab, text="Summary report", font=("Segoe UI", 14, "bold")).pack(anchor="w", padx=10, pady=10)
        self.r_tree = make_tree(tab, ("Item", "Value"), (350, 250))
        ttk.Button(tab, text="Refresh report", command=self.app.refresh_all).pack(pady=(0, 10))

    def refresh(self):
        def one(sql):
            return db_run(sql, fetch=True)[0][0]

        items = [
            ("Total clients", one("SELECT COUNT(*) FROM clients")),
            ("Total policies", one("SELECT COUNT(*) FROM policies")),
            ("Active policies", one("SELECT COUNT(*) FROM policies WHERE status='Active'")),
            ("Total coverage (active policies)",
             peso(one("SELECT COALESCE(SUM(coverage),0) FROM policies WHERE status='Active'"))),
            ("Premiums collected", peso(one("SELECT COALESCE(SUM(amount),0) FROM payments"))),
            ("Claims filed", one("SELECT COUNT(*) FROM claims")),
            ("Pending claims", one("SELECT COUNT(*) FROM claims WHERE status='Pending'")),
            ("Approved claims (count)", one("SELECT COUNT(*) FROM claims WHERE status='Approved'")),
            ("Approved claims (amount paid out)",
             peso(one("SELECT COALESCE(SUM(amount),0) FROM claims WHERE status='Approved'"))),
        ]
        for t in POLICY_TYPES:
            items.append((f"{t} policies",
                          one(f"SELECT COUNT(*) FROM policies WHERE type='{t}'")))
        self.r_tree.delete(*self.r_tree.get_children())
        for item in items:
            self.r_tree.insert("", "end", values=item)
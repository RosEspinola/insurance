"""
policies_tab.py - The Policies tab. The status is NOT typed here: the database code sets it automatically.
"""

from datetime import date, timedelta
from tkinter import ttk, messagebox

from database import db_run, POLICY_TYPES
from helpers import (valid_date, to_number, set_text, id_from_choice, peso,
                     make_tree, make_field, make_combo, make_buttons)


class PoliciesTab(ttk.Frame):
    """The Policies tab. The status is NOT typed here: the database code sets it automatically."""

    def __init__(self, parent, app):
        super().__init__(parent)
        self.app = app
        self.policy_id = None   # id of the row being edited (None = adding new)
        tab = self
        form = ttk.LabelFrame(tab, text="Policy details")
        form.pack(fill="x", padx=10, pady=10)

        self.p_client = make_combo(form, "Client", 0, 0)
        self.p_type = make_combo(form, "Policy type", 0, 2, POLICY_TYPES, 20)
        self.p_coverage = make_field(form, "Coverage amount (₱)", 1, 0)
        self.p_premium = make_field(form, "Monthly premium (₱)", 1, 2)
        self.p_start = make_field(form, "Start date", 2, 0)
        self.p_end = make_field(form, "End date", 2, 2)
        make_buttons(form, 3, [("Add", self.add_policy), ("Update", self.update_policy),
                               ("Delete", self.delete_policy), ("Clear", self.clear_policy)])

        self.p_tree = make_tree(
            tab, ("ID", "Client", "Type", "Coverage", "Premium", "Start", "End", "Status", "Total paid"),
            (40, 150, 70, 110, 90, 90, 90, 80, 100))
        self.p_tree.bind("<<TreeviewSelect>>", self.pick_policy)
        self.clear_policy()

    def read_policy(self):
        if not self.p_client.get() or not self.p_type.get():
            messagebox.showerror("Missing info", "Please choose a client and a policy type.")
            return None
        coverage = to_number(self.p_coverage.get().strip())
        premium = to_number(self.p_premium.get().strip())
        if coverage is None or coverage <= 0 or premium is None or premium <= 0:
            messagebox.showerror("Wrong amount", "Coverage and premium must be numbers above 0.")
            return None
        start = self.p_start.get().strip()
        end = self.p_end.get().strip()
        if not valid_date(start) or not valid_date(end):
            messagebox.showerror("Wrong date", "Dates must look like 2026-12-03.")
            return None
        if end <= start:
            messagebox.showerror("Wrong date", "End date must be after the start date.")
            return None
        return (id_from_choice(self.p_client.get()), self.p_type.get(), coverage, premium,
                start, end)

    def add_policy(self):
        data = self.read_policy()
        if data is None:
            return
        db_run("""INSERT INTO policies (client_id, type, coverage, premium, start_date, end_date, status)
                  VALUES (?,?,?,?,?,?, 'Active')""", data)
        self.clear_policy()
        self.app.refresh_all()

    def update_policy(self):
        if self.policy_id is None:
            messagebox.showinfo("Select a policy", "Click a policy in the table first.")
            return
        data = self.read_policy()
        if data is None:
            return
        db_run("""UPDATE policies SET client_id=?, type=?, coverage=?, premium=?,
                  start_date=?, end_date=? WHERE id=?""", data + (self.policy_id,))
        self.clear_policy()
        self.app.refresh_all()

    def delete_policy(self):
        if self.policy_id is None:
            messagebox.showinfo("Select a policy", "Click a policy in the table first.")
            return
        pays = db_run("SELECT COUNT(*) FROM payments WHERE policy_id=?", (self.policy_id,), True)[0][0]
        claims = db_run("SELECT COUNT(*) FROM claims WHERE policy_id=?", (self.policy_id,), True)[0][0]
        if pays or claims:
            messagebox.showerror("Cannot delete",
                                 "This policy has payments or claims. Set its status to Cancelled instead.")
            return
        if messagebox.askyesno("Delete", "Delete this policy?"):
            db_run("DELETE FROM policies WHERE id=?", (self.policy_id,))
            self.clear_policy()
            self.app.refresh_all()

    def clear_policy(self):
        self.policy_id = None
        self.p_client.set("")
        self.p_type.set("")
        for entry in (self.p_coverage, self.p_premium):
            set_text(entry, "")
        set_text(self.p_start, date.today().isoformat())
        set_text(self.p_end, (date.today() + timedelta(days=365)).isoformat())

    def pick_policy(self, event):
        selected = self.p_tree.selection()
        if not selected:
            return
        row_id = self.p_tree.item(selected[0])["values"][0]
        row = db_run("""SELECT p.id, p.client_id, c.name, p.type, p.coverage, p.premium,
                               p.start_date, p.end_date, p.status
                        FROM policies p JOIN clients c ON c.id = p.client_id WHERE p.id=?""",
                     (row_id,), True)[0]
        self.policy_id = row[0]
        self.p_client.set(f"{row[1]} - {row[2]}")
        self.p_type.set(row[3])
        set_text(self.p_coverage, row[4])
        set_text(self.p_premium, row[5])
        set_text(self.p_start, row[6])
        set_text(self.p_end, row[7])

    def refresh(self):
        self.p_client["values"] = [f"{r[0]} - {r[1]}" for r in
                                   db_run("SELECT id, name FROM clients ORDER BY name", fetch=True)]
        self.p_tree.delete(*self.p_tree.get_children())
        rows = db_run("""SELECT p.id, c.name, p.type, p.coverage, p.premium, p.start_date, p.end_date,
                                p.status,
                                COALESCE((SELECT SUM(amount) FROM payments WHERE policy_id = p.id), 0)
                         FROM policies p JOIN clients c ON c.id = p.client_id ORDER BY p.id""", fetch=True)
        for r in rows:
            self.p_tree.insert("", "end", values=(r[0], r[1], r[2], peso(r[3]), peso(r[4]),
                                                  r[5], r[6], r[7], peso(r[8])))
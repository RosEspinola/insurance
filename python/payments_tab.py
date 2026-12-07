"""
payments_tab.py - The Payments tab: record premium payments for Active policies.
"""

from datetime import date
from tkinter import ttk, messagebox

from database import db_run, update_policy_status, active_policy_choices
from helpers import (valid_date, to_number, set_text, id_from_choice, peso,
                     make_tree, make_field, make_combo, make_buttons)


class PaymentsTab(ttk.Frame):
    """The Payments tab: record premium payments for Active policies."""

    def __init__(self, parent, app):
        super().__init__(parent)
        self.app = app
        tab = self
        form = ttk.LabelFrame(tab, text="Record a premium payment")
        form.pack(fill="x", padx=10, pady=10)

        self.pay_policy = make_combo(form, "Policy", 0, 0, width=40)
        self.pay_amount = make_field(form, "Amount (₱)", 1, 0)
        self.pay_date = make_field(form, "Date", 1, 2)
        set_text(self.pay_date, date.today().isoformat())
        make_buttons(form, 2, [("Record payment", self.add_payment),
                               ("Delete selected", self.delete_payment)])
        self.pay_policy.bind("<<ComboboxSelected>>", self.fill_premium)

        self.pay_tree = make_tree(tab, ("ID", "Policy", "Client", "Amount", "Date"),
                                  (50, 150, 220, 120, 120))

    def fill_premium(self, event):
        """When a policy is chosen, suggest its monthly premium as the amount."""
        row = db_run("SELECT premium FROM policies WHERE id=?",
                     (id_from_choice(self.pay_policy.get()),), True)
        if row:
            set_text(self.pay_amount, row[0][0])

    def add_payment(self):
        update_policy_status()
        if not self.pay_policy.get():
            messagebox.showerror("Missing info", "Please choose a policy.")
            return
        amount = to_number(self.pay_amount.get().strip())
        pay_date = self.pay_date.get().strip()
        if amount is None or amount <= 0:
            messagebox.showerror("Wrong amount", "Amount must be a number above 0.")
            return
        if not valid_date(pay_date):
            messagebox.showerror("Wrong date", "Date must look like 2026-12-03.")
            return
        db_run("INSERT INTO payments (policy_id, amount, pay_date) VALUES (?,?,?)",
               (id_from_choice(self.pay_policy.get()), amount, pay_date))
        self.pay_policy.set("")
        set_text(self.pay_amount, "")
        self.app.refresh_all()

    def delete_payment(self):
        selected = self.pay_tree.selection()
        if not selected:
            messagebox.showinfo("Select a payment", "Click a payment in the table first.")
            return
        if messagebox.askyesno("Delete", "Delete this payment?"):
            db_run("DELETE FROM payments WHERE id=?", (self.pay_tree.item(selected[0])["values"][0],))
            self.app.refresh_all()

    def refresh(self):
        self.pay_tree.delete(*self.pay_tree.get_children())
        rows = db_run("""SELECT pay.id, pol.id || ' - ' || pol.type, c.name, pay.amount, pay.pay_date
                         FROM payments pay
                         JOIN policies pol ON pol.id = pay.policy_id
                         JOIN clients c ON c.id = pol.client_id
                         ORDER BY pay.id DESC""", fetch=True)
        for r in rows:
            self.pay_tree.insert("", "end", values=(r[0], r[1], r[2], peso(r[3]), r[4]))
        self.pay_policy["values"] = active_policy_choices()
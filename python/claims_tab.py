"""
claims_tab.py - The Claims tab: file a claim, then approve or reject it.
"""

from datetime import date
from tkinter import ttk, messagebox

from database import db_run, update_policy_status, active_policy_choices
from helpers import (valid_date, to_number, set_text, id_from_choice, peso,
                     make_tree, make_field, make_combo, make_buttons)


class ClaimsTab(ttk.Frame):
    """The Claims tab: file a claim, then approve or reject it."""

    def __init__(self, parent, app):
        super().__init__(parent)
        self.app = app
        tab = self
        form = ttk.LabelFrame(tab, text="File a claim")
        form.pack(fill="x", padx=10, pady=10)

        self.cl_policy = make_combo(form, "Policy", 0, 0, width=40)
        self.cl_amount = make_field(form, "Claim amount (₱)", 1, 0)
        self.cl_date = make_field(form, "Date", 1, 2)
        self.cl_reason = make_field(form, "Reason", 2, 0, 40)
        set_text(self.cl_date, date.today().isoformat())
        make_buttons(form, 3, [("File claim", self.add_claim), ("Approve", lambda: self.set_claim("Approved")),
                               ("Reject", lambda: self.set_claim("Rejected"))])

        self.cl_tree = make_tree(tab, ("ID", "Policy", "Client", "Amount", "Reason", "Date", "Status"),
                                 (40, 110, 150, 110, 200, 90, 80))

    def approved_total(self, policy_id):
        return db_run("SELECT COALESCE(SUM(amount),0) FROM claims WHERE policy_id=? AND status='Approved'",
                      (policy_id,), True)[0][0]

    def add_claim(self):
        update_policy_status()
        if not self.cl_policy.get():
            messagebox.showerror("Missing info", "Please choose a policy.")
            return
        policy_id = id_from_choice(self.cl_policy.get())
        amount = to_number(self.cl_amount.get().strip())
        claim_date = self.cl_date.get().strip()
        reason = self.cl_reason.get().strip()
        if amount is None or amount <= 0:
            messagebox.showerror("Wrong amount", "Claim amount must be a number above 0.")
            return
        if not valid_date(claim_date) or not reason:
            messagebox.showerror("Missing info", "Enter a valid date and a reason for the claim.")
            return
        coverage = db_run("SELECT coverage FROM policies WHERE id=?", (policy_id,), True)[0][0]
        left = coverage - self.approved_total(policy_id)
        if amount > left:
            messagebox.showerror("Over coverage", f"Only {peso(left)} of coverage is left on this policy.")
            return
        db_run("INSERT INTO claims (policy_id, amount, reason, claim_date, status) VALUES (?,?,?,?,'Pending')",
               (policy_id, amount, reason, claim_date))
        self.cl_policy.set("")
        set_text(self.cl_amount, "")
        set_text(self.cl_reason, "")
        self.app.refresh_all()

    def set_claim(self, new_status):
        selected = self.cl_tree.selection()
        if not selected:
            messagebox.showinfo("Select a claim", "Click a claim in the table first.")
            return
        claim_id = self.cl_tree.item(selected[0])["values"][0]
        claim = db_run("SELECT policy_id, amount, status FROM claims WHERE id=?", (claim_id,), True)[0]
        if claim[2] != "Pending":
            messagebox.showinfo("Already decided", "Only Pending claims can be approved or rejected.")
            return
        if new_status == "Approved":
            coverage = db_run("SELECT coverage FROM policies WHERE id=?", (claim[0],), True)[0][0]
            if claim[1] > coverage - self.approved_total(claim[0]):
                messagebox.showerror("Over coverage", "Approving this would go over the policy coverage.")
                return
        db_run("UPDATE claims SET status=? WHERE id=?", (new_status, claim_id))
        self.app.refresh_all()

    def refresh(self):
        self.cl_tree.delete(*self.cl_tree.get_children())
        rows = db_run("""SELECT cl.id, pol.id || ' - ' || pol.type, c.name, cl.amount, cl.reason,
                                cl.claim_date, cl.status
                         FROM claims cl
                         JOIN policies pol ON pol.id = cl.policy_id
                         JOIN clients c ON c.id = pol.client_id
                         ORDER BY cl.id DESC""", fetch=True)
        for r in rows:
            self.cl_tree.insert("", "end", values=(r[0], r[1], r[2], peso(r[3]), r[4], r[5], r[6]))
        self.cl_policy["values"] = active_policy_choices()
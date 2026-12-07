"""
CoverPH - Insurance System (Python / Tkinter version)
MCO3 group project

Run this file:  python insurance_system.py

Files:
  insurance_system.py  the main window (this file)
  database.py          SQLite database and the automatic policy status
  helpers.py           small tools (money format, checks, form builders)
  clients_tab.py, policies_tab.py, payments_tab.py, claims_tab.py, reports_tab.py
                       one file for each tab
"""

import tkinter as tk
from tkinter import ttk

from database import setup_database, update_policy_status
from clients_tab import ClientsTab
from policies_tab import PoliciesTab
from payments_tab import PaymentsTab
from claims_tab import ClaimsTab
from reports_tab import ReportsTab


class InsuranceApp:
    def __init__(self, root):
        root.title("CoverPH - Insurance System")
        root.geometry("980x640")

        notebook = ttk.Notebook(root)
        notebook.pack(fill="both", expand=True)

        # each tab is its own class (its own file); they get this app so they can call refresh_all()
        self.tabs = [
            ClientsTab(notebook, self),
            PoliciesTab(notebook, self),
            PaymentsTab(notebook, self),
            ClaimsTab(notebook, self),
            ReportsTab(notebook, self),
        ]
        for tab, name in zip(self.tabs, ["Clients", "Policies", "Payments", "Claims", "Reports"]):
            notebook.add(tab, text=name)

        self.refresh_all()

    def refresh_all(self):
        """Update the policy statuses, then reload every tab from the database."""
        update_policy_status()
        for tab in self.tabs:
            tab.refresh()


if __name__ == "__main__":
    setup_database()
    window = tk.Tk()
    InsuranceApp(window)
    window.mainloop()
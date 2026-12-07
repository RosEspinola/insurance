"""
clients_tab.py - The Clients tab: add, edit and delete clients.
"""

from tkinter import ttk, messagebox

from database import db_run
from helpers import valid_date, set_text, make_tree, make_field, make_buttons


class ClientsTab(ttk.Frame):
    """The Clients tab: add, edit and delete clients."""

    def __init__(self, parent, app):
        super().__init__(parent)
        self.app = app
        self.client_id = None   # id of the row being edited (None = adding new)
        tab = self
        form = ttk.LabelFrame(tab, text="Client details")
        form.pack(fill="x", padx=10, pady=10)

        self.c_name = make_field(form, "Full name", 0, 0)
        self.c_birth = make_field(form, "Birthdate (YYYY-MM-DD)", 0, 2)
        self.c_phone = make_field(form, "Phone", 1, 0)
        self.c_addr = make_field(form, "Address", 1, 2, 30)
        make_buttons(form, 2, [("Add", self.add_client), ("Update", self.update_client),
                               ("Delete", self.delete_client), ("Clear", self.clear_client)])

        self.c_tree = make_tree(tab, ("ID", "Name", "Birthdate", "Phone", "Address"),
                                (50, 200, 100, 120, 300))
        self.c_tree.bind("<<TreeviewSelect>>", self.pick_client)

    def read_client(self):
        name = self.c_name.get().strip()
        birth = self.c_birth.get().strip()
        if not name:
            messagebox.showerror("Missing info", "Please enter the client's full name.")
            return None
        if birth and not valid_date(birth):
            messagebox.showerror("Wrong date", "Birthdate must look like 1998-05-21.")
            return None
        return (name, birth, self.c_phone.get().strip(), self.c_addr.get().strip())

    def add_client(self):
        data = self.read_client()
        if data is None:
            return
        db_run("INSERT INTO clients (name, birthdate, phone, address) VALUES (?,?,?,?)", data)
        self.clear_client()
        self.app.refresh_all()

    def update_client(self):
        if self.client_id is None:
            messagebox.showinfo("Select a client", "Click a client in the table first.")
            return
        data = self.read_client()
        if data is None:
            return
        db_run("UPDATE clients SET name=?, birthdate=?, phone=?, address=? WHERE id=?",
               data + (self.client_id,))
        self.clear_client()
        self.app.refresh_all()

    def delete_client(self):
        if self.client_id is None:
            messagebox.showinfo("Select a client", "Click a client in the table first.")
            return
        used = db_run("SELECT COUNT(*) FROM policies WHERE client_id=?", (self.client_id,), True)[0][0]
        if used > 0:
            messagebox.showerror("Cannot delete", "This client still has policies. Delete those first.")
            return
        if messagebox.askyesno("Delete", "Delete this client?"):
            db_run("DELETE FROM clients WHERE id=?", (self.client_id,))
            self.clear_client()
            self.app.refresh_all()

    def clear_client(self):
        self.client_id = None
        for entry in (self.c_name, self.c_birth, self.c_phone, self.c_addr):
            set_text(entry, "")

    def pick_client(self, event):
        selected = self.c_tree.selection()
        if not selected:
            return
        row_id = self.c_tree.item(selected[0])["values"][0]
        # read from the database so phone numbers keep their leading zero
        row = db_run("SELECT * FROM clients WHERE id=?", (row_id,), True)[0]
        self.client_id = row[0]
        set_text(self.c_name, row[1])
        set_text(self.c_birth, row[2] or "")
        set_text(self.c_phone, row[3] or "")
        set_text(self.c_addr, row[4] or "")

    def refresh(self):
        self.c_tree.delete(*self.c_tree.get_children())
        for row in db_run("SELECT * FROM clients ORDER BY id", fetch=True):
            self.c_tree.insert("", "end", values=row)
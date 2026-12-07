"""
helpers.py - small tools used by every tab
(money format, date and number checks, and the form/table builders)
"""

from datetime import datetime
from tkinter import ttk


def peso(n):
    return f"₱{n:,.2f}"


def valid_date(text):
    try:
        datetime.strptime(text, "%Y-%m-%d")
        return True
    except ValueError:
        return False


def to_number(text):
    try:
        return float(text)
    except ValueError:
        return None


def set_text(entry, value):
    entry.delete(0, "end")
    entry.insert(0, value)


def id_from_choice(text):
    """'3 - Maria Santos - Life' -> 3"""
    return int(text.split(" - ")[0]) if text else None


def make_tree(parent, columns, widths):
    tree = ttk.Treeview(parent, columns=columns, show="headings", height=10)
    for col, w in zip(columns, widths):
        tree.heading(col, text=col)
        tree.column(col, width=w)
    tree.pack(fill="both", expand=True, padx=10, pady=(0, 10))
    return tree


def make_field(parent, label, row, col, width=22):
    ttk.Label(parent, text=label).grid(row=row, column=col, sticky="e", padx=5, pady=4)
    entry = ttk.Entry(parent, width=width)
    entry.grid(row=row, column=col + 1, sticky="w", padx=5, pady=4)
    return entry


def make_combo(parent, label, row, col, values=(), width=28):
    ttk.Label(parent, text=label).grid(row=row, column=col, sticky="e", padx=5, pady=4)
    box = ttk.Combobox(parent, values=list(values), width=width, state="readonly")
    box.grid(row=row, column=col + 1, sticky="w", padx=5, pady=4)
    return box


def make_buttons(parent, row, items):
    frame = ttk.Frame(parent)
    frame.grid(row=row, column=0, columnspan=4, pady=6)
    for text, command in items:
        ttk.Button(frame, text=text, command=command).pack(side="left", padx=4)
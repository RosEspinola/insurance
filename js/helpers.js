/* ===============================================================
   helpers.js - small tools used by every screen
   (money format, dates, safe text, dropdown options)
   =============================================================== */

const $ = (id) => document.getElementById(id);
const val = (id) => $(id).value.trim();
const peso = (n) => "₱" + Number(n).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const todayStr = () => new Date().toISOString().slice(0, 10);
const findById = (list, id) => list.find((x) => x.id === id);
const sum = (list) => list.reduce((total, x) => total + x.amount, 0);

function esc(text) {   // stops user text from being read as HTML
  return String(text).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function validDate(text) {
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && !isNaN(new Date(text).getTime());
}

function addOneYear(dateText) {
  const d = new Date(dateText);
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 10);
}

function options(list, selected) {
  return list.map((o) => `<option value="${esc(o.value)}" ${String(o.value) === String(selected) ? "selected" : ""}>${esc(o.label)}</option>`).join("");
}

function policyLabel(p) {
  const client = findById(db.clients, p.clientId);
  return `#${p.id} - ${client ? client.name : "Unknown"} - ${p.type}`;
}

function activePolicyOptions(selected) {
  const list = db.policies.filter((p) => p.status === "Active").map((p) => ({ value: p.id, label: policyLabel(p) }));
  return `<option value="">Choose a policy</option>` + options(list, selected);
}
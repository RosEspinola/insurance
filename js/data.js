/* ===============================================================
   data.js - the data and the connection to the server
   Loaded first. Holds the data in memory (db) and talks to server.js.
   =============================================================== */

const POLICY_TYPES = ["Life", "Health", "Vehicle", "Property"];

/* ---------- data (comes from the server / SQLite) ---------- */
let db = { clients: [], policies: [], payments: [], claims: [] };
let currentTab = "clients";
let editingClient = null;   // id of the client being edited (null = adding new)
let editingPolicy = null;   // id of the policy being edited (null = adding new)

async function refreshData() {   // load every table from the database
  const response = await fetch("/api/data");
  db = await response.json();
}

async function api(method, url, body) {   // send one action to the server
  try {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json();
    if (!response.ok) { alert(data.error || "Something went wrong."); return null; }
    return data;
  } catch (e) {
    alert("Cannot reach the server. Start it first with: node server.js");
    return null;
  }
}
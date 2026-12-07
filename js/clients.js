/* ===============================================================
   clients.js - the Clients screen (add, edit, delete)
   =============================================================== */

function clientsScreen() {
  const c = editingClient ? findById(db.clients, editingClient) : { name: "", birthdate: "", phone: "", address: "" };
  const rows = db.clients.map((x) => `
    <tr>
      <td>${x.id}</td><td>${esc(x.name)}</td><td>${esc(x.birthdate)}</td><td>${esc(x.phone)}</td><td>${esc(x.address)}</td>
      <td><button class="btn alt small" onclick="editClient(${x.id})">Edit</button>
          <button class="btn bad small" onclick="deleteClient(${x.id})">Delete</button></td>
    </tr>`).join("");
  return `
    <h2>Clients</h2>
    <div class="card">
      <div class="form">
        <div><label for="c-name">Full name</label><input id="c-name" value="${esc(c.name)}"></div>
        <div><label for="c-birth">Birthdate</label><input id="c-birth" type="date" value="${esc(c.birthdate)}"></div>
        <div><label for="c-phone">Phone</label><input id="c-phone" value="${esc(c.phone)}"></div>
        <div><label for="c-addr">Address</label><input id="c-addr" value="${esc(c.address)}"></div>
      </div>
      <div class="actions">
        <button class="btn" onclick="saveClient()">${editingClient ? "Update client" : "Add client"}</button>
        ${editingClient ? `<button class="btn alt" onclick="showTab('clients')">Cancel</button>` : ""}
      </div>
    </div>
    <table>
      <tr><th>ID</th><th>Name</th><th>Birthdate</th><th>Phone</th><th>Address</th><th>Actions</th></tr>
      ${rows || `<tr><td colspan="6" class="empty">No clients yet. Add your first client above.</td></tr>`}
    </table>`;
}

async function saveClient() {
  const name = val("c-name");
  if (!name) { alert("Please enter the client's full name."); return; }
  const data = { name, birthdate: val("c-birth"), phone: val("c-phone"), address: val("c-addr") };
  const done = editingClient
    ? await api("PUT", "/api/clients/" + editingClient, data)
    : await api("POST", "/api/clients", data);
  if (done) { await refreshData(); showTab("clients"); }
}

function editClient(id) { editingClient = id; render(); }

async function deleteClient(id) {
  if (!confirm("Delete this client?")) return;
  if (await api("DELETE", "/api/clients/" + id)) { await refreshData(); render(); }
}
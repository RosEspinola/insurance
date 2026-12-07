/* ===============================================================
   policies.js - the Policies screen (status is set by the server)
   =============================================================== */

function policiesScreen() {
  const start = todayStr();
  const p = editingPolicy ? findById(db.policies, editingPolicy)
    : { clientId: "", type: "", coverage: "", premium: "", start, end: addOneYear(start) };
  const clientOptions = `<option value="">Choose a client</option>` +
    options(db.clients.map((c) => ({ value: c.id, label: c.name })), p.clientId);
  const typeOptions = `<option value="">Choose a type</option>` +
    options(POLICY_TYPES.map((t) => ({ value: t, label: t })), p.type);

  const rows = db.policies.map((x) => {
    const client = findById(db.clients, x.clientId);
    const paid = sum(db.payments.filter((pay) => pay.policyId === x.id));
    return `
    <tr>
      <td>${x.id}</td><td>${esc(client ? client.name : "Unknown")}</td><td>${esc(x.type)}</td>
      <td class="num">${peso(x.coverage)}</td><td class="num">${peso(x.premium)}</td>
      <td>${esc(x.start)}</td><td>${esc(x.end)}</td>
      <td class="tag ${x.status}">${x.status}</td><td class="num">${peso(paid)}</td>
      <td><button class="btn alt small" onclick="editPolicy(${x.id})">Edit</button>
          <button class="btn bad small" onclick="deletePolicy(${x.id})">Delete</button></td>
    </tr>`;
  }).join("");

  return `
    <h2>Policies</h2>
    <div class="card">
      <div class="form">
        <div><label for="p-client">Client</label><select id="p-client">${clientOptions}</select></div>
        <div><label for="p-type">Policy type</label><select id="p-type">${typeOptions}</select></div>
        <div><label for="p-cover">Coverage amount (₱)</label><input id="p-cover" type="number" min="0" step="0.01" value="${esc(p.coverage)}"></div>
        <div><label for="p-prem">Monthly premium (₱)</label><input id="p-prem" type="number" min="0" step="0.01" value="${esc(p.premium)}"></div>
        <div><label for="p-start">Start date</label><input id="p-start" type="date" value="${esc(p.start)}"></div>
        <div><label for="p-end">End date</label><input id="p-end" type="date" value="${esc(p.end)}"></div>
      </div>
      <div class="actions">
        <button class="btn" onclick="savePolicy()">${editingPolicy ? "Update policy" : "Add policy"}</button>
        ${editingPolicy ? `<button class="btn alt" onclick="showTab('policies')">Cancel</button>` : ""}
      </div>
    </div>
    <table>
      <tr><th>ID</th><th>Client</th><th>Type</th><th>Coverage</th><th>Premium</th><th>Start</th><th>End</th><th>Status</th><th>Total paid</th><th>Actions</th></tr>
      ${rows || `<tr><td colspan="10" class="empty">No policies yet. Add a client first, then create a policy.</td></tr>`}
    </table>`;
}

async function savePolicy() {
  const clientId = Number(val("p-client"));
  const type = val("p-type");
  const coverage = parseFloat(val("p-cover"));
  const premium = parseFloat(val("p-prem"));
  const start = val("p-start");
  const end = val("p-end");
  if (!clientId || !type) { alert("Please choose a client and a policy type."); return; }
  if (!(coverage > 0) || !(premium > 0)) { alert("Coverage and premium must be numbers above 0."); return; }
  if (!validDate(start) || !validDate(end)) { alert("Please enter valid start and end dates."); return; }
  if (end <= start) { alert("End date must be after the start date."); return; }
  const data = { clientId, type, coverage, premium, start, end };
  const done = editingPolicy
    ? await api("PUT", "/api/policies/" + editingPolicy, data)
    : await api("POST", "/api/policies", data);
  if (done) { await refreshData(); showTab("policies"); }
}

function editPolicy(id) { editingPolicy = id; render(); }

async function deletePolicy(id) {
  if (!confirm("Delete this policy?")) return;
  if (await api("DELETE", "/api/policies/" + id)) { await refreshData(); render(); }
}
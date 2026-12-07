/* ===============================================================
   claims.js - the Claims screen (file, approve, reject)
   =============================================================== */

function claimsScreen() {
  const rows = db.claims.slice().reverse().map((x) => {
    const policy = findById(db.policies, x.policyId);
    const buttons = x.status === "Pending"
      ? `<button class="btn small" onclick="decideClaim(${x.id}, 'Approved')">Approve</button>
         <button class="btn bad small" onclick="decideClaim(${x.id}, 'Rejected')">Reject</button>`
      : "";
    return `
    <tr>
      <td>${x.id}</td><td>${esc(policy ? policyLabel(policy) : "Deleted policy")}</td>
      <td class="num">${peso(x.amount)}</td><td>${esc(x.reason)}</td><td>${esc(x.date)}</td>
      <td class="tag ${x.status}">${x.status}</td><td>${buttons}</td>
    </tr>`;
  }).join("");
  return `
    <h2>Claims</h2>
    <div class="card">
      <div class="form">
        <div><label for="cl-policy">Policy</label><select id="cl-policy">${activePolicyOptions("")}</select></div>
        <div><label for="cl-amount">Claim amount (₱)</label><input id="cl-amount" type="number" min="0" step="0.01"></div>
        <div><label for="cl-date">Date</label><input id="cl-date" type="date" value="${todayStr()}"></div>
        <div><label for="cl-reason">Reason</label><input id="cl-reason"></div>
      </div>
      <div class="actions"><button class="btn" onclick="addClaim()">File claim</button></div>
    </div>
    <table>
      <tr><th>ID</th><th>Policy</th><th>Amount</th><th>Reason</th><th>Date</th><th>Status</th><th>Actions</th></tr>
      ${rows || `<tr><td colspan="7" class="empty">No claims filed yet.</td></tr>`}
    </table>`;
}

async function addClaim() {
  const policyId = Number(val("cl-policy"));
  const amount = parseFloat(val("cl-amount"));
  const date = val("cl-date");
  const reason = val("cl-reason");
  if (!policyId) { alert("Please choose a policy."); return; }
  if (!(amount > 0)) { alert("Claim amount must be a number above 0."); return; }
  if (!validDate(date) || !reason) { alert("Enter a valid date and a reason for the claim."); return; }
  // the server also checks that the claim does not go over the coverage left
  if (await api("POST", "/api/claims", { policyId, amount, reason, date })) { await refreshData(); render(); }
}

async function decideClaim(id, newStatus) {
  if (await api("PUT", "/api/claims/" + id, { status: newStatus })) { await refreshData(); render(); }
}